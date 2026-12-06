import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { language = "tr", scenes } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY tanımlı değil." },
        { status: 500 }
      );
    }

    const audioItems = [];

    for (const sc of scenes || []) {
      const text =
        language === "tr"
          ? sc.dialogue_tr
          : sc.translations?.[language]?.dialogue || sc.dialogue_tr;

      const voiceName = sc.speaker === "Çınar" ? "Puck" : "Leda";
      const prompt =
        sc.speaker === "Çınar"
          ? `8 yaşında meraklı ve enerjik bir erkek çocuk sesiyle, doğal ve canlı bir tonda seslendir: "${text}"`
          : `Sevimli, neşeli ve arkadaş canlısı küçük bir çizgi film karakteri sesiyle seslendir: "${text}"`;

      let audioDataUrl: string | null = null;

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName,
                    },
                  },
                },
              },
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const parts = data?.candidates?.[0]?.content?.parts || [];
          for (const part of parts) {
            const inline = part?.inlineData || part?.inline_data;
            if (inline?.data) {
              const mime = inline.mimeType || inline.mime_type || "audio/wav";
              audioDataUrl = `data:${mime};base64,${inline.data}`;
              break;
            }
          }
        }
      } catch {
        // TTS çağrısı başarısız olursa istemci tarafı ses motoru devreye girer
      }

      const wordCount = String(text || "").trim().split(/\s+/).length;
      audioItems.push({
        scene_number: sc.scene_number,
        audio_url: audioDataUrl,
        estimated_speech_sec: Number(Math.max(2.5, wordCount * 0.42).toFixed(1)),
        tts_status: audioDataUrl ? "READY_GEMINI_TTS" : "READY_BROWSER_TTS",
      });
    }

    return NextResponse.json({
      totalScenesSynthesized: audioItems.length,
      audioItems,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Seslendirme Agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
