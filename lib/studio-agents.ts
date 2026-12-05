export type StudioTheme =
  | "Doğa & Hayvanlar"
  | "Bilim & Uzay"
  | "Tarih & İcatlar";

export type StudioLang = "tr" | "en" | "de" | "ar";

export type ActName = "Hook" | "Problem" | "Discovery" | "Quiz" | "Summary";

export interface CharacterProfile {
  key: "cinar" | "pitircik";
  name: string;
  role: string;
  visualAnchor: string;
  voiceToneTr: string;
}

export interface PlannedSlot {
  scene_number: number;
  act_name: ActName;
  duration_sec: number;
  speaker: "Çınar" | "Pıtırcık";
  learning_goal: string;
}

export interface ScriptedScene extends PlannedSlot {
  dialogue_tr: string;
  on_screen_concept_tr: string;
}

export interface DirectedScene extends ScriptedScene {
  visual_prompt_3d: string;
  camera_note: string;
  sfx_note: string;
}

export interface LocalizedScene extends DirectedScene {
  translations: Record<
    Exclude<StudioLang, "tr">,
    { dialogue: string; concept: string }
  >;
}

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

export interface RenderedSceneVisual {
  scene_number: number;
  act_name: ActName;
  duration_sec: number;
  visual_prompt_3d: string;
  camera_note: string;
  render_mode: "HYBRID_3D_ANIMATION" | "AI_IMAGE_READY";
  video_url: string;
  preview_image_url: string | null;
  render_status: "RENDER_READY" | "ASSET_GENERATED";
}

export interface YoutubePublishResult {
  episodeCode: string;
  draftId: string;
  publishMode: "YOUTUBE_API_DRAFT" | "STUDIO_DRAFT_PACKAGE";
  selfDeclaredMadeForKids: true;
  privacyStatus: "private";
  targetAgeGroup: "6-9";
  titleTr: string;
  descriptionTr: string;
  chapters: Array<{ timestamp: string; label: string }>;
  localizedMetadata: Record<StudioLang, { title: string; tags: string[] }>;
}

export const STUDIO_CHARACTERS: Record<"cinar" | "pitircik", CharacterProfile> = {
  cinar: {
    key: "cinar",
    name: "Çınar",
    role: "8 yaşında meraklı, enerjik ve gözlemci çocuk kaşif",
    visualAnchor:
      "8-year-old boy Cinar with curly chestnut hair, big expressive warm eyes, blue explorer vest over striped t-shirt and canvas backpack",
    voiceToneTr:
      "Enerjik, meraklı ve çocuklarla sohbet eden 8 yaş erkek çocuk sesi",
  },
  pitircik: {
    key: "pitircik",
    name: "Pıtırcık",
    role: "Çınar'ın sevimli, yuvarlak hatlı ve duygularını gözleriyle gösteren keşif dostu",
    visualAnchor:
      "cute round miniature nature-bot buddy Pitircik with expressive glowing eyes, soft matte-glossy pastel shell, small antenna and leaf badge",
    voiceToneTr: "Neşeli, sevimli ve yardımsever yardımcı karakter sesi",
  },
};

const PIXAR_3D_BASE =
  "3D Pixar-style family animation, soft global illumination, expressive big eyes, rounded friendly proportions, tactile material detail, clean frame with zero embedded text";

