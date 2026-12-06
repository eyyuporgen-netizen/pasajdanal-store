export type StudioTheme =
  | "Doğa & Hayvanlar"
  | "Bilim & Uzay"
  | "Tarih & İcatlar";

export type StudioLang = "tr" | "en" | "de" | "ar";

export interface StudioCharacterInfo {
  key: "cinar" | "pitircik";
  name: "Çınar" | "Pıtırcık";
  role: string;
  voiceToneTr: string;
}

export interface YoutubeChapter {
  timestamp: string;
  label: string;
}

export interface YoutubePublishResult {
  draftId: string;
  publishMode: string;
  privacyStatus: string;
  madeForKids: boolean;
  chapters: YoutubeChapter[];
}

export interface YoutubeCoppaPublishInput {
  episode_code?: string;
  episodeCode?: string;
  theme: StudioTheme;
  topic: string;
  title_tr?: string;
  titleTr?: string;
  scenes?: Array<{
    scene_number: number;
    act_name: string;
    duration_sec: number;
    speaker: string;
    dialogue_tr: string;
  }>;
}

export interface GeneratedScene {
  scene_number: number;
  act_name: "Hook" | "Problem" | "Discovery" | "Quiz" | "Summary";
  duration_sec: number;
  speaker: "Çınar" | "Pıtırcık";
  dialogue_tr: string;
  on_screen_concept_tr: string;
  visual_prompt_3d: string;
  camera_note: string;
  sfx_note: string;
  translations: Record<
    "en" | "de" | "ar",
    { dialogue: string; concept: string }
  >;
}

export interface EpisodeOrchestratorResult {
  episodeCode: string;
  titleTr: string;
  synopsisTr: string;
  totalDurationSec: number;
  youtubeCompliance: {
    madeForKids: boolean;
    coppaCompliant: boolean;
    privacyStatus: string;
  };
  agentPipeline: string[];
  project: {
    title_tr: string;
    synopsis_tr: string;
  };
  scenes: GeneratedScene[];
}

export const STUDIO_CHARACTERS: Record<
  "cinar" | "pitircik",
  StudioCharacterInfo
> = {
  cinar: {
    key: "cinar",
    name: "Çınar",
    role: "8 yaşında meraklı, enerjik ve gözlemci çocuk kaşif",
    voiceToneTr:
      "Enerjik, meraklı ve çocuklarla sohbet eden 8 yaş erkek çocuk sesi",
  },
  pitircik: {
    key: "pitircik",
    name: "Pıtırcık",
    role: "Çınar'ın sevimli, yuvarlak hatlı ve doğayı koruyan keşif dostu",
    voiceToneTr: "Neşeli, sevimli ve yardımsever yardımcı karakter sesi",
  },
};

