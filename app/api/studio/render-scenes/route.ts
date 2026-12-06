import { NextResponse } from "next/server";

async function generateVeoMotionClip(
  apiKey: string,
  prompt: string,
  referenceImageBase64?: string
): Promise<string | null> {
  try {
    const instance: Record<string, unknown> = { prompt };
    if (referenceImageBase64) {
      instance.image = {
        bytesBase64Encoded: referenceImageBase64,
        mimeType: "image/png",
      };
    }

    const startRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/veo-2.0-generate-001:predictLongRunning?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [instance],
          parameters: {
            aspectRatio: "16:9",
            personGeneration: "allow_all",
            durationSeconds: 6,
          },
        }),
      }
    );

    if (!startRes.ok) return null;
    const opData = await startRes.json();
    const opName = opData?.name;
    if (!opName) return null;

    // Video render işleminin tamamlanmasını bekle (maksimum ~90 sn)
    for (let attempt = 0; attempt < 18; attempt++) {
      await new Promise((r) => setTimeout(r, 5000));
      const pollRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${apiKey}`
      );
      if (!pollRes.ok) continue;

      const pollData = await pollRes.json();
      if (pollData?.done) {
        const videoUri =
          pollData?.response?.generateVideoResponse?.generatedSamples?.[0]
            ?.video?.uri ||
          pollData?.response?.predictions?.[0]?.videoUri;

        if (videoUri) {
          const fileRes = await fetch(`${videoUri}&key=${apiKey}`);
          if (fileRes.ok) {
            const buf = await fileRes.arrayBuffer();
            const b64 = Buffer.from(buf).toString("base64");
            return `data:video/mp4;base64,${b64}`;
          }
        }
        break;
      }
    }
  } catch {
    // Veo 2 mevcut değilse görsel fallback'e geç
  }
  return null;
}

async function generate3DStillWithGemini(
  apiKey: string,
  prompt: string
): Promise<string | null> {
  const models = ["gemini-2.5-flash-image", "gemini-2.0-flash-exp-image-generation"];
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseModalities: ["IMAGE", "TEXT"],
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        const inline = part?.inlineData || part?.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || "image/png";
          return `data:${mime};base64,${inline.data}`;
        }
      }
    } catch {
      // devam et
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const { scene_number, scenes, characterAssets } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY tanımlı değil." },
        { status: 500 }
      );
    }

    const targetScenes =
      scene_number !== null && scene_number !== undefined
        ? scenes.filter(
            (s: { scene_number: number }) => s.scene_number === scene_number
          )
        : scenes;

    const renderedItems = [];

    for (const sc of targetScenes) {
      const refDataUrl =
        sc.speaker === "Çınar"
          ? characterAssets?.cinar?.imageUrl
          : characterAssets?.pitircik?.imageUrl;
      const refBase64 =
        typeof refDataUrl === "string" && refDataUrl.includes(",")
          ? refDataUrl.split(",")[1]
          : undefined;

      const motionPrompt = `3D Pixar and DreamWorks style animated movie scene, fluid character animation. An 8-year-old boy explorer in a red hoodie (Cinar) and his cute glowing round green nature spirit companion (Pitircik) are moving, gesturing with their hands, blinking, and talking expressively in a sunlit meadow with flying bees and swaying flowers. Action: ${sc.visual_prompt_3d}. Camera: ${sc.camera_note}. Smooth 3D CGI character motion, 8k, no text.`;

      const videoDataUrl = await generateVeoMotionClip(
        apiKey,
        motionPrompt,
        refBase64
      );

      let stillDataUrl: string | null = null;
      if (!videoDataUrl) {
        stillDataUrl = await generate3DStillWithGemini(apiKey, motionPrompt);
      }

      renderedItems.push({
        scene_number: sc.scene_number,
        video_url: videoDataUrl || `gemini-3d://scene-${sc.scene_number}.png`,
        preview_image_url: stillDataUrl,
        render_mode: videoDataUrl ? "Veo-2 3D Motion Video" : "Gemini 3D Cinema",
        render_status: videoDataUrl || stillDataUrl ? "completed" : "failed",
      });
    }

    return NextResponse.json({
      totalScenesRendered: renderedItems.filter(
        (x) => x.render_status === "completed"
      ).length,
      renderedItems,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "3D Video Üretim Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