export function runCurriculumAgent(params: {
  theme: StudioTheme;
  topic: string;
  targetDurationSec?: number;
}): {
  titleTr: string;
  synopsisTr: string;
  slots: PlannedSlot[];
} {
  const targetSec = params.targetDurationSec || 480;
  const cleanTopic =
    params.topic.trim() || "Arılar ve Çiçeklerin Gizli Dostluğu";

  const titleTr = `${cleanTopic} — ${params.theme} (6–9 Yaş)`;
  const synopsisTr = `Çınar ve Pıtırcık, "${cleanTopic}" konusunu 8 dakikalık maceralı bir keşifle inceler; merak kancası, problem, keşif, interaktif mini test ve 3 altın özetle konuyu öğretir.`;

  const actDistribution: Array<{
    act: ActName;
    scenes: number;
    secPerScene: number;
    goal: string;
  }> = [
    {
      act: "Hook",
      scenes: 5,
      secPerScene: 10,
      goal: "İlk 50 saniyede merak uyandıran soru ve açılış sahnesi",
    },
    {
      act: "Problem",
      scenes: 10,
      secPerScene: 10,
      goal: "Konunun neden önemli olduğunu günlük yaşam problemiyle göstermek",
    },
    {
      act: "Discovery",
      scenes: 18,
      secPerScene: 10,
      goal: "3 temel kavramı adım adım görsel benzetmelerle açıklamak",
    },
    {
      act: "Quiz",
      scenes: 9,
      secPerScene: 10,
      goal: "6-9 yaş için 3 interaktif soru ve neşeli cevap kontrolü",
    },
    {
      act: "Summary",
      scenes: 6,
      secPerScene: 10,
      goal: "3 altın bilgiyi özetlemek ve bir sonraki keşfe köprü kurmak",
    },
  ];

  const slots: PlannedSlot[] = [];
  let num = 1;
  let allocated = 0;

  for (const item of actDistribution) {
    for (let i = 0; i < item.scenes; i++) {
      const isLast = item.act === "Summary" && i === item.scenes - 1;
      const remaining = targetSec - allocated;
      const duration = isLast
        ? Math.max(10, remaining)
        : Math.min(item.secPerScene, Math.max(5, remaining));

      slots.push({
        scene_number: num,
        act_name: item.act,
        duration_sec: duration,
        speaker: num % 2 === 1 ? "Çınar" : "Pıtırcık",
        learning_goal: item.goal,
      });

      allocated += duration;
      num += 1;
    }
  }

  return { titleTr, synopsisTr, slots };
}

export function runScriptAgent(params: {
  theme: StudioTheme;
  topic: string;
  slots: PlannedSlot[];
}): ScriptedScene[] {
  const topic = params.topic.trim() || "Arılar ve Çiçeklerin Gizli Dostluğu";

  return params.slots.map((slot, idx) => {
    const stepInAct = idx + 1;
    let dialogue_tr = "";
    let on_screen_concept_tr = "";

    if (slot.act_name === "Hook") {
      dialogue_tr =
        stepInAct === 1
          ? `Pıtırcık, bak! Bugün "${topic}" hakkında harika bir sırrı çözmek için yola çıkıyoruz. Hazır mısın?`
          : `Neden doğadaki bu küçük detaylar bu kadar büyük işler başarıyor? Hadi ilk ipucunu birlikte bulalım!`;
      on_screen_concept_tr = `${params.theme} • Merak Kancası`;
    } else if (slot.act_name === "Problem") {
      dialogue_tr = `Eğer "${topic}" olmasaydı doğada veya çevremizde neler değişirdi? Gel bunu adım adım inceleyelim!`;
      on_screen_concept_tr = `${params.theme} • Keşif Sorusu`;
    } else if (slot.act_name === "Discovery") {
      const part = ((stepInAct - 1) % 3) + 1;
      dialogue_tr =
        part === 1
          ? `İşte 1. adım: "${topic}" konusunun temelini basit bir örnekle gözümüzün önünde canlandıralım.`
          : part === 2
          ? `İşte 2. adım: Parçalar bir araya geldiğinde nasıl birlikte çalıştığını görüyorsun değil mi?`
          : `İşte 3. adım: Bu küçük etki büyüyerek çevremizdeki canlılara ve yaşama doğrudan katkı sağlar!`;
      on_screen_concept_tr = `Keşif Adımı ${part}/3`;
    } else if (slot.act_name === "Quiz") {
      const qNo = ((stepInAct - 1) % 3) + 1;
      dialogue_tr = `Mini test zamanı (${qNo}/3)! Öğrendiklerimizi hatırlayalım: "${topic}" bize doğanın en akıllı düzenini gösterir!`;
      on_screen_concept_tr = `İnteraktif Mini Test ${qNo}/3`;
    } else {
      dialogue_tr = `Bugün "${topic}" konusunda harika keşifler yaptık! Merak etmeye devam et; bir sonraki bölümde yeni bir macera bizi bekliyor!`;
      on_screen_concept_tr = "3 Altın Bilgi & Kapanış";
    }

    return {
      ...slot,
      dialogue_tr,
      on_screen_concept_tr,
    };
  });
}

