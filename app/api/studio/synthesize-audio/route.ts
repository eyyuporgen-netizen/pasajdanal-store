import { NextResponse } from "next/server";

function pcm16ToWavBase64(pcmBase64: string, sampleRate = 24000): string {
  const pcmBuffer = Buffer.from(pcmBase64, "base64");
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  const wavBuffer = Buffer.alloc(44 + dataSize);
  wavBuffer.write("RIFF", 0);
  wavBuffer.writeUInt32LE(36 + dataSize, 4);
  wavBuffer.write("WAVE", 8);
  wavBuffer.write("fmt ", 12);
  wavBuffer.writeUInt32LE(16, 16);
  wavBuffer.writeUInt16LE(1, 20);
  wavBuffer.writeUInt16LE(numChannels, 22);
  wavBuffer.writeUInt32LE(sampleRate, 24);
  wavBuffer.writeUInt32LE(byteRate, 28);
  wavBuffer.writeUInt16LE(blockAlign, 32);
  wavBuffer.writeUInt16LE(bitsPerSample, 34);
  wavBuffer.write("data", 36);
  wavBuffer.writeUInt32LE(dataSize, 40);
  pcmBuffer.copy(wavBuffer, 44);

  return wavBuffer.toString("base64");
}

async function synthesizeSingleScene(
  sc: {
    scene_number: number;
    speaker?: string;
    dialogue_tr?: string;
    duration_sec?: number;
    translations?: Record<string, { dialogue?: string }>;
  },
  language: string,
  apiKey: string
) {
  const text =
    language === "tr"
      ? sc.dialogue_tr || ""
      : sc.translations?.[language]?.dialogue || sc.dialogue_tr || "";

  const wordCount = Math.max(1, String(text).trim().split(/\s+/).length);
  const estimatedSec = Number(Math.max(2.5, wordCount * 0.42).toFixed(1));
  const voiceName = sc.speaker === "Çınar" ? "Puck" : "Leda";

  let audioDataUrl: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const prompt =
      sc.speaker === "Çınar"
        ? `8 yaşında meraklı ve enerjik bir erkek çocuk sesiyle oku: "${text}"`
        : `Neşeli, sevimli ve arkadaş canlısı bir 3D karakter sesiyle oku: "${text}"`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        const inline = part?.inlineData || part?.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || "audio/L16";
          if (mime.includes("L16") || mime.includes("pcm")) {
            const rateMatch = mime.match(/rate=(\d+)/);
            const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
            const wavB64 = pcm16ToWavBase64(inline.data, sampleRate);
            audioDataUrl = `data:audio/wav;base64,${wavB64}`;
          } else {
            audioDataUrl = `data:${mime};base64,${inline.data}`;
          }
          break;
        }
      }
    }
  } catch {
    // Zaman aşımında null döner; istemci saniyeler içinde anında ses hazırlar
  }

  return {
    scene_number: sc.scene_number,
    audio_url: audioDataUrl,
    estimated_speech_sec: estimatedSec,
    tts_status: audioDataUrl ? "READY_WAV_TTS" : "READY_INSTANT_VOICE",
  };
}

export async function POST(req: Request) {
  try {
    const { language = "tr", scenes = [] } = await req.json();
    const apiKey = process.env.GEMINI_API_KEY || "";

    const list = Array.isArray(scenes) ? scenes : [];
    const settled = await Promise.allSettled(
      list.map((sc) => synthesizeSingleScene(sc, language, apiKey))
    );

    const audioItems = settled.map((item, idx) => {
      if (item.status === "fulfilled") return item.value;
      const sc = list[idx] || { scene_number: idx + 1, duration_sec: 6 };
      return {
        scene_number: sc.scene_number,
        audio_url: null,
        estimated_speech_sec: Number(sc.duration_sec || 6),
        tts_status: "READY_INSTANT_VOICE",
      };
    });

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
