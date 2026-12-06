import { NextResponse } from "next/server";

const GEMINI_IMAGE_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-exp-image-generation",
];

async function generateSceneFrameWithGemini(
  apiKey: string,
  prompt: string
): Promise<{ base64: string; mimeType: string } | null> {
  for (const model of GEMINI_IMAGE_MODELS) {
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
          return {
            base64: inline.data,
            mimeType: inline.mimeType || inline.mime_type || "image/png",
          };
        }
      }
    } catch {
      // sıradaki modele geç
    }
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const { scene_number, scenes } = await req.json();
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
      const scenePrompt = `Generate a widescreen 16:9 3D animated movie frame in Pixar/DreamWorks style. An 8-year-old boy explorer in a red hoodie (Cinar) and his cute glowing round nature spirit friend (Pitircik) together in a vibrant sunlit 3D world. Action: ${sc.visual_prompt_3d}. Concept: ${sc.on_screen_concept_tr}. Camera: ${sc.camera_note}. Rich lighting, lush 3D environment, depth of field, no text or subtitles in the image.`;

      const frame = await generateSceneFrameWithGemini(apiKey, scenePrompt);

      renderedItems.push({
        scene_number: sc.scene_number,
        video_url: `gemini-3d://scene-${sc.scene_number}.png`,
        preview_image_url: frame
          ? `data:${frame.mimeType};base64,${frame.base64}`
          : null,
        render_mode: "Gemini 3D Cinema",
        render_status: frame ? "completed" : "failed",
      });
    }

    return NextResponse.json({
      totalScenesRendered: renderedItems.filter((x) => Boolean(x.preview_image_url))
        .length,
      renderedItems,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "3D Sahne Render Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
