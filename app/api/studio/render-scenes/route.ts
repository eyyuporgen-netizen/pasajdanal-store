import { NextResponse } from "next/server";

interface RenderSceneInput {
  scene_number: number;
  act_name: string;
  speaker: "Çınar" | "Pıtırcık" | string;
  visual_prompt_3d: string;
  camera_note?: string;
}

async function generateRealAiSceneClip(
  sc: RenderSceneInput,
  apiKey: string,
  cinarImg?: string | null,
  pitircikImg?: string | null
) {
  const prompt = [
    "3D Pixar-style family animation film shot, 16:9 widescreen, 24fps smooth cinematic motion.",
    sc.visual_prompt_3d,
    `Active speaking character: ${sc.speaker} moving naturally, expressive facial animation, warm sunlight, shallow depth of field, no text or subtitles.`,
    sc.camera_note ? `Camera direction: ${sc.camera_note}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  // 1. Önce Gemini / Veo video modeli ile gerçek AI video klibi dene
  const videoModels = ["veo-3.0-generate-preview", "veo-2.0-generate-001"];
  for (const model of videoModels) {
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

      if (res.ok) {
        const opData = await res.json();
        const opName = opData?.name;
        if (opName) {
          // Kısa yoklama (poll) ile video hazırlandıysa al
          for (let attempt = 0; attempt < 4; attempt++) {
            await new Promise((r) => setTimeout(r, 3000));
            const pollRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/${opName}?key=${apiKey}`
            );
            if (!pollRes.ok) continue;
            const pollJson = await pollRes.json();
            const samples =
              pollJson?.response?.generateVideoResponse?.generatedSamples || [];
            const uri = samples?.[0]?.video?.uri;
            if (uri) {
              const videoFetch = await fetch(`${uri}&key=${apiKey}`);
              if (videoFetch.ok) {
                const buf = Buffer.from(await videoFetch.arrayBuffer());
                return {
                  scene_number: sc.scene_number,
                  video_url: `data:video/mp4;base64,${buf.toString("base64")}`,
                  preview_image_url: null,
                  render_mode: `AI Video (${model})`,
                  render_status: "completed",
                };
              }
            }
          }
        }
      }
    } catch {
      // Video modeli bu anahtarda açık değilse 3D sahne render'ına geç
    }
  }

  // 2. Video API kotası yoksa karakter referanslı 3D sahne karesi üret
  try {
    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    const refUrl = sc.speaker === "Çınar" ? cinarImg : pitircikImg;
    if (refUrl && refUrl.startsWith("data:image/")) {
      const match = refUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: { mimeType: match[1], data: match[2] },
        });
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 11000);
    const imgRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      }
    );
    clearTimeout(timer);

    if (imgRes.ok) {
      const imgData = await imgRes.json();
      const outParts = imgData?.candidates?.[0]?.content?.parts || [];
      for (const p of outParts) {
        const inline = p?.inlineData || p?.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || "image/png";
          return {
            scene_number: sc.scene_number,
            video_url: `3d-scene://scene-${sc.scene_number}`,
            preview_image_url: `data:${mime};base64,${inline.data}`,
            render_mode: "AI 3D Sahne + Karakter Referanslı",
            render_status: "completed",
          };
        }
      }
    }
  } catch {
    // Fallback
  }

  return {
    scene_number: sc.scene_number,
    video_url: `flow-ready://scene-${sc.scene_number}`,
    preview_image_url: (sc.speaker === "Çınar" ? cinarImg : pitircikImg) || null,
    render_mode: "Google Flow Prompt Hazır",
    render_status: "ready_for_flow",
  };
}

export async function POST(req: Request) {
  try {
    const { scenes = [], characterAssets } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY || "";
    const cinarImg = characterAssets?.cinar?.imageUrl || null;
    const pitircikImg = characterAssets?.pitircik?.imageUrl || null;

    const list: RenderSceneInput[] = Array.isArray(scenes) ? scenes : [];
    const results = await Promise.all(
      list.map((sc) =>
        generateRealAiSceneClip(sc, apiKey, cinarImg, pitircikImg)
      )
    );

    return NextResponse.json({ renderedItems: results });
  } catch (err) {
    return NextResponse.json(
      { error: "AI Sahne Video Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