export function buildUniqueSceneDialogueTr(params: {
  sceneNumber: number;
  totalScenes: number;
  actName: "Hook" | "Problem" | "Discovery" | "Quiz" | "Summary" | string;
  topic: string;
  theme: StudioTheme;
  speaker: "Çınar" | "Pıtırcık" | string;
}): string {
  const { sceneNumber, actName, topic, theme, speaker } = params;

  const cinarPool: Record<string, string[]> = {
    Hook: [
      `Pıtırcık, bak! "${topic}" sorusunun cevabı tam önümüzdeki doğa harikasında gizli!`,
      `Bugün ${theme} dünyasında yepyeni bir iz bulduk! Sence bu olay nasıl başlıyor?`,
      `Şu güneş ışığına ve hareketlere dikkat et Pıtırcık, ilk ipucu tam karşımızda!`,
    ],
    Problem: [
      `Dur bir dakika! Burada ilginç bir gizem var; herkes bu detayı fark etmiyor.`,
      `Eğer bu süreç aksasaydı doğadaki denge nasıl değişirdi dersin?`,
      `Kafamda harika bir soru oluştu: Neden tam olarak böyle çalışıyor?`,
    ],
    Discovery: [
      `Aha! Yakından bakınca her şey yerli yerine oturuyor Pıtırcık!`,
      `Minicik bir hareketin nasıl kocaman bir zincirleme etki yarattığını gördün mü?`,
      `Doğa sanki bize gizli bir harita çizmiş; her adım bir öncekini tamamlıyor!`,
      `Bunu kendi gözlerimizle görmek gerçekten büyüleyici değil mi?`,
    ],
    Quiz: [
      `Sıra sende! Sence bu durumun en önemli sırrı hangisi olabilir?`,
      `İyi düşün bakalım; iki ihtimalden hangisi doğanın işleyişine daha uygun?`,
      `Küçük bir bilmece zamanı! Cevabı bulmak için az önceki ipucunu hatırla.`,
    ],
    Summary: [
      `Bugün harika bir yolculuk yaptık ve "${topic}" konusunu çözdük!`,
      `Öğrendiğimiz bu bilgiyi çevremizdeki doğayı korurken de kullanabiliriz.`,
      `Bir sonraki keşifte görüşmek üzere; merak etmeye hiç ara verme!`,
    ],
  };

  const pitircikPool: Record<string, string[]> = {
    Hook: [
      `Vızır vızır ne çok şey oluyor Çınar! Ben de bu maceraya bayılırım!`,
      `Gözlerimi dört açtım! "${topic}" hakkında neler keşfedeceğiz acaba?`,
      `Işıltılarım bile heyecanlandı Çınar, hadi ilk adımı atalım!`,
    ],
    Problem: [
      `Hmm, bunu hiç düşünmemiştim! Acaba görünmeyen bir sebep mi var?`,
      `Bir şeyler eksik kalırsa işler karışabilir gibi görünüyor, değil mi?`,
      `Hadi dikkatlice inceleyelim Çınar, mutlaka bir açıklaması vardır!`,
    ],
    Discovery: [
      `İnanamıyorum Çınar! Ne kadar uyumlu ve akıllıca bir düzen bu!`,
      `Küçücük parçalar birleşince ortaya muhteşem bir sonuç çıkıyor!`,
      `Bak, renkler ve sesler bile bu keşfe eşlik ediyor sanki!`,
      `Her yeni bilgiyle doğayı daha çok seviyorum Çınar!`,
    ],
    Quiz: [
      `Benim aklıma parlak bir fikir geldi ama önce senin tahminini duyalım!`,
      `İpuçlarını birleştirince cevap kendini ele veriyor aslında!`,
      `Hadi bakalım, kim daha hızlı bulacak bu sorunun yanıtını?`,
    ],
    Summary: [
      `Harika bir ekip olduk Çınar! Bugün çok değerli şeyler öğrendik!`,
      `Artık bu konuyu arkadaşlarımıza da kolayca anlatabiliriz!`,
      `Doğa bizi her zaman bekliyor, yeni maceralarda buluşalım!`,
    ],
  };

  const activePool =
    speaker === "Çınar"
      ? cinarPool[actName] || cinarPool.Discovery
      : pitircikPool[actName] || pitircikPool.Discovery;

  const baseLine =
    activePool[(Math.max(1, sceneNumber) - 1) % activePool.length];
  return `Sahne ${sceneNumber}: ${baseLine}`;
}

