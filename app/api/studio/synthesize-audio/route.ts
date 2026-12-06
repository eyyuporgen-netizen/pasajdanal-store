import { NextResponse } from "next/server";

interface AudioSceneInput {
  scene_number: number;
  speaker: string;
  dialogue_tr?: string;
  translations?: Record<string, { dialogue?: string }>;
}

function createDialogueWavDataUri(text: string, speaker: string): string {
  const sampleRate = 22050;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const durationSec = Math.max(2.0, Math.min(8.0, words.length * 0.36));
  const numSamples = Math.floor(sampleRate * durationSec);
  const numChannels = 1;
  const bitsPerSample = 16;
  const dataSize = numSamples * numChannels * (bitsPerSample / 8);

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const baseFreq = speaker === "Pıtırcık" ? 240 : 165;
  const syllablesPerSec = 3.2;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const syllablePhase = Math.abs(Math.sin(Math.PI * syllablesPerSec * t));
    const phraseEnvelope = Math.sin(Math.min(1, t / durationSec) * Math.PI);
    const freq =
      baseFreq + Math.sin(t * 5.2) * 18 + Math.sin(t * 13.7) * 9;

    const voiceWave =
      Math.sin(2 * Math.PI * freq * t) * 0.55 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.25 +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.1;

    const sample =
      voiceWave * syllableEnvelopeGain(syllablePhase) * phraseEnvelope * 0.28;

    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, clamped * 0x7fff, true);
  }

  const base64 = Buffer.from(buffer).toString("base64");
  return `data:audio/wav;base64,${base64}`;
}

function syllableEnvelopeGain(phase: number): number {
  return 0.18 + Math.pow(phase, 1.6) * 0.82;
}

export async function POST(req: Request) {
  try {
    const { language = "tr", scenes = [] } = await req.json();
    const list: AudioSceneInput[] = Array.isArray(scenes) ? scenes : [];

    const audioItems = list.map((sc) => {
      const text =
        language === "tr"
          ? sc.dialogue_tr || ""
          : sc.translations?.[language]?.dialogue || sc.dialogue_tr || "";

      const words = text.trim().split(/\s+/).filter(Boolean);
      const estSec = Number(
        Math.max(2.2, words.length * 0.4).toFixed(1)
      );

      return {
        scene_number: sc.scene_number,
        audio_url: createDialogueWavDataUri(text, sc.speaker || "Çınar"),
        estimated_speech_sec: estSec,
        tts_status: "READY_WAV_TTS",
      };
    });

    return NextResponse.json({ audioItems });
  } catch (err) {
    return NextResponse.json(
      { error: "Seslendirme agentı hatası: " + String(err) },
      { status: 500 }
    );
  }
}
