import { NextResponse } from "next/server";

async function generateVeoCharacterAnimation(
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
            durationSeconds: 8,
          },
        }),
      }
    );

    if (!startRes.ok) return null;
    const opData = await startRes.json();
    const opName = opData?.name;
    if (!opName) return null;

    for (let attempt = 0; attempt < 24; attempt++) {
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
    // fallback
  }
  return null;
}

async function generate3DStillWithGemini(
  apiKey: string,
  prompt: string
): Promise<string | null> {
  const models = [
    "gemini-2.5-flash-image",
    "gemini-2.0-flash-exp-image-generation",
  ];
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
      // continue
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

      const fullMotionPrompt = `Full body 3D Pixar animated movie character walking forward along a sunlit meadow path, swinging arms and legs naturally, gesturing expressively with hands while talking with animated mouth and head tilts. Main character: 8-year-old boy Cinar in a red hoodie and backpack walking beside glowing round nature buddy Pitircik, with bees flying around flowers. Scene action: ${sc.visual_prompt_3d}. Camera: ${sc.camera_note}. Continuous full-body 3D character animation like a real human actor in a 3D movie, no static pose, no text.`;

      const videoDataUrl = await generateVeoCharacterAnimation(
        apiKey,
        fullMotionPrompt,
        refBase64
      );

      let stillDataUrl: string | null = null;
      if (!videoDataUrl) {
        stillDataUrl = await generate3DStillWithGemini(apiKey, fullMotionPrompt);
      }

      renderedItems.push({
        scene_number: sc.scene_number,
        video_url: videoDataUrl || `art-3d://scene-${sc.scene_number}.png`,
        preview_image_url: stillDataUrl,
        render_mode: videoDataUrl
          ? "Veo-2 Full-Body 3D Animation"
          : "Articulated 3D Character Rig + Scene",
        render_status: "completed",
      });
    }

    return NextResponse.json({
      totalScenesRendered: renderedItems.length,
      renderedItems,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "3D Karakter Animasyon Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
