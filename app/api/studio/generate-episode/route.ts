import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "placeholder-key"
);

interface GeneratedScene {
  scene_number: number;
  act_name: "Hook" | "Problem" | "Discovery" | "Quiz" | "Summary";
  duration_sec: number;
  speaker: "Çınar" | "Pıtırcık";
  dialogue_tr: string;
  on_screen_concept_tr: string;
  visual_prompt_3d: string;
  camera_note: string;
  sfx_note: string;
  translations: {
    en: { dialogue: string; concept: string };
    de: { dialogue: string; concept: string };
    ar: { dialogue: string; concept: string };
  };
}

const PIXAR_STYLE_ANCHOR =
  "3D Pixar-style family animation, soft global illumination, expressive big eyes, rounded friendly proportions, tactile material detail, sunny meadow and nature lighting, clean frame with zero embedded text";

const CINAR_ANCHOR =
  "8-year-old boy Cinar with curly chestnut hair, blue explorer vest, backpack";

const PITIRCIK_ANCHOR =
  "cute round mini nature-bot buddy Pitircik with glowing eyes and leaf badge";

function buildNatureEpisodeBlueprint(topic: string): {
  titleTr: string;
  synopsisTr: string;
  scenes: GeneratedScene[];
} {
  const cleanTopic = topic.trim() || "Arılar ve Çiçeklerin Gizli Dostluğu";
  const titleTr = `${cleanTopic} — Doğa & Hayvanlar (6–9 Yaş)`;
  const synopsisTr = `Çınar ve sevimli dostu Pıtırcık, ${cleanTopic} konusunu merakla araştırır; doğadaki canlıların birbirine nasıl yardım ettiğini keşfeder, mini testle öğrendiklerini pekiştirir ve 3 altın bilgiyle bölümü tamamlar.`;

  // Toplam 480 saniye (8 dakika) olacak şekilde 48 sahne (her biri 10 saniye)
  const actPlan: Array<{
    act: GeneratedScene["act_name"];
    count: number;
    duration: number;
  }> = [
    { act: "Hook", count: 5, duration: 10 }, // 00:00 - 00:50 (50 sn)
    { act: "Problem", count: 10, duration: 10 }, // 00:50 - 02:30 (100 sn)
    { act: "Discovery", count: 18, duration: 10 }, // 02:30 - 05:30 (180 sn)
    { act: "Quiz", count: 9, duration: 10 }, // 05:30 - 07:00 (90 sn)
    { act: "Summary", count: 6, duration: 10 }, // 07:00 - 08:00 (60 sn)
  ];

  const scenes: GeneratedScene[] = [];
  let sceneNum = 1;

  for (const block of actPlan) {
    for (let i = 1; i <= block.count; i++) {
      const speaker: "Çınar" | "Pıtırcık" =
        sceneNum % 2 === 1 ? "Çınar" : "Pıtırcık";

      let dialogueTr = "";
      let conceptTr = "";
      let sceneAction = "";
      let cameraNote = "Yumuşak orta plan ve hafif kamera kaydırması";
      let sfxNote = "Neşeli marimba fon + hafif rüzgar ve kuş sesleri";
      let dialogueEn = "";
      let conceptEn = "";
      let dialogueDe = "";
      let conceptDe = "";
      let dialogueAr = "";
      let conceptAr = "";

      if (block.act === "Hook") {
        dialogueTr =
          i === 1
            ? `Pıtırcık, bak! Koskoca meyve bahçesinde tek bir minik arı uçuyor ama sanki bütün bahçenin sırrı onda! Bugün "${cleanTopic}" konusunu keşfediyoruz!`
            : `Neden arılar rengarenk çiçeklerin başından hiç ayrılmıyor ve bir çiçekten diğerine vızıldayarak koşuyorlar? Gel hemen bakalım!`;
        conceptTr = "Doğa Keşfi: Minik Kahramanlar";
        sceneAction = `${CINAR_ANCHOR} and ${PITIRCIK_ANCHOR} standing on a sunlit hill overlooking a colorful meadow with a friendly bumblebee hovering near wildflowers, wide establishing shot`;
        cameraNote = "Geniş açılış planı, çiçeklere doğru yavaş yakınlaşma";
        sfxNote = "Açılış müzik motifi + neşeli vızıltı";
        dialogueEn = `Look Pitircik! A tiny bee is buzzing through the meadow, exploring "${cleanTopic}". Let's discover why bees and flowers are best friends!`;
        conceptEn = "Nature Discovery: Tiny Heroes";
        dialogueDe = `Schau mal Pıtırcık! Eine kleine Biene summt über die Wiese und erforscht "${cleanTopic}". Lass uns entdecken, warum Bienen und Blumen Freunde sind!`;
        conceptDe = "Natur-Entdeckung: Kleine Helden";
        dialogueAr = `انظر يا بيتيرجيك! نحلة صغيرة تطير فوق المرج وتستكشف "${cleanTopic}". هيا نعرف لماذا تحب النحل الأزهار كثيراً!`;
        conceptAr = "اكتشاف الطبيعة: الأبطال الصغار";
      } else if (block.act === "Problem") {
        dialogueTr = `Eğer çiçeklere hiç arı uğramasaydı ne olurdu? Bakalım meyveler, tohumlar ve ormandaki canlılar bundan nasıl etkilenirdi!`;
        conceptTr = "Doğa Dengesi Sorusu";
        sceneAction = `${CINAR_ANCHOR} looking through a magnifying lens with ${PITIRCIK_ANCHOR} projecting a gentle nature-cycle hologram in a sunny forest clearing`;
        cameraNote = "İki karakterli omuz üstü bakış planı";
        sfxNote = "Merak uyandıran xylophone notaları + yaprak hışırtısı";
        dialogueEn = `What would happen if bees never visited flowers? Let's see how plants, fruits, and animals depend on this tiny helper!`;
        conceptEn = "The Nature Balance Question";
        dialogueDe = `Was würde passieren, wenn Bienen keine Blumen besuchten? Schauen wir, wie Pflanzen und Tiere davon abhängen!`;
        conceptDe = "Die Frage nach dem Gleichgewicht";
        dialogueAr = `ماذا يحدث لو لم تزُر النحل الأزهار؟ لنكتشف كيف تعتمد النباتات والثمار والحيوانات على هذا المساعد الصغير!`;
        conceptAr = "سؤال التوازن في الطبيعة";
      } else if (block.act === "Discovery") {
        const stepIndex = ((i - 1) % 3) + 1;
        dialogueTr =
          stepIndex === 1
            ? `İşte ilk ipucu: Çiçekler parlak renkleri ve tatlı kokularıyla arılara "Burada nektar var!" mesajı gönderir.`
            : stepIndex === 2
            ? `Arı nektar içerken tüylerine minik polen taneleri yapışır; başka çiçeğe konduğunda bu polenleri oraya taşır. Buna tozlaşma diyoruz!`
            : `Tozlaşma sayesinde çiçekler meyveye ve yeni tohumlara dönüşür; kuşlar, sincaplar ve biz de doğanın bereketinden yararlanırız!`;
        conceptTr =
          stepIndex === 1
            ? "Renk ve Koku Daveti"
            : stepIndex === 2
            ? "Tozlaşma (Polinasyon)"
            : "Yaşam Zinciri ve Meyveler";
        sceneAction =
          stepIndex === 1
            ? `Close-up of bright blossoms with glowing pollen grains and ${PITIRCIK_ANCHOR} pointing gently with a soft light beam`
            : stepIndex === 2
            ? `Friendly 3D bee carrying golden pollen grains from one flower to another while ${CINAR_ANCHOR} watches with amazement`
            : `Lush orchard full of ripe apples, berries, and happy woodland animals with ${CINAR_ANCHOR} and ${PITIRCIK_ANCHOR} smiling`;
        cameraNote = "Makro yakın çekimden geniş doğa planına geçiş";
        sfxNote = "Parıltı sesi + yumuşak yaylı eşliği";
        dialogueEn =
          stepIndex === 1
            ? `Clue one: Flowers use bright colors and sweet scents to invite bees for nectar!`
            : stepIndex === 2
            ? `Pollen sticks to the bee's fuzzy coat and moves to the next flower—that's pollination!`
            : `Pollination helps plants grow fruits and seeds, supporting birds, squirrels, and the whole ecosystem!`;
        conceptEn =
          stepIndex === 1
            ? "Color & Scent Invitation"
            : stepIndex === 2
            ? "Pollination in Action"
            : "Fruits & Ecosystem";
        dialogueDe =
          stepIndex === 1
            ? `Erster Hinweis: Blumen locken Bienen mit Farben und Duft zu süßem Nektar!`
            : stepIndex === 2
            ? `Blütenstaub bleibt am Fell der Biene haften und wandert zur nächsten Blüte – das ist Bestäubung!`
            : `Durch Bestäubung entstehen Früchte und Samen für Tiere und die gesamte Natur!`;
        conceptDe =
          stepIndex === 1
            ? "Farben & Duft"
            : stepIndex === 2
            ? "Bestäubung"
            : "Früchte & Naturkreislauf";
        dialogueAr =
          stepIndex === 1
            ? `المعلومة الأولى: تجذب الأزهار النحل بألوانها الزاهية ورحيقها اللذيذ!`
            : stepIndex === 2
            ? `يلتصق حبوب اللقاح بجسم النحلة وتنقلها إلى زهرة أخرى؛ وهذا هو التلقيح!`
            : `بفضل التلقيح تتكون الثمار والبذور وتستفيد الحيوانات والطبيعة كلها!`;
        conceptAr =
          stepIndex === 1
            ? "الألوان والرائحة"
            : stepIndex === 2
            ? "عملية التلقيح"
            : "الثمار والتوازن البيئي";
      } else if (block.act === "Quiz") {
        const qIdx = ((i - 1) % 3) + 1;
        dialogueTr =
          qIdx === 1
            ? `Sıra sende! Arılar çiçekler arasında polen taşıyarak hangi önemli görevi yapar? Üçe kadar sayalım: 1, 2, 3... Tozlaşma! Harikasın!`
            : qIdx === 2
            ? `İkinci soru: Çiçekler arıları çekmek için ne kullanır? Renklerini ve kokularını! Bildiysen Pıtırcık senin için zıplıyor!`
            : `Üçüncü soru: Arılar doğadaki hangi canlılara dolaylı olarak yiyecek sağlar? Bitkilere, kuşlara ve diğer hayvanlara! Süper gidiyorsun!`;
        conceptTr = `Mini Keşif Sorusu ${qIdx}/3`;
        sceneAction = `${CINAR_ANCHOR} and ${PITIRCIK_ANCHOR} in a playful interactive meadow frame with friendly question-mark bubbles and cheerful celebration`;
        cameraNote = "Orta plan, neşeli tepki hareketi";
        sfxNote = "Oyunsu soru zil sesi + alkış/parıltı efekti";
        dialogueEn = `Quiz time ${qIdx}/3! Bees help plants make seeds and fruits through pollination. Great job exploring with us!`;
        conceptEn = `Mini Quiz ${qIdx}/3`;
        dialogueDe = `Mini-Rätsel ${qIdx}/3! Bienen helfen Pflanzen durch Bestäubung, Früchte und Samen zu bilden. Toll gemacht!`;
        conceptDe = `Mini-Rätsel ${qIdx}/3`;
        dialogueAr = `سؤال سريع ${qIdx}/3! تساعد النحل النباتات على إنتاج الثمار والبذور عبر التلقيح. أحسنت!`;
        conceptAr = `سؤال سريع ${qIdx}/3`;
      } else {
        dialogueTr =
          i <= 3
            ? `Bugün 3 altın bilgi öğrendik: 1) Çiçekler arıları renk ve kokuyla çağırır. 2) Arılar polen taşıyarak tozlaşmayı sağlar. 3) Tozlaşma doğadaki yaşamı destekler!`
            : `Doğadaki her canlının küçücük bir dokunuşu büyük bir mucize yaratır. Bir sonraki keşifte görüşmek üzere!`;
        conceptTr = "3 Altın Bilgi & Kapanış";
        sceneAction = `${CINAR_ANCHOR} waving happily beside ${PITIRCIK_ANCHOR} at golden hour over the peaceful meadow with warm sunset glow`;
        cameraNote = "Yavaş geri çekilen kapanış planı";
        sfxNote = "Sıcak, huzurlu kapanış melodisi";
        dialogueEn = `Three golden takeaways today: flowers invite bees, pollination helps nature grow, and every small creature matters. See you next time!`;
        conceptEn = "3 Golden Takeaways";
        dialogueDe = `Drei wichtige Erkenntnisse: Blumen locken Bienen, Bestäubung lässt Natur wachsen, und jedes Lebewesen zählt. Bis zum nächsten Mal!`;
        conceptDe = "3 Goldene Regeln";
        dialogueAr = `ثلاث قواعد ذهبية اليوم: الأزهار تجذب النحل، والتلقيح يحيي الطبيعة، وكل كائن له دور مهم. إلى اللقاء في مغامرة قادمة!`;
        conceptAr = `ثلاث قواعد ذهبية`;
      }

      scenes.push({
        scene_number: sceneNum,
        act_name: block.act,
        duration_sec: block.duration,
        speaker,
        dialogue_tr: dialogueTr,
        on_screen_concept_tr: conceptTr,
        visual_prompt_3d: `${sceneAction}, ${PIXAR_STYLE_ANCHOR}`,
        camera_note: cameraNote,
        sfx_note: sfxNote,
        translations: {
          en: { dialogue: dialogueEn, concept: conceptEn },
          de: { dialogue: dialogueDe, concept: conceptDe },
          ar: { dialogue: dialogueAr, concept: conceptAr },
        },
      });

      sceneNum += 1;
    }
  }

  return { titleTr, synopsisTr, scenes };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const theme = String(body?.theme || "Doğa & Hayvanlar").trim();
    const topic = String(
      body?.topic || "Arılar Neden Çiçeklerden Vazgeçmez?"
    ).trim();
    const ageGroup = String(body?.age_group || "6-9").trim();
    const targetLanguages: string[] = Array.isArray(body?.target_languages)
      ? body.target_languages
      : ["tr", "en", "de", "ar"];

    const episodeCode = `EP-NAT-${Date.now().toString().slice(-6)}`;
    const blueprint = buildNatureEpisodeBlueprint(topic);

    const projectRow = {
      episode_code: episodeCode,
      theme,
      age_group: ageGroup,
      primary_language: "tr",
      target_languages: targetLanguages,
      title_tr: blueprint.titleTr,
      synopsis_tr: blueprint.synopsisTr,
      target_duration_sec: blueprint.scenes.reduce(
        (acc, s) => acc + s.duration_sec,
        0
      ),
      visual_style: "3D Pixar-style family animation",
      coppa_made_for_kids: true,
      status: "DRAFT_READY",
    };

    const sceneRows = blueprint.scenes.map((sc) => ({
      episode_code: episodeCode,
      ...sc,
      approval_status: "PENDING",
    }));

    const [{ error: projError }, { error: sceneError }] = await Promise.all([
      supabaseAdmin.from("animation_projects").insert([projectRow]),
      supabaseAdmin.from("animation_scenes").insert(sceneRows),
    ]);

    return NextResponse.json({
      ok: true,
      episodeCode,
      project: projectRow,
      totalScenes: sceneRows.length,
      totalDurationSec: projectRow.target_duration_sec,
      scenes: sceneRows,
      dbSaved: !projError && !sceneError,
      dbWarning: projError?.message || sceneError?.message || null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Episode generation error" },
      { status: 500 }
    );
  }
}
