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
  episode_code: string;
  theme: StudioTheme;
  topic: string;
  title_tr?: string;
  scenes?: Array<{
    scene_number: number;
    act_name: string;
    duration_sec: number;
    speaker: string;
    dialogue_tr: string;
  }>;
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

  const baseLine = activePool[(Math.max(1, sceneNumber) - 1) % activePool.length];
  return `Sahne ${sceneNumber}: ${baseLine}`;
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

  const randomSuffix = Math.floor(10000 + Math.random() * 90000);
  return {
    draftId: `YT-COPPA-DRAFT-${input.episode_code}-${randomSuffix}`,
    publishMode: "STUDIO_DRAFT_PACKAGE",
    privacyStatus: "private",
    madeForKids: true,
    chapters,
  };
}
