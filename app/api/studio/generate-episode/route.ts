import { NextResponse } from "next/server";

interface GenerateScriptBody {
  topic: string;
  durationSec: number;
  characterFlowUrl?: string;
}

export async function POST(req: Request) {
  try {
    const body: GenerateScriptBody = await req.json();
    const topic = (body.topic || "").trim();
    const durationSec = Math.max(15, Math.min(3600, Number(body.durationSec || 60)));
    const characterFlowUrl = (body.characterFlowUrl || "").trim();

    if (!topic) {
      return NextResponse.json(
        { error: "Lütfen önce bir video konusu girin." },
        { status: 400 }
      );
    }

    const avgSceneSec = durationSec <= 90 ? 10 : 15;
    const sceneCount = Math.max(3, Math.min(48, Math.round(durationSec / avgSceneSec)));
    const baseSec = Math.floor(durationSec / sceneCount);
    const remainder = durationSec - baseSec * sceneCount;

    const stages = ["Giriş", "Gelişme", "Derinleşme", "Örnek & Uygulama", "Özet"];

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
          ? `"${topic}" konusunu ele alıyoruz. Bu ${durationSec} saniyelik bölümde temel noktaları adım adım inceleyeceğiz.`
          : idx === sceneCount - 1
          ? `"${topic}" üzerine konuştuğumuz ana noktaları toparlayalım. Şimdi öğrendiklerimizi kendi akışımıza uygulayabiliriz.`
          : `${stage} adımı (Sahne ${sceneNumber}): "${topic}" başlığında öne çıkan ${idx}. kritik noktayı ve pratik karşılığını net şekilde değerlendiriyoruz.`;

      const charRefNote = characterFlowUrl
        ? `Consistent lead character from reference (${characterFlowUrl}), `
        : "Consistent lead character, ";

      const flowVideoPrompt = `${charRefNote}photorealistic cinematic scene for "${topic}", stage: ${stage}, natural movement, expressive speaking posture, smooth camera motion, 16:9 widescreen, no text or subtitles.`;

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
      title: `${topic} — ${durationSec} sn Video İçeriği`,
      scenes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "İçerik metni agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
