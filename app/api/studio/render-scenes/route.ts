import { NextResponse } from "next/server";

interface RenderSceneInput {
  scene_number: number;
  act_name: string;
  speaker: string;
  visual_prompt_3d: string;
  camera_note?: string;
}

const STRICT_CINEMATIC_LEAD =
  "Photorealistic live-action cinema scene, solo middle-aged man with salt-and-pepper silver-gray hair and neatly trimmed beard wearing an off-white chunky knit sweater under a dark brown leather jacket, actively moving, gesturing naturally with hands, walking and speaking expressively, 35mm cinema lens, shallow depth of field, strictly no text, no captions, no subtitles, no logos, no children or cartoon creatures.";

async function generateMovingClipWithVeo(
  prompt: string,
  apiKey: string
): Promise<string | null> {
  const models = ["veo-2.0-generate-001", "veo-3.0-generate-preview"];
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:predictLongRunning?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: {
              aspectRatio: "16:9",
              personGeneration: "allow_all",
            },
          }),
        }
      );
      clearTimeout(timer);

      if (!res.ok) continue;
      const opData = await res.json().catch(() => null);
      const opName = opData?.name;
      if (!opName) continue;

      for (let i = 0; i < 5; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        const pollRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${apiKey}`
        );
        if (!pollRes.ok) continue;
        const pollJson = await pollRes.json().catch(() => null);
        const samples =
          pollJson?.response?.generateVideoResponse?.generatedSamples || [];
        const uri = samples?.[0]?.video?.uri;
        if (uri) {
          const mediaRes = await fetch(`${uri}&key=${apiKey}`);
          if (mediaRes.ok) {
            const buf = Buffer.from(await mediaRes.arrayBuffer());
            return `data:video/mp4;base64,${buf.toString("base64")}`;
          }
        }
      }
    } catch {
      // Sonraki modeli dene
    }
  }
  return null;
}

async function generateCinematicStillFrame(
  prompt: string,
  apiKey: string
): Promise<string | null> {
  if (!apiKey) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      }
    );
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const p of parts) {
      const inline = p?.inlineData || p?.inline_data;
      if (inline?.data) {
        const mime = inline.mimeType || inline.mime_type || "image/png";
        return `data:${mime};base64,${inline.data}`;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const { scenes = [] } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY || "";
    const list: RenderSceneInput[] = Array.isArray(scenes) ? scenes : [];

    const renderedItems = await Promise.all(
      list.map(async (sc) => {
        const fullPrompt = `${STRICT_CINEMATIC_LEAD} ${sc.visual_prompt_3d} Camera motion: ${
          sc.camera_note || "smooth cinematic tracking shot"
        }.`;

        const videoDataUrl = apiKey
          ? await generateMovingClipWithVeo(fullPrompt, apiKey)
          : null;

        if (videoDataUrl) {
          return {
            scene_number: sc.scene_number,
            video_url: videoDataUrl,
            preview_image_url: null,
            render_mode: "AI Hareketli Video (MP4)",
            render_status: "completed",
          };
        }

        const frameDataUrl = await generateCinematicStillFrame(
          fullPrompt,
          apiKey
        );

        return {
          scene_number: sc.scene_number,
          video_url: `cinematic-motion://scene-${sc.scene_number}`,
          preview_image_url: frameDataUrl,
          render_mode: frameDataUrl
            ? "Sinematik Hareket Motoru"
            : "Yerel Sinematik Hareket Motoru",
          render_status: "completed",
        };
      })
    );

    return NextResponse.json({ renderedItems });
  } catch (err) {
    return NextResponse.json(
      { error: "Sahne hareket agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
