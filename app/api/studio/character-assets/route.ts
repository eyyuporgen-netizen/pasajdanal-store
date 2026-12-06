import { NextResponse } from "next/server";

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
      cinar: `3D Pixar and Disney animation movie style character portrait of Cinar, an energetic 8-year-old Turkish boy explorer with messy brown hair, big expressive hazel eyes, warm smile, wearing a red adventure hoodie and small backpack, soft volumetric sunlight, enchanted forest meadow bokeh background, ultra detailed 3D render, 8k, no text`,
      pitircik: `3D Pixar and Disney animation movie style character portrait of Pitircik, a cute glowing friendly little nature spirit companion with big sparkling cyan eyes, cute round luminous body and tiny leaf antenna, floating gently in a magical sunlit meadow, ultra detailed 3D render, 8k, no text`,
    };

    const assets = [];

    for (const key of targets) {
      const prompt = `${prompts[key]}. Episode theme: ${theme}, topic: ${topic}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: {
              sampleCount: 1,
              aspectRatio: "1:1",
            },
          }),
        }
      );

      const data = await res.json();
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;

      if (!b64) {
        return NextResponse.json(
          {
            error:
              data?.error?.message ||
              "Imagen 3 görsel üretemedi. API kotanızı veya model erişimini kontrol edin.",
          },
          { status: 502 }
        );
      }

      assets.push({
        characterKey: key,
        promptSummary:
          key === "cinar"
            ? "Çınar • 3D Pixar Macera Kaşifi (Imagen 3 Render)"
            : "Pıtırcık • 3D Işıltılı Doğa Dostu (Imagen 3 Render)",
        imageUrl: `data:image/png;base64,${b64}`,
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
