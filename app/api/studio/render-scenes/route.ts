import { NextResponse } from "next/server";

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
        ? scenes.filter((s: { scene_number: number }) => s.scene_number === scene_number)
        : scenes;

    const renderedItems = [];

    for (const sc of targetScenes) {
      const scenePrompt = `3D Pixar and DreamWorks animated movie still, widescreen 16:9 shot. An 8-year-old Turkish boy explorer in a red hoodie (Cinar) and his cute glowing round little nature spirit friend (Pitircik) together in a vibrant sunlit 3D animated world. Scene action: ${sc.visual_prompt_3d}. Concept: ${sc.on_screen_concept_tr}. Camera: ${sc.camera_note}. Rich cinematic lighting, lush 3D foliage, depth of field, vibrant colors, 8k animation movie frame, strictly no text or subtitles in image.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instances: [{ prompt: scenePrompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio: "16:9",
            },
          }),
        }
      );

      const data = await res.json();
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;

      renderedItems.push({
        scene_number: sc.scene_number,
        video_url: `imagen3://scene-${sc.scene_number}.png`,
        preview_image_url: b64 ? `data:image/png;base64,${b64}` : null,
        render_mode: "Imagen-3 3D Cinema",
        render_status: b64 ? "completed" : "failed",
      });
    }

    return NextResponse.json({
      totalScenesRendered: renderedItems.filter((x) => x.preview_image_url).length,
      renderedItems,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "3D Sahne Render Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
