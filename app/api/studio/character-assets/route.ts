import { NextResponse } from "next/server";

const GEMINI_IMAGE_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-exp-image-generation",
];

async function generateImageWithGemini(
  apiKey: string,
  prompt: string
): Promise<{ base64: string; mimeType: string } | { error: string }> {
  let lastError = "Görsel üretilemedi.";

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

      const data = await res.json();

      if (!res.ok) {
        lastError = data?.error?.message || `${model} yanıt vermedi (${res.status}).`;
        continue;
      }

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

      lastError = `${model} yanıtında görsel verisi bulunamadı.`;
    } catch (err) {
      lastError = `${model} çağrı hatası: ${String(err)}`;
    }
  }

  return { error: lastError };
}

export async function POST(req: Request) {
  try {
    const { theme, topic, characters } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY bulunamadı. .env.local dosyasını kontrol edin." },
        { status: 500 }
      );
    }

    const targets: Array<"cinar" | "pitircik"> =
      Array.isArray(characters) && characters.length > 0
        ? characters
        : ["cinar", "pitircik"];

    const prompts: Record<"cinar" | "pitircik", string> = {
      cinar:
        "Generate a 3D Pixar and Disney style animated movie character portrait of Cinar, an energetic 8-year-old boy explorer with messy brown hair, big expressive hazel eyes, warm friendly smile, wearing a red adventure hoodie and small backpack, soft sunlit meadow bokeh background, high detail 3D CGI render, no text.",
      pitircik:
        "Generate a 3D Pixar and Disney style animated movie character portrait of Pitircik, a cute glowing round nature spirit companion with big sparkling cyan eyes and a tiny leaf antenna, floating gently in a sunlit magical meadow, high detail 3D CGI render, no text.",
    };

    const assets = [];

    for (const key of targets) {
      const fullPrompt = `${prompts[key]} Theme: ${theme || "Doğa & Hayvanlar"}, Topic: ${topic || "Macera"}.`;
      const result = await generateImageWithGemini(apiKey, fullPrompt);

      if ("error" in result) {
        return NextResponse.json(
          { error: `Karakter Görsel Agentı hatası: ${result.error}` },
          { status: 502 }
        );
      }

      assets.push({
        characterKey: key,
        promptSummary:
          key === "cinar"
            ? "Çınar • 3D Pixar Macera Kaşifi (Gemini 3D Render)"
            : "Pıtırcık • 3D Işıltılı Doğa Dostu (Gemini 3D Render)",
        imageUrl: `data:${result.mimeType};base64,${result.base64}`,
      });
    }

    return NextResponse.json({ assets });
  } catch (err) {
    return NextResponse.json(
      { error: "Karakter Görsel Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
