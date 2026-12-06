import { NextResponse } from "next/server";

interface AudioSceneInput {
  scene_number: number;
  speaker: string;
  dialogue_tr?: string;
  translations?: Record<string, { dialogue?: string }>;
}

async function synthesizeNaturalSpeechWav(
  text: string,
  speaker: string,
  apiKey: string
): Promise<string | null> {
  if (!apiKey || !text.trim()) return null;

  const voiceName = speaker === "Pıtırcık" ? "Puck" : "Charon";

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Şu metni doğal, sakin, net ve akıcı bir Türkçe anlatıcı sesiyle seslendir:\n\n${text.trim()}`,
                },
              ],
            },
          ],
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

    clearTimeout(timer);
    if (!res.ok) return null;

    const data = await res.json().catch(() => null);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const p of parts) {
      const inline = p?.inlineData || p?.inline_data;
      if (inline?.data) {
        const mime = inline.mimeType || inline.mime_type || "audio/wav";
        return `data:${mime};base64,${inline.data}`;
      }
    }
  } catch {
    // Sessizce düş; tarayıcı konuşma motoru devreye girer
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const { language = "tr", scenes = [] } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY || "";
    const list: AudioSceneInput[] = Array.isArray(scenes) ? scenes : [];

    const audioItems = await Promise.all(
      list.map(async (sc) => {
        const text =
          language === "tr"
            ? sc.dialogue_tr || ""
            : sc.translations?.[language]?.dialogue || sc.dialogue_tr || "";

        const words = text.trim().split(/\s+/).filter(Boolean);
        const estSec = Number(
          Math.max(2.2, words.length * 0.4).toFixed(1)
        );

        const speechUrl =
          language === "tr"
            ? await synthesizeNaturalSpeechWav(text, sc.speaker || "Çınar", apiKey)
            : null;

        return {
          scene_number: sc.scene_number,
          audio_url: speechUrl,
          estimated_speech_sec: estSec,
          tts_status: speechUrl ? "READY_NATURAL_TTS" : "READY_BROWSER_VOICE",
        };
      })
    );

    return NextResponse.json({ audioItems });
  } catch (err) {
    return NextResponse.json(
      { error: "Seslendirme agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
