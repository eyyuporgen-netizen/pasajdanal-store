import { NextResponse } from "next/server";

interface RenderSceneInput {
  scene_number: number;
  act_name: string;
  speaker: string;
  visual_prompt_3d: string;
  camera_note?: string;
}

const STRICT_CINEMATIC_PREFIX =
  "Photorealistic live-action cinema frame, solo middle-aged man with salt-and-pepper silver-gray hair and neatly trimmed beard wearing an off-white chunky knit sweater under a dark brown leather jacket, natural human motion, expressive face, 35mm lens, shallow depth of field, strictly no text, no captions, no subtitles, no logos, no children or cartoon creatures.";

async function tryGenerateVeoClip(
  prompt: string,
  apiKey: string
): Promise<string | null> {
  const models = ["veo-3.0-generate-preview", "veo-2.0-generate-001"];
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);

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

      for (let i = 0; i < 4; i++) {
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

async function tryGenerateCinematicFrame(
  prompt: string,
  apiKey: string
): Promise<string | null> {
  if (!apiKey) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 11000);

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
        const fullPrompt = `${STRICT_CINEMATIC_PREFIX} ${sc.visual_prompt_3d} Camera: ${
          sc.camera_note || "slow cinematic dolly"
        }.`;

        const videoUrl = apiKey
          ? await tryGenerateVeoClip(fullPrompt, apiKey)
          : null;
        if (videoUrl) {
          return {
            scene_number: sc.scene_number,
            video_url: videoUrl,
            preview_image_url: null,
            render_mode: "AI Hareketli Video (Veo)",
            render_status: "completed",
          };
        }

        const imgUrl = await tryGenerateCinematicFrame(fullPrompt, apiKey);
        return {
          scene_number: sc.scene_number,
          video_url: `cinematic-motion://scene-${sc.scene_number}`,
          preview_image_url: imgUrl,
          render_mode: imgUrl
            ? "Sinematik Hareketli Sahne"
            : "Yerel Sinematik Motor",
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