export function runVisualDirectorAgent(params: {
  theme: StudioTheme;
  scenes: ScriptedScene[];
}): DirectedScene[] {
  const envByTheme: Record<StudioTheme, string> = {
    "Doğa & Hayvanlar":
      "sunlit wildflower meadow and lush forest clearing with soft golden sunbeams",
    "Bilim & Uzay":
      "bright discovery observatory with glowing planet models and starlight",
    "Tarih & İcatlar":
      "warm workshop and ancient curiosity hall with brass instruments and blueprints",
  };

  const sfxByTheme: Record<StudioTheme, string> = {
    "Doğa & Hayvanlar": "Neşeli marimba fon + hafif rüzgar ve kuş sesleri",
    "Bilim & Uzay": "Merak uyandıran synth/piyano fon + yumuşak ışık tınıları",
    "Tarih & İcatlar":
      "Macera temalı ahşap üflemeli/piyano fon + mekanik tıkırtılar",
  };

  return params.scenes.map((sc) => {
    const activeChar =
      sc.speaker === "Çınar"
        ? STUDIO_CHARACTERS.cinar.visualAnchor
        : STUDIO_CHARACTERS.pitircik.visualAnchor;
    const otherChar =
      sc.speaker === "Çınar"
        ? STUDIO_CHARACTERS.pitircik.visualAnchor
        : STUDIO_CHARACTERS.cinar.visualAnchor;

    const camera_note =
      sc.act_name === "Hook"
        ? "Geniş açılış planı, yavaş yakınlaşma"
        : sc.act_name === "Discovery"
        ? "Orta plan + detay odaklı kamera kaydırması"
        : "Samimi karakter planı, yumuşak pan";

    return {
      ...sc,
      visual_prompt_3d: `${activeChar} speaking expressively alongside ${otherChar} in ${
        envByTheme[params.theme]
      }, act stage: ${sc.act_name}, ${PIXAR_3D_BASE}`,
      camera_note,
      sfx_note: sfxByTheme[params.theme],
    };
  });
}

export function runLocalizationAgent(params: {
  topic: string;
  scenes: DirectedScene[];
}): LocalizedScene[] {
  const topic = params.topic.trim() || "Bees and Flowers";

  return params.scenes.map((sc) => ({
    ...sc,
    translations: {
      en: {
        dialogue: `[6-9y ${sc.speaker}] Exploring "${topic}" (${sc.act_name}): ${sc.on_screen_concept_tr}.`,
        concept: `${sc.act_name} • ${topic}`,
      },
      de: {
        dialogue: `[6-9J ${sc.speaker}] Entdeckung "${topic}" (${sc.act_name}): ${sc.on_screen_concept_tr}.`,
        concept: `${sc.act_name} • ${topic}`,
      },
      ar: {
        dialogue: `[6-9 سنوات ${sc.speaker}] استكشاف "${topic}" (${sc.act_name}): ${sc.on_screen_concept_tr}.`,
        concept: `${sc.act_name} • ${topic}`,
      },
    },
  }));
}

