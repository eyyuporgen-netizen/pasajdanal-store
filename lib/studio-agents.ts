export interface SynthesizedSceneAudio {
  scene_number: number;
  language: StudioLang;
  speaker: "Çınar" | "Pıtırcık";
  voice_profile: string;
  script_text: string;
  estimated_speech_sec: number;
  audio_url: string | null;
  tts_status: "READY_MOCK" | "READY_AUDIO";
}

// 6. AGENT: Seslendirme & Zamanlama Agentı (Çınar & Pıtırcık)
export async function runVoiceAudioAgent(params: {
  scenes: Array<{
    scene_number: number;
    duration_sec: number;
    speaker: "Çınar" | "Pıtırcık";
    dialogue_tr: string;
    translations?: Record<
      "en" | "de" | "ar",
      { dialogue?: string; concept?: string }
    >;
  }>;
  language: StudioLang;
}): Promise<SynthesizedSceneAudio[]> {
  const lang = params.language || "tr";
  const openAiKey = process.env.OPENAI_API_KEY;

  const results: SynthesizedSceneAudio[] = [];

  for (const sc of params.scenes) {
    const text =
      lang === "tr"
        ? sc.dialogue_tr
        : sc.translations?.[lang]?.dialogue || sc.dialogue_tr;

    const voiceProfile =
      sc.speaker === "Çınar"
        ? `${STUDIO_CHARACTERS.cinar.voiceToneTr} (${lang.toUpperCase()})`
        : `${STUDIO_CHARACTERS.pitircik.voiceToneTr} (${lang.toUpperCase()})`;

    // Ortalama 6-9 yaş çocuk anlatım hızı (~125 kelime/dk => ~2.1 kelime/sn)
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    const estimatedSpeechSec = Math.max(
      3,
      Math.min(sc.duration_sec, Number((wordCount / 2.1).toFixed(1)))
    );

    let audioUrl: string | null = null;
    let ttsStatus: "READY_MOCK" | "READY_AUDIO" = "READY_MOCK";

    if (openAiKey && text.trim().length > 0) {
      try {
        const ttsRes = await fetch("https://api.openai.com/v1/audio/speech", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openAiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "tts-1",
            voice: sc.speaker === "Çınar" ? "nova" : "alloy",
            input: text.slice(0, 1000),
          }),
        });

        if (ttsRes.ok) {
          const arrBuf = await ttsRes.arrayBuffer();
          const base64Audio = Buffer.from(arrBuf).toString("base64");
          audioUrl = `data:audio/mpeg;base64,${base64Audio}`;
          ttsStatus = "READY_AUDIO";
        }
      } catch {
        // API erişilemezse güvenli simülasyon durumuna düş
      }
    }

    results.push({
      scene_number: sc.scene_number,
      language: lang,
      speaker: sc.speaker,
      voice_profile: voiceProfile,
      script_text: text,
      estimated_speech_sec: estimatedSpeechSec,
      audio_url: audioUrl,
      tts_status: ttsStatus,
    });
  }

  return results;
}
