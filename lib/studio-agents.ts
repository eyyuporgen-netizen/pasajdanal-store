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

export const STUDIO_CHARACTERS: Record<"cinar" | "pitircik", CharacterProfile> = {
  cinar: {
    key: "cinar",
    name: "Çınar",
    role: "8 yaşında meraklı, enerjik ve gözlemci çocuk kaşif",
    visualAnchor:
      "8-year-old boy Cinar with curly chestnut hair, big expressive warm eyes, blue explorer vest over striped t-shirt and canvas backpack",
    voiceToneTr: "Enerjik, meraklı ve çocuklarla sohbet eden 8 yaş erkek çocuk sesi",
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

// 1. AGENT: Müfredat & 480 Saniyelik (8 Dakika) Bölüm Planlayıcı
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
  const cleanTopic = params.topic.trim() || "Arılar ve Çiçeklerin Gizli Dostluğu";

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
      const isLast =
        item.act === "Summary" && i === item.scenes - 1;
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

// 2. AGENT: Senaryo ve Karakter Diyalog Agentı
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

// 3. AGENT: 3D Pixar Görsel ve Sahne Yönetmeni Agentı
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
    "Tarih & İcatlar": "Macera temalı ahşap üflemeli/piyano fon + mekanik tıkırtılar",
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

// 4. AGENT: Çok Dilli Yerelleştirme Agentı (EN / DE / AR)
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

// 5. AGENT: Stüdyo Orkestratör Agentı (Tüm Hattı Tek Seferde Çalıştırır)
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

  const totalDurationSec = localized.reduce((sum, s) => sum + s.duration_sec, 0);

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