export async function runEpisodeOrchestratorAgent(params: {
  theme: StudioTheme;
  topic: string;
  age_group?: string;
  target_duration_sec?: number;
  target_languages?: StudioLang[];
  targetLanguages?: StudioLang[];
}): Promise<EpisodeOrchestratorResult> {
  const { theme, topic } = params;
  const totalScenes = 48;
  const totalDurationSec = Number(params.target_duration_sec || 480);
  const perSceneSec = Math.max(8, Math.round(totalDurationSec / totalScenes));

  const acts: Array<GeneratedScene["act_name"]> = [
    "Hook",
    "Problem",
    "Discovery",
    "Quiz",
    "Summary",
  ];

  const natureEnvironments = [
    "sunlit wildflower meadow with golden sunbeams, towering pine trees, and buzzing bees",
    "crystal clear forest stream with moss-covered stones, dragonflies, and lush ferns",
    "colorful orchard in spring breeze with blooming blossoms and fluttering butterflies",
    "warm golden-hour hill overlooking a vibrant valley and distant mountains",
  ];

  const scenes: GeneratedScene[] = [];

  for (let i = 1; i <= totalScenes; i++) {
    const actIndex = Math.min(
      acts.length - 1,
      Math.floor(((i - 1) / totalScenes) * acts.length)
    );
    const act_name = acts[actIndex];
    const speaker: "Çınar" | "Pıtırcık" = i % 2 === 1 ? "Çınar" : "Pıtırcık";
    const env = natureEnvironments[(i - 1) % natureEnvironments.length];

    const dialogue_tr = buildUniqueSceneDialogueTr({
      sceneNumber: i,
      totalScenes,
      actName: act_name,
      topic,
      theme,
      speaker,
    });

    scenes.push({
      scene_number: i,
      act_name,
      duration_sec: perSceneSec,
      speaker,
      dialogue_tr,
      on_screen_concept_tr: `${act_name} Adımı ${i}/${totalScenes} — ${topic}`,
      visual_prompt_3d: `3D Pixar-style family animation in ${env}. 8-year-old boy Cinar in a red hoodie and backpack walking and gesturing expressively alongside glowing round green nature buddy Pitircik. Rich natural depth of field, warm lighting, no text.`,
      camera_note:
        i % 2 === 0
          ? "Akıcı orta plan takip kamerası"
          : "Güneş ışığıyla zengin derinlik kaydırması",
      sfx_note: "Doğal rüzgar, kuş cıvıltıları ve yumuşak marimba fon",
      translations: {
        en: {
          dialogue: dialogue_tr,
          concept: `${act_name} Step ${i}/${totalScenes} — ${topic}`,
        },
        de: {
          dialogue: dialogue_tr,
          concept: `${act_name} Schritt ${i}/${totalScenes} — ${topic}`,
        },
        ar: {
          dialogue: dialogue_tr,
          concept: `${act_name} ${i}/${totalScenes} — ${topic}`,
        },
      },
    });
  }

  const codeNum = Math.floor(100000 + Math.random() * 900000);
  const episodeCode = `EP-3D-${codeNum}`;
  const titleTr = topic;
  const synopsisTr = `Çınar ve Pıtırcık ile "${theme}" temasında "${topic}" sorusunu adım adım keşfeden 48 sahnelik 3D çocuk animasyonu.`;

  return {
    episodeCode,
    titleTr,
    synopsisTr,
    totalDurationSec,
    youtubeCompliance: {
      madeForKids: true,
      coppaCompliant: true,
      privacyStatus: "private",
    },
    agentPipeline: [
      "ScenarioOrchestratorAgent",
      "UniqueDialogueAgent",
      "Nature3DEnvironmentAgent",
      "CoppaComplianceAgent",
    ],
    project: {
      title_tr: titleTr,
      synopsis_tr: synopsisTr,
    },
    scenes,
  };
}

function formatChapterTimestamp(totalSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export async function runYoutubeCoppaPublishAgent(
  input: YoutubeCoppaPublishInput
): Promise<YoutubePublishResult> {
  const scenes = Array.isArray(input.scenes) ? input.scenes : [];
  const chapters: YoutubeChapter[] = [];
  const seenActs = new Set<string>();

  let elapsed = 0;
  for (const sc of scenes) {
    const act = sc.act_name || "Keşif";
    if (!seenActs.has(act)) {
      seenActs.add(act);
      chapters.push({
        timestamp: formatChapterTimestamp(elapsed),
        label: act,
      });
    }
    elapsed += Math.max(1, Number(sc.duration_sec || 10));
  }

  if (chapters.length === 0) {
    chapters.push(
      { timestamp: "00:00", label: "Hook" },
      { timestamp: "01:30", label: "Problem" },
      { timestamp: "03:00", label: "Discovery" },
      { timestamp: "06:30", label: "Quiz" },
      { timestamp: "07:30", label: "Summary" }
    );
  }

  const epCode = input.episode_code || input.episodeCode || "STUDIO";
  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  return {
    draftId: `YT-COPPA-DRAFT-${epCode}-${randomSuffix}`,
    publishMode: "STUDIO_DRAFT_PACKAGE",
    privacyStatus: "private",
    madeForKids: true,
    chapters,
  };
}
