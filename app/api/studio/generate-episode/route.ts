import { NextResponse } from "next/server";

interface GenerateScriptBody {
  topic: string;
  durationSec: number;
  characterFlowUrl?: string;
  characterPrompt?: string;
}

export async function POST(req: Request) {
  try {
    const body: GenerateScriptBody = await req.json();
    const topic = (body.topic || "").trim();
    const durationSec = Math.max(
      15,
      Math.min(3600, Number(body.durationSec || 60))
    );
    const characterFlowUrl = (body.characterFlowUrl || "").trim();
    const characterPrompt = (body.characterPrompt || "").trim();

    if (!topic) {
      return NextResponse.json(
        { error: "Lütfen önce bir video konusu girin." },
        { status: 400 }
      );
    }

    const avgSceneSec = durationSec <= 90 ? 10 : 15;
    const sceneCount = Math.max(
      3,
      Math.min(48, Math.round(durationSec / avgSceneSec))
    );
    const baseSec = Math.floor(durationSec / sceneCount);
    const remainder = durationSec - baseSec * sceneCount;

    const stages = [
      "Giriş",
      "Gelişme",
      "Derinleşme",
      "Örnek & Uygulama",
      "Özet",
    ];

    const scenes = Array.from({ length: sceneCount }, (_, idx) => {
      const sceneNumber = idx + 1;
      const sec = baseSec + (idx < remainder ? 1 : 0);
      const stage =
        idx === 0
          ? "Giriş"
          : idx === sceneCount - 1
          ? "Özet"
          : stages[1 + (idx % 3)];

      const dialogue =
        idx === 0
          ? `"${topic}" konusunu ele alıyoruz. Bu ${durationSec} saniyelik bölümde olayları adım adım takip edeceğiz.`
          : idx === sceneCount - 1
          ? `"${topic}" ile ilgili yaşadıklarımızı toparlayalım. Her yeni gün yeni bir öğrenme ve keşif fırsatı sunuyor.`
          : `${stage} (${sceneNumber}. sahne): "${topic}" akışında ${idx}. anı ve yaşanan gelişmeyi sade ve anlaşılır şekilde aktarıyoruz.`;

      const anchorPrefix = characterFlowUrl
        ? `Consistent character matching reference (${characterFlowUrl}), `
        : characterPrompt
        ? `${characterPrompt}, `
        : "Consistent main character, ";

      const flowVideoPrompt = `${anchorPrefix}cinematic scene for "${topic}", stage: ${stage}, natural movement, expressive posture, smooth camera motion, 16:9 widescreen, no text or subtitles.`;

      return {
        sceneNumber,
        stage,
        durationSec: sec,
        dialogue,
        flowVideoPrompt,
        videoUrl: "",
      };
    });

    return NextResponse.json({
      topic,
      durationSec,
      sceneCount,
      title: `${topic} — ${durationSec} sn İçerik Metni`,
      scenes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "İçerik metni agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