export function runEpisodeOrchestratorAgent(params: {
  theme: StudioTheme;
  topic: string;
  targetLanguages?: StudioLang[];
  targetDurationSec?: number;
}) {
  const plan = runCurriculumAgent({
    theme: params.theme,
    topic: params.topic,
    targetDurationSec: params.targetDurationSec || 480,
  });

  const scripted = runScriptAgent({
    theme: params.theme,
    topic: params.topic,
    slots: plan.slots,
  });

  const directed = runVisualDirectorAgent({
    theme: params.theme,
    scenes: scripted,
  });

  const localized = runLocalizationAgent({
    topic: params.topic,
    scenes: directed,
  });

  const totalDurationSec = localized.reduce(
    (sum, s) => sum + s.duration_sec,
    0
  );

  return {
    titleTr: plan.titleTr,
    synopsisTr: plan.synopsisTr,
    totalScenes: localized.length,
    totalDurationSec,
    agentPipeline: [
      "CurriculumAgent",
      "ScriptAgent",
      "VisualDirectorAgent",
      "LocalizationAgent",
      "VoiceAudioAgent",
      "SceneRenderAgent",
      "YoutubeCoppaPublishAgent",
    ],
    youtubeCompliance: {
      madeForKids: true,
      privacyStatusDefault: "private",
      targetAgeGroup: "6-9",
      languages: params.targetLanguages || ["tr", "en", "de", "ar"],
    },
    scenes: localized,
  };
}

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

export async function runSceneRenderAgent(params: {
  episodeCode: string;
  scenes: Array<{
    scene_number: number;
    act_name: ActName;
    duration_sec: number;
    visual_prompt_3d: string;
    camera_note: string;
  }>;
}): Promise<RenderedSceneVisual[]> {
  const openAiKey = process.env.OPENAI_API_KEY;
  const results: RenderedSceneVisual[] = [];

  for (const sc of params.scenes) {
    let previewImageUrl: string | null = null;
    let renderStatus: "RENDER_READY" | "ASSET_GENERATED" = "RENDER_READY";

    if (openAiKey) {
      try {
        const imgRes = await fetch(
          "https://api.openai.com/v1/images/generations",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${openAiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "gpt-image-1",
              prompt: sc.visual_prompt_3d.slice(0, 900),
              size: "1024x1024",
            }),
          }
        );

        if (imgRes.ok) {
          const imgData = await imgRes.json();
          const first = imgData?.data?.[0];
          if (first?.url) {
            previewImageUrl = String(first.url);
            renderStatus = "ASSET_GENERATED";
          } else if (first?.b64_json) {
            previewImageUrl = `data:image/png;base64,${first.b64_json}`;
            renderStatus = "ASSET_GENERATED";
          }
        }
      } catch {
        // Harici görsel servisine ulaşılamazsa güvenli render paketine düş
      }
    }

    const videoUrl = `studio-render://${params.episodeCode || "EP-3D"}/scene-${
      sc.scene_number
    }.mp4`;

    results.push({
      scene_number: sc.scene_number,
      act_name: sc.act_name,
      duration_sec: sc.duration_sec,
      visual_prompt_3d: sc.visual_prompt_3d,
      camera_note: sc.camera_note,
      render_mode: "HYBRID_3D_ANIMATION",
      video_url: videoUrl,
      preview_image_url: previewImageUrl,
      render_status: renderStatus,
    });
  }

  return results;
}

