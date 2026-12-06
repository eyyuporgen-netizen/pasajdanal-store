import { NextResponse } from "next/server";

interface RenderSceneRequest {
  sceneNumber: number;
  stage: string;
  durationSec: number;
  dialogue: string;
  flowVideoPrompt: string;
  characterImageDataUrl?: string | null;
}

export async function POST(req: Request) {
  try {
    const body: RenderSceneRequest = await req.json();
    const prompt = (body.flowVideoPrompt || "").trim();
    const apiKey = process.env.GEMINI_API_KEY || "";

    if (!prompt) {
      return NextResponse.json(
        { error: "Sahne promptu boş olamaz." },
        { status: 400 }
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Sunucuda GEMINI_API_KEY tanımlı değil. Sahne kartındaki 'Dosya' ile video seçebilir veya doğrudan video URL bağlayabilirsiniz.",
        },
        { status: 400 }
      );
    }

    const instance: Record<string, unknown> = { prompt };
    if (
      body.characterImageDataUrl &&
      body.characterImageDataUrl.startsWith("data:image/")
    ) {
      const commaIdx = body.characterImageDataUrl.indexOf(",");
      const header = body.characterImageDataUrl.slice(0, commaIdx);
      const base64Data = body.characterImageDataUrl.slice(commaIdx + 1);
      const mimeMatch = header.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
      if (mimeMatch && base64Data) {
        instance.image = {
          bytesBase64Encoded: base64Data,
          mimeType: mimeMatch[1],
        };
      }
    }

    const models = ["veo-2.0-generate-001", "veo-3.0-generate-preview"];
    for (const model of models) {
      try {
        const startRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:predictLongRunning?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              instances: [instance],
              parameters: {
                aspectRatio: "16:9",
                personGeneration: "allow_all",
              },
            }),
          }
        );

        if (!startRes.ok) continue;
        const startJson = await startRes.json().catch(() => null);
        const opName = startJson?.name;
        if (!opName) continue;

        for (let attempt = 0; attempt < 18; attempt++) {
          await new Promise((r) => setTimeout(r, 3000));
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
              const videoUrl = `data:video/mp4;base64,${buf.toString(
                "base64"
              )}`;
              return NextResponse.json({
                sceneNumber: body.sceneNumber,
                videoUrl,
                fileName: `sahne-${body.sceneNumber}.mp4`,
              });
            }
          }
        }
      } catch {
        // Sonraki modeli dene
      }
    }

    return NextResponse.json(
      {
        error:
          "Video üretimi tamamlanamadı (API kotası veya model erişimi). Sahne kartından 'Dosya' ile video seçebilir veya video linki yapıştırabilirsiniz.",
      },
      { status: 502 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: "Video oluşturma servisi hatası: " + String(err) },
      { status: 500 }
    );
  }
}