// 8. AGENT: Birleştirme & YouTube COPPA ("Çocuklara Özel") Taslak Yayın Agentı
export async function runYoutubeCoppaPublishAgent(params: {
  episodeCode: string;
  theme: StudioTheme;
  topic: string;
  titleTr: string;
  scenes: Array<{
    scene_number: number;
    act_name: ActName;
    duration_sec: number;
  }>;
}): Promise<YoutubePublishResult> {
  const cleanTopic =
    params.topic.trim() || "Arılar ve Çiçeklerin Gizli Dostluğu";
  const draftId = `YT-COPPA-DRAFT-${params.episodeCode || "EP3D"}-${Date.now()
    .toString()
    .slice(-5)}`;

  // Bölüm zaman damgalarını hesapla
  let elapsed = 0;
  const seenActs = new Set<ActName>();
  const chapters: Array<{ timestamp: string; label: string }> = [];

  for (const sc of params.scenes) {
    if (!seenActs.has(sc.act_name)) {
      seenActs.add(sc.act_name);
      const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
      const secs = String(elapsed % 60).padStart(2, "0");
      chapters.push({
        timestamp: `${mins}:${secs}`,
        label: sc.act_name,
      });
    }
    elapsed += Number(sc.duration_sec || 10);
  }

  const chapterLines = chapters
    .map((c) => `${c.timestamp} - ${c.label}`)
    .join("\n");

  const descriptionTr = [
    `${params.titleTr}`,
    `Çınar ve Pıtırcık ile 6–9 yaş çocuklara özel 3D eğitici animasyon macera!`,
    `Konu: ${cleanTopic} (${params.theme})`,
    `Bölüm Zaman Damgaları:\n${chapterLines}`,
    `Bu video COPPA kurallarına uygun olarak "Çocuklara Özel" (Made for Kids) olarak hazırlanmıştır.`,
  ].join("\n\n");

  const localizedMetadata: Record<
    StudioLang,
    { title: string; tags: string[] }
  > = {
    tr: {
      title: `${cleanTopic} | Çınar ve Pıtırcık (${params.theme} - 6-9 Yaş)`,
      tags: ["çocuk animasyonu", "eğitici çizgi film", "6-9 yaş", params.theme],
    },
    en: {
      title: `${cleanTopic} | Cinar & Pitircik (${params.theme} - Kids 6-9)`,
      tags: ["kids animation", "educational cartoon", "ages 6-9", params.theme],
    },
    de: {
      title: `${cleanTopic} | Cinar & Pitircik (${params.theme} - 6-9 Jahre)`,
      tags: [
        "Kinderanimation",
        "Lernvideo Kinder",
        "6-9 Jahre",
        params.theme,
      ],
    },
    ar: {
      title: `${cleanTopic} | تشينار وبيتيرجيك (${params.theme} - 6-9 سنوات)`,
      tags: ["رسوم متحركة للأطفال", "تعليمي للأطفال", "6-9 سنوات", params.theme],
    },
  };

  // İsteğe bağlı: YOUTUBE_ACCESS_TOKEN varsa YouTube Data API v3 videos.insert taslak çağrısı yapılır
  const ytToken = process.env.YOUTUBE_ACCESS_TOKEN;
  let publishMode: "YOUTUBE_API_DRAFT" | "STUDIO_DRAFT_PACKAGE" =
    "STUDIO_DRAFT_PACKAGE";

  if (ytToken) {
    try {
      const ytRes = await fetch(
        "https://www.googleapis.com/youtube/v3/videos?part=snippet,status",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${ytToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            snippet: {
              title: localizedMetadata.tr.title.slice(0, 100),
              description: descriptionTr.slice(0, 4800),
              tags: localizedMetadata.tr.tags,
              categoryId: "27", // Education
            },
            status: {
              privacyStatus: "private",
              selfDeclaredMadeForKids: true,
            },
          }),
        }
      );

      if (ytRes.ok) {
        const ytData = await ytRes.json();
        if (ytData?.id) {
          publishMode = "YOUTUBE_API_DRAFT";
        }
      }
    } catch {
      // Token geçersiz veya ağ kapalıysa güvenli taslak paketine düş
    }
  }

  return {
    episodeCode: params.episodeCode,
    draftId,
    publishMode,
    selfDeclaredMadeForKids: true,
    privacyStatus: "private",
    targetAgeGroup: "6-9",
    titleTr: params.titleTr,
    descriptionTr,
    chapters,
    localizedMetadata,
  };
}
