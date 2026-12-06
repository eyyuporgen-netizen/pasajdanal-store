"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  Film,
  Sparkles,
  Globe,
  ShieldCheck,
  Play,
  Volume2,
  Video,
  CheckCircle2,
  Layers,
  RefreshCw,
  UploadCloud,
  Download,
  Clapperboard,
  FileText,
  Square,
  Copy,
  Check,
  Link2,
  ExternalLink,
  Camera,
} from "lucide-react";
import {
  StudioLang,
  StudioTheme,
  YoutubePublishResult,
  buildUniqueSceneDialogueTr,
} from "@/lib/studio-agents";

interface StudioSceneItem {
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

interface SceneAudioMeta {
  audio_url: string | null;
  estimated_speech_sec: number;
  tts_status: string;
}

interface SceneRenderMeta {
  video_url: string;
  preview_image_url: string | null;
  render_mode: string;
  render_status: string;
}

type VideoDurationMode = "FAST_PREVIEW" | "FULL_8M";

const THEMES: StudioTheme[] = [
  "Doğa & Hayvanlar",
  "Bilim & Uzay",
  "Tarih & İcatlar",
];

const ALL_LANGS: Array<{ code: StudioLang; label: string }> = [
  { code: "tr", label: "Türkçe (Master)" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "ar", label: "العربية" },
];

const CINEMATIC_LEAD_ANCHOR =
  "Photorealistic live-action cinema shot, solo middle-aged man with salt-and-pepper silver-gray hair and neatly trimmed beard wearing an off-white chunky knit sweater under a dark brown leather jacket, actively speaking, walking and gesturing naturally, strictly no children characters, no cartoon creatures, no text or subtitles";

const CINEMATIC_ENVIRONMENTS = [
  "modern dark analytics room with glowing data monitors and network graphs, moody blue and warm rim lighting",
  "spacious industrial warehouse aisle lined with stacked cardboard boxes and shelves, walking forward and inspecting packages",
  "warm intimate study desk at night with open books, notebook, laptop, and a warm brass desk lamp",
  "bright artisan craft studio with wooden table, natural yarn work, and warm daylight",
  "dusk window scene with raindrops on glass, soft city evening bokeh outside, and warm indoor depth",
  "high mountain ridge overlook at golden hour sunset with warm sunlight and expansive valley haze",
];

function buildCinematicFlowPrompt(
  sc: StudioSceneItem,
  sceneIndex: number,
  topic: string
): string {
  const env =
    CINEMATIC_ENVIRONMENTS[sceneIndex % CINEMATIC_ENVIRONMENTS.length];
  const actionByAct: Record<StudioSceneItem["act_name"], string> = {
    Hook: "speaking directly to camera with calm conviction and natural hand gestures",
    Problem: "examining details thoughtfully and turning toward the subject with focused expression",
    Discovery: "walking smoothly and gesturing naturally while explaining a key insight",
    Quiz: "pausing with an engaging, reflective expression as if inviting a thoughtful answer",
    Summary: "looking out toward the horizon with a composed, forward-looking expression",
  };

  return [
    `${CINEMATIC_LEAD_ANCHOR}, set in a ${env}.`,
    `Scene topic: ${topic || sc.on_screen_concept_tr}.`,
    `Action: ${actionByAct[sc.act_name]} (${sc.visual_prompt_3d}).`,
    `Camera: ${sc.camera_note || "smooth dolly medium shot"}, 35mm cinema lens, shallow depth of field, natural film grain, 16:9 widescreen, strictly no text, no title cards, no logos.`,
  ].join(" ");
}

function pickMp4FirstMimeType(): { mimeType: string; ext: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "", ext: "mp4" };
  }
  const mp4Candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
  ];
  for (const type of mp4Candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return { mimeType: type, ext: "mp4" };
    }
  }

  const webmCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const type of webmCandidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return { mimeType: type, ext: "webm" };
    }
  }
  return { mimeType: "", ext: "mp4" };
}

function speakCleanBrowserVoice(text: string, lang: StudioLang) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    const localeMap: Record<StudioLang, string> = {
      tr: "tr-TR",
      en: "en-US",
      de: "de-DE",
      ar: "ar-SA",
    };
    const voices = window.speechSynthesis.getVoices();
    const matching = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(lang)
    );
    if (matching.length > 0) {
      utter.voice = matching[0];
    }
    utter.lang = localeMap[lang] || "tr-TR";
    utter.pitch = 1.0;
    utter.rate = 0.98;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

function wrapSubtitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = "";

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawActiveMovingCharacterScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  sceneIndex: number,
  isSpeaking: boolean
) {
  const mode = sceneIndex % 6;
  const grad = ctx.createLinearGradient(0, 0, w, h);

  if (mode === 0) {
    grad.addColorStop(0, "#080d1a");
    grad.addColorStop(0.55, "#112240");
    grad.addColorStop(1, "#1d3b66");
  } else if (mode === 1) {
    grad.addColorStop(0, "#1c1917");
    grad.addColorStop(0.6, "#3b2f26");
    grad.addColorStop(1, "#5c4634");
  } else if (mode === 2) {
    grad.addColorStop(0, "#14100e");
    grad.addColorStop(0.6, "#2e2017");
    grad.addColorStop(1, "#694323");
  } else if (mode === 3) {
    grad.addColorStop(0, "#1e1b18");
    grad.addColorStop(0.6, "#3f352c");
    grad.addColorStop(1, "#705b47");
  } else if (mode === 4) {
    grad.addColorStop(0, "#0b1324");
    grad.addColorStop(0.6, "#1e293b");
    grad.addColorStop(1, "#334155");
  } else {
    grad.addColorStop(0, "#1e293b");
    grad.addColorStop(0.5, "#854d27");
    grad.addColorStop(1, "#d97706");
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dinamik ışık ve derinlik kaydırma
  const glowX = w * 0.68 + Math.sin(t * 1.4 + sceneIndex) * 55;
  const glowY = h * 0.32 + Math.cos(t * 1.1 + sceneIndex) * 28;
  const radial = ctx.createRadialGradient(glowX, glowY, 12, glowX, glowY, 360);
  radial.addColorStop(0, "rgba(251, 191, 36, 0.3)");
  radial.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(glowX, glowY, 360, 0, Math.PI * 2);
  ctx.fill();

  const panShift = Math.sin(t * 1.2 + sceneIndex) * 48;
  ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
  for (let i = 0; i < 6; i++) {
    const bx = i * 240 - 70 + panShift;
    const bh = 230 + ((i * 53 + sceneIndex * 29) % 150);
    ctx.fillRect(bx, h - bh, 175, bh);
  }

  // Karakter yürüme ve konuşma hareketi
  const walkX = w * 0.5 + Math.sin(t * 1.8) * 52;
  const walkBounceY = Math.abs(Math.sin(t * 5.2)) * 8;
  const headTilt = isSpeaking ? Math.sin(t * 8.5) * 0.08 : Math.sin(t * 2.2) * 0.03;
  const rightArmSwing = isSpeaking ? Math.sin(t * 7.0) * 24 : Math.sin(t * 2.5) * 8;
  const leftArmSwing = isSpeaking ? -Math.sin(t * 6.5) * 20 : -Math.sin(t * 2.5) * 6;

  ctx.save();
  ctx.translate(walkX, h * 0.61 - walkBounceY);

  // Sol kol (hareketli)
  ctx.strokeStyle = "#3f2719";
  ctx.lineWidth = 34;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-92, 10);
  ctx.lineTo(-125, 85 + leftArmSwing);
  ctx.stroke();

  // Kahverengi deri ceket gövdesi
  ctx.fillStyle = "#3f2719";
  ctx.beginPath();
  ctx.roundRect(-105, -38, 210, 275, 44);
  ctx.fill();

  // Krem triko kazak iç katmanı
  ctx.fillStyle = "#e7e5e4";
  ctx.beginPath();
  ctx.moveTo(-38, -38);
  ctx.lineTo(38, -38);
  ctx.lineTo(24, 165);
  ctx.lineTo(-24, 165);
  ctx.closePath();
  ctx.fill();

  // Sağ kol ve el jesti
  ctx.strokeStyle = "#3f2719";
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.moveTo(92, 10);
  ctx.lineTo(132, 62 - rightArmSwing);
  ctx.stroke();

  ctx.fillStyle = "#d6a382";
  ctx.beginPath();
  ctx.arc(136, 58 - rightArmSwing, 16, 0, Math.PI * 2);
  ctx.fill();

  // Baş, kır saç, sakal ve konuşma ağzı
  ctx.save();
  ctx.translate(0, -104);
  ctx.rotate(headTilt);

  ctx.fillStyle = "#d6a382";
  ctx.beginPath();
  ctx.ellipse(0, 0, 40, 50, 0, 0, Math.PI * 2);
  ctx.fill();

  // Kır saç
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.ellipse(0, -26, 42, 22, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Kır sakal
  ctx.fillStyle = "#94a3b8";
  ctx.beginPath();
  ctx.arc(0, 15, 34, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.fill();

  // Konuşma sırasında açılıp kapanan ağız
  const mouthOpen = isSpeaking ? 2 + Math.abs(Math.sin(t * 16)) * 7 : 1.5;
  ctx.fillStyle = "#3b1515";
  ctx.beginPath();
  ctx.ellipse(0, 21, 9, mouthOpen, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

function drawCinematicFrame(params: {
  ctx: CanvasRenderingContext2D;
  sc: StudioSceneItem;
  sceneIndex: number;
  totalScenes: number;
  elapsedSec: number;
  sceneElapsedSec: number;
  sceneDurationSec: number;
  speakerText: string;
  isSpeaking: boolean;
  sceneVideo?: HTMLVideoElement;
  sceneImage?: HTMLImageElement;
}) {
  const {
    ctx,
    sc,
    sceneIndex,
    totalScenes,
    elapsedSec,
    sceneElapsedSec,
    sceneDurationSec,
    speakerText,
    isSpeaking,
    sceneVideo,
    sceneImage,
  } = params;

  const w = 1280;
  const h = 720;
  const progress = Math.max(
    0,
    Math.min(1, sceneElapsedSec / Math.max(0.1, sceneDurationSec))
  );

  ctx.fillStyle = "#05070c";
  ctx.fillRect(0, 0, w, h);

  const hasVideo = Boolean(sceneVideo && sceneVideo.readyState >= 2);
  const hasImage = Boolean(
    sceneImage && sceneImage.complete && sceneImage.naturalWidth > 0
  );

  if (hasVideo && sceneVideo) {
    ctx.drawImage(sceneVideo, 0, 0, w, h);
  } else if (hasImage && sceneImage) {
    const zoom = 1.04 + Math.sin(progress * Math.PI * 2) * 0.05;
    const panX = Math.sin(progress * Math.PI * 2) * 26;
    const panY = Math.cos(progress * Math.PI * 2) * 14;
    const dw = w * zoom;
    const dh = h * zoom;
    ctx.drawImage(
      sceneImage,
      (w - dw) / 2 + panX,
      (h - dh) / 2 + panY,
      dw,
      dh
    );
  } else {
    drawActiveMovingCharacterScene(
      ctx,
      w,
      h,
      sceneElapsedSec,
      sceneIndex,
      isSpeaking
    );
  }

  ctx.fillStyle = "rgba(5, 7, 12, 0.58)";
  ctx.fillRect(0, 0, w, 36);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "600 14px sans-serif";
  ctx.fillText(
    `Sahne ${sc.scene_number}/${totalScenes} • ${sc.act_name} • ${Math.floor(
      elapsedSec
    )} sn`,
    24,
    23
  );

  const bottomFade = ctx.createLinearGradient(0, h - 150, 0, h);
  bottomFade.addColorStop(0, "rgba(5, 7, 12, 0)");
  bottomFade.addColorStop(1, "rgba(5, 7, 12, 0.92)");
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, h - 150, w, 150);

  const words = speakerText ? speakerText.split(/\s+/) : [];
  const visibleCount = Math.max(
    1,
    Math.min(words.length, Math.floor(progress * words.length * 1.4))
  );
  const activeSub = words.slice(0, visibleCount).join(" ");

  ctx.fillStyle = "#f8fafc";
  ctx.font = "500 21px sans-serif";
  ctx.textAlign = "center";
  const lines = wrapSubtitleLines(ctx, activeSub, w - 180, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, h - 62 + idx * 28);
  });
  ctx.textAlign = "left";
}

function playRealSpeechIfAvailable(
  audioDataUrl: string | null | undefined,
  dialogue: string,
  lang: StudioLang,
  audioCtx: AudioContext | null,
  audioDest: MediaStreamAudioDestinationNode | null
): HTMLAudioElement | null {
  if (audioDataUrl && audioDataUrl.startsWith("data:audio/")) {
    try {
      const audioEl = new Audio(audioDataUrl);
      audioEl.volume = 1.0;
      if (audioCtx && audioDest) {
        const src = audioCtx.createMediaElementSource(audioEl);
        src.connect(audioDest);
        src.connect(audioCtx.destination);
      }
      audioEl.play().catch(() => {});
      return audioEl;
    } catch {
      // ignore
    }
  }

  speakCleanBrowserVoice(dialogue, lang);
  return null;
}

export default function CinematicRealisticStudioPage() {
  const [theme, setTheme] = useState<StudioTheme>("Tarih & İcatlar");
  const [topic, setTopic] = useState(
    "Geleceğin Ticaret Modelleri, Üretim ve Yolculuk"
  );
  const [selectedLangs, setSelectedLangs] = useState<StudioLang[]>([
    "tr",
    "en",
    "de",
    "ar",
  ]);
  const [previewLang, setPreviewLang] = useState<StudioLang>("tr");
  const [actFilter, setActFilter] = useState<string>("ALL");
  const [durationMode, setDurationMode] =
    useState<VideoDurationMode>("FAST_PREVIEW");
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);

  const [generating, setGenerating] = useState(false);
  const [synthesizingAudio, setSynthesizingAudio] = useState(false);
  const [renderingScenes, setRenderingScenes] = useState(false);
  const [renderingSceneNo, setRenderingSceneNo] = useState<number | null>(null);
  const [publishingYoutube, setPublishingYoutube] = useState(false);
  const [buildingVideo, setBuildingVideo] = useState(false);
  const [videoProgressText, setVideoProgressText] = useState<string | null>(
    null
  );
  const [copiedSceneNo, setCopiedSceneNo] = useState<number | null>(null);
  const [flowUrlDrafts, setFlowUrlDrafts] = useState<Record<number, string>>(
    {}
  );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [episodeCode, setEpisodeCode] = useState<string | null>(null);
  const [titleTr, setTitleTr] = useState<string>("");
  const [synopsisTr, setSynopsisTr] = useState<string>("");
  const [totalDurationSec, setTotalDurationSec] = useState<number>(480);
  const [scenes, setScenes] = useState<StudioSceneItem[]>([]);
  const [audioByScene, setAudioByScene] = useState<
    Record<number, SceneAudioMeta>
  >({});
  const [renderByScene, setRenderByScene] = useState<
    Record<number, SceneRenderMeta>
  >({});
  const [publishResult, setPublishResult] =
    useState<YoutubePublishResult | null>(null);
  const [srtContent, setSrtContent] = useState<string | null>(null);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportedVideoExt, setExportedVideoExt] = useState<"mp4" | "webm">(
    "mp4"
  );
  const [stageBanner, setStageBanner] = useState<string | null>(null);

  const stopRecordingRef = useRef(false);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  const toggleLang = (code: StudioLang) => {
    setSelectedLangs((prev) => {
      if (code === "tr") return prev.includes("tr") ? prev : ["tr", ...prev];
      const exists = prev.includes(code);
      if (exists) {
        const next = prev.filter((x) => x !== code);
        return next.length > 0 ? next : ["tr"];
      }
      return [...prev, code];
    });
  };

  async function handleCopyFlowPrompt(sc: StudioSceneItem, index: number) {
    const prompt = buildCinematicFlowPrompt(sc, index, topic.trim());
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedSceneNo(sc.scene_number);
      setTimeout(() => {
        setCopiedSceneNo((cur) => (cur === sc.scene_number ? null : cur));
      }, 2000);
    } catch {
      setErrorMsg("Prompt panoya kopyalanamadı.");
    }
  }

  function handleDownloadAllFlowPrompts() {
    if (scenes.length === 0) return;
    const lines = [
      `BÖLÜM KODU: ${episodeCode || "CINEMATIC-STUDIO"}`,
      `BAŞLIK: ${titleTr}`,
      `STİL: Sinematik Gerçekçi (Photorealistic Cinematic)`,
      `ANA KARAKTER SABİTLİĞİ: ${CINEMATIC_LEAD_ANCHOR}`,
      `GOOGLE FLOW ADRESİ: https://flow.google.com/`,
      "============================================================",
      "",
      ...scenes.flatMap((sc, idx) => [
        `SAHNE #${sc.scene_number} (${sc.act_name} • ${sc.duration_sec} sn)`,
        `DİYALOG (${previewLang.toUpperCase()}): ${
          previewLang === "tr"
            ? sc.dialogue_tr
            : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr
        }`,
        `GOOGLE FLOW SİNEMATİK PROMPT:`,
        buildCinematicFlowPrompt(sc, idx, topic.trim()),
        "------------------------------------------------------------",
        "",
      ]),
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(
      episodeCode || "sinematik-bolum"
    ).toLowerCase()}-flow-promptlar.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setStageBanner(
      `${scenes.length} sahne için sinematik gerçekçi Google Flow promptları (.TXT) indirildi.`
    );
  }

  function handleAttachFlowMedia(sceneNumber: number, rawUrl: string) {
    const cleanUrl = rawUrl.trim();
    setFlowUrlDrafts((prev) => ({ ...prev, [sceneNumber]: cleanUrl }));
    if (!cleanUrl) return;

    const isVideo =
      /\.(mp4|webm|mov)(\?|$)/i.test(cleanUrl) ||
      cleanUrl.startsWith("data:video/") ||
      cleanUrl.startsWith("blob:");

    setRenderByScene((prev) => ({
      ...prev,
      [sceneNumber]: {
        video_url: isVideo ? cleanUrl : `flow-image://scene-${sceneNumber}`,
        preview_image_url: isVideo ? null : cleanUrl,
        render_mode: "Google Flow Sinematik Medya",
        render_status: "completed",
      },
    }));

    setStageBanner(`Sahne #${sceneNumber} için Google Flow medyası bağlandı.`);
  }

  function handleLocalFileAttach(sceneNumber: number, file?: File | null) {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");

    setFlowUrlDrafts((prev) => ({ ...prev, [sceneNumber]: file.name }));
    setRenderByScene((prev) => ({
      ...prev,
      [sceneNumber]: {
        video_url: isVideo ? objectUrl : `flow-image://scene-${sceneNumber}`,
        preview_image_url: isVideo ? null : objectUrl,
        render_mode: `Flow Dosyası (${file.name})`,
        render_status: "completed",
      },
    }));

    setStageBanner(`Sahne #${sceneNumber} için "${file.name}" bağlandı.`);
  }

  async function handleGenerateEpisode(e: React.FormEvent) {
    e.preventDefault();
    if (!topic.trim() || generating) return;

    setGenerating(true);
    setErrorMsg(null);
    setStageBanner(null);
    setAudioByScene({});
    setRenderByScene({});
    setFlowUrlDrafts({});
    setPublishResult(null);
    setSrtContent(null);
    setExportedVideoUrl(null);

    try {
      const res = await fetch("/api/studio/generate-episode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme,
          topic: topic.trim(),
          age_group: "6-9",
          target_duration_sec: 480,
          target_languages: selectedLangs,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Bölüm senaryosu üretilemedi.");
        return;
      }

      const rawScenes: StudioSceneItem[] = Array.isArray(data.scenes)
        ? data.scenes
        : [];
      const deduplicatedScenes = rawScenes.map((sc, idx) => {
        const currentDialogue = (sc.dialogue_tr || "").trim();
        const isDuplicate =
          !currentDialogue ||
          rawScenes.findIndex((other) => other.dialogue_tr === sc.dialogue_tr) <
            idx;

        return {
          ...sc,
          dialogue_tr: isDuplicate
            ? buildUniqueSceneDialogueTr({
                sceneNumber: sc.scene_number,
                totalScenes: rawScenes.length,
                actName: sc.act_name,
                topic: topic.trim(),
                theme,
                speaker: sc.speaker,
              })
            : currentDialogue,
        };
      });

      setEpisodeCode(data.episodeCode);
      setTitleTr(data.project?.title_tr || topic.trim());
      setSynopsisTr(data.project?.synopsis_tr || "");
      setTotalDurationSec(Number(data.totalDurationSec || 480));
      setScenes(deduplicatedScenes);
      setActFilter("ALL");
    } catch {
      setErrorMsg("Stüdyo servisine bağlanırken hata oluştu.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSynthesizeAudio() {
    if (!episodeCode || scenes.length === 0 || synthesizingAudio) return;
    setSynthesizingAudio(true);
    setErrorMsg(null);
    setStageBanner(null);

    try {
      const batchSize = 12;
      const mergedMap: Record<number, SceneAudioMeta> = { ...audioByScene };

      for (let i = 0; i < scenes.length; i += batchSize) {
        const chunk = scenes.slice(i, i + batchSize);
        const doneSoFar = Math.min(i + chunk.length, scenes.length);
        setStageBanner(
          `Konuşma sesleri hazırlanıyor (${doneSoFar}/${scenes.length})...`
        );

        const res = await fetch("/api/studio/synthesize-audio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            episode_code: episodeCode,
            language: previewLang,
            scenes: chunk,
          }),
        });

        const data = res.ok ? await res.json().catch(() => ({})) : {};
        const apiItems = Array.isArray(data.audioItems) ? data.audioItems : [];

        for (const it of apiItems) {
          mergedMap[it.scene_number] = {
            audio_url: it.audio_url || null,
            estimated_speech_sec: Number(it.estimated_speech_sec || 3.5),
            tts_status: it.tts_status || "READY_BROWSER_VOICE",
          };
        }

        setAudioByScene({ ...mergedMap });
      }

      setStageBanner(
        `${scenes.length} sahne için temiz konuşma seslendirme hattı hazırlandı.`
      );
    } catch {
      setErrorMsg("Seslendirme sırasında bir hata oluştu.");
    } finally {
      setSynthesizingAudio(false);
    }
  }

  async function handleRenderScenes(targetSceneNumber: number | null = null) {
    if (!episodeCode || scenes.length === 0 || renderingScenes) return;
    setRenderingScenes(true);
    setRenderingSceneNo(targetSceneNumber);
    setErrorMsg(null);
    setStageBanner(null);

    try {
      const targetList =
        targetSceneNumber !== null
          ? scenes.filter((s) => s.scene_number === targetSceneNumber)
          : scenes;

      const batchSize = 4;
      let completedCount = 0;

      for (let start = 0; start < targetList.length; start += batchSize) {
        const chunk = targetList.slice(start, start + batchSize);
        setStageBanner(
          `Sinematik hareket ve karakter agentı çalışıyor (${Math.min(
            start + chunk.length,
            targetList.length
          )}/${targetList.length})...`
        );

        const res = await fetch("/api/studio/render-scenes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            episode_code: episodeCode,
            scene_number: targetSceneNumber,
            scenes: chunk.map((sc) => ({
              ...sc,
              visual_prompt_3d: buildCinematicFlowPrompt(
                sc,
                sc.scene_number - 1,
                topic.trim()
              ),
            })),
          }),
        });

        const data = res.ok ? await res.json().catch(() => ({})) : {};
        if (Array.isArray(data.renderedItems)) {
          setRenderByScene((prev) => {
            const next = { ...prev };
            for (const item of data.renderedItems) {
              next[item.scene_number] = {
                video_url: item.video_url,
                preview_image_url: item.preview_image_url || null,
                render_mode: item.render_mode || "Sinematik Hareket Motoru",
                render_status: item.render_status || "completed",
              };
              completedCount += 1;
            }
            return next;
          });
        }
      }

      setStageBanner(
        `${completedCount} sahne hareketli sinematik modda hazırlandı.`
      );
    } catch {
      setErrorMsg("Sahne üretimi sırasında hata oluştu.");
    } finally {
      setRenderingScenes(false);
      setRenderingSceneNo(null);
    }
  }

  async function handlePublishYoutubeDraft() {
    if (!episodeCode || scenes.length === 0 || publishingYoutube) return;
    setPublishingYoutube(true);
    setErrorMsg(null);
    setStageBanner(null);

    try {
      const res = await fetch("/api/studio/publish-youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode_code: episodeCode,
          theme,
          topic: topic.trim(),
          title_tr: titleTr,
          scenes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "YouTube taslak paketi oluşturulamadı.");
        return;
      }

      setPublishResult(data);
      setStageBanner(
        `YouTube COPPA taslak paketi hazırlandı: ${data.draftId}`
      );
    } catch {
      setErrorMsg("YouTube yayın servisine ulaşılamadı.");
    } finally {
      setPublishingYoutube(false);
    }
  }

  async function handleBuildAndExportVideo() {
    if (!episodeCode || scenes.length === 0 || buildingVideo) return;

    setBuildingVideo(true);
    stopRecordingRef.current = false;
    setErrorMsg(null);
    setStageBanner(null);
    setVideoProgressText(
      "Hareketli sahneler ve konuşma sesi birleştiriliyor..."
    );

    try {
      const manifestRes = await fetch("/api/studio/export-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode_code: episodeCode,
          language: previewLang,
          title_tr: titleTr,
          scenes,
          audioByScene,
          renderByScene,
        }),
      });

      const manifestData = await manifestRes.json().catch(() => null);
      if (manifestRes.ok && manifestData?.srtContent) {
        setSrtContent(manifestData.srtContent);
      }

      if (typeof MediaRecorder === "undefined") {
        setStageBanner(
          "Tarayıcıda video kodlayıcı desteklenmiyor; SRT altyazı ve JSON paket hazırlandı."
        );
        return;
      }

      const loadImg = async (url?: string | null) => {
        if (!url) return undefined;
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          return await new Promise<HTMLImageElement | undefined>((resolve) => {
            img.onload = () => resolve(img);
            img.onerror = () => resolve(undefined);
            img.src = url;
          });
        } catch {
          return undefined;
        }
      };

      const loadClipVideo = async (url?: string | null) => {
        if (
          !url ||
          (!url.startsWith("http") &&
            !url.startsWith("data:video/") &&
            !url.startsWith("blob:"))
        )
          return undefined;
        try {
          const vid = document.createElement("video");
          vid.crossOrigin = "anonymous";
          vid.src = url;
          vid.muted = true;
          vid.loop = true;
          vid.playsInline = true;
          return await new Promise<HTMLVideoElement | undefined>((resolve) => {
            vid.onloadeddata = () => resolve(vid);
            vid.onerror = () => resolve(undefined);
          });
        } catch {
          return undefined;
        }
      };

      const loadedSceneImgs: Record<number, HTMLImageElement | undefined> = {};
      const loadedSceneVideos: Record<number, HTMLVideoElement | undefined> =
        {};

      for (const sc of scenes) {
        const renderItem = renderByScene[sc.scene_number];
        const draftMedia = (flowUrlDrafts[sc.scene_number] || "").trim();
        const videoSource =
          renderItem?.video_url &&
          (renderItem.video_url.startsWith("http") ||
            renderItem.video_url.startsWith("data:video/") ||
            renderItem.video_url.startsWith("blob:"))
            ? renderItem.video_url
            : /\.(mp4|webm|mov)(\?|$)/i.test(draftMedia)
            ? draftMedia
            : undefined;

        if (videoSource) {
          loadedSceneVideos[sc.scene_number] = await loadClipVideo(videoSource);
        }

        const imageSource =
          renderItem?.preview_image_url ||
          (draftMedia && !/\.(mp4|webm|mov)(\?|$)/i.test(draftMedia)
            ? draftMedia
            : undefined);

        if (imageSource) {
          loadedSceneImgs[sc.scene_number] = await loadImg(imageSource);
        }
      }

      const fps = 24;
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const AudioCtx =
        typeof window !== "undefined"
          ? window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext
          : undefined;

      const audioCtx = voiceEnabled && AudioCtx ? new AudioCtx() : null;
      if (audioCtx && audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => {});
      }

      const audioDest = audioCtx
        ? audioCtx.createMediaStreamDestination()
        : null;

      const canvasStream = canvas.captureStream(fps);
      const tracks =
        voiceEnabled && audioDest
          ? [
              ...canvasStream.getVideoTracks(),
              ...audioDest.stream.getAudioTracks(),
            ]
          : canvasStream.getVideoTracks();

      const stream = new MediaStream(tracks);
      const { mimeType, ext } = pickMp4FirstMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 4_000_000,
          })
        : new MediaRecorder(stream, { videoBitsPerSecond: 4_000_000 });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          const finalMime = mimeType || "video/mp4";
          resolve(new Blob(chunks, { type: finalMime }));
        };
      });

      recorder.start(250);

      const scenesToRender =
        durationMode === "FAST_PREVIEW" ? scenes.slice(0, 6) : scenes;
      const targetTotalSec = durationMode === "FULL_8M" ? 480 : 24;
      const perSceneSec = targetTotalSec / Math.max(1, scenesToRender.length);

      let elapsedSec = 0;

      for (let i = 0; i < scenesToRender.length; i++) {
        if (stopRecordingRef.current) break;

        const sc = scenesToRender[i];
        const dialogue =
          previewLang === "tr"
            ? sc.dialogue_tr
            : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr;

        const totalFramesInScene = Math.max(1, Math.round(perSceneSec * fps));

        const clipVid = loadedSceneVideos[sc.scene_number];
        if (clipVid) {
          clipVid.currentTime = 0;
          clipVid.play().catch(() => {});
        }

        let activeAudioEl: HTMLAudioElement | null = null;
        if (voiceEnabled) {
          activeAudioEl = playRealSpeechIfAvailable(
            audioByScene[sc.scene_number]?.audio_url,
            dialogue,
            previewLang,
            audioCtx,
            audioDest
          );
        }

        for (let frameIdx = 0; frameIdx < totalFramesInScene; frameIdx++) {
          if (stopRecordingRef.current) break;

          const sceneElapsed = frameIdx / fps;
          const currentTotalElapsed = elapsedSec + sceneElapsed;

          drawCinematicFrame({
            ctx,
            sc,
            sceneIndex: i,
            totalScenes: scenesToRender.length,
            elapsedSec: currentTotalElapsed,
            sceneElapsedSec: sceneElapsed,
            sceneDurationSec: perSceneSec,
            speakerText: dialogue,
            isSpeaking: Boolean(
              voiceEnabled && sceneElapsed < perSceneSec * 0.88
            ),
            sceneVideo: clipVid,
            sceneImage: loadedSceneImgs[sc.scene_number],
          });

          if (frameIdx % fps === 0 || frameIdx === totalFramesInScene - 1) {
            setVideoProgressText(
              `${
                durationMode === "FULL_8M"
                  ? "Tam Süre Sinematik Film (480 sn)"
                  : "Hızlı Sinematik Film (24 sn)"
              }: Sahne ${i + 1}/${scenesToRender.length} • ${Math.floor(
                currentTotalElapsed
              )} / ${Math.round(targetTotalSec)} sn`
            );
          }

          await new Promise((r) => setTimeout(r, 1000 / fps));
        }

        if (activeAudioEl) {
          activeAudioEl.pause();
        }
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
        }
        if (clipVid) {
          clipVid.pause();
        }
        elapsedSec += perSceneSec;
      }

      if (recorder.state !== "inactive") {
        recorder.requestData();
        await new Promise((r) => setTimeout(r, 400));
        recorder.stop();
      }

      const blob = await recordingDone;
      if (audioCtx) {
        await audioCtx.close().catch(() => {});
      }

      if (exportedVideoUrl) {
        URL.revokeObjectURL(exportedVideoUrl);
      }

      const url = URL.createObjectURL(blob);
      setExportedVideoExt(ext);
      setExportedVideoUrl(url);
      setStageBanner(
        `${episodeCode} için ${scenesToRender.length} sahnelik hareketli film (${Math.round(
          elapsedSec
        )} sn) oluşturuldu.`
      );
    } catch {
      setErrorMsg("Video oluşturma sırasında bir hata oluştu.");
    } finally {
      setBuildingVideo(false);
      setVideoProgressText(null);
    }
  }

  function handleStopVideoBuild() {
    stopRecordingRef.current = true;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  function handleDownloadSrt() {
    if (!srtContent || !episodeCode) return;
    const blob = new Blob([srtContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${episodeCode.toLowerCase()}-${previewLang}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleDownloadEpisodePackage() {
    if (!episodeCode || scenes.length === 0) return;

    const exportPayload = {
      episodeCode,
      titleTr,
      synopsisTr,
      style: "photorealistic-cinematic",
      leadCharacterAnchor: CINEMATIC_LEAD_ANCHOR,
      theme,
      topic: topic.trim(),
      totalDurationSec,
      previewLang,
      youtubeDraft: publishResult,
      srtContent,
      scenes: scenes.map((sc, idx) => ({
        ...sc,
        googleFlowPrompt: buildCinematicFlowPrompt(sc, idx, topic.trim()),
        flowMediaUrl: flowUrlDrafts[sc.scene_number] || null,
        audio: audioByScene[sc.scene_number] || null,
        render: renderByScene[sc.scene_number] || null,
      })),
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${episodeCode.toLowerCase()}-sinematik-paket.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setStageBanner(
      `${episodeCode} sinematik bölüm paketi (${scenes.length} sahne) JSON olarak indirildi.`
    );
  }

  const visibleScenes = useMemo(() => {
    if (actFilter === "ALL") return scenes;
    return scenes.filter((s) => s.act_name === actFilter);
  }, [scenes, actFilter]);

  const formatClock = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins} dk ${rem > 0 ? `${rem} sn` : ""}`.trim();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-900 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
                Sinematik Gerçekçi Video Stüdyosu
              </h1>
              <p className="text-[11px] text-slate-400">
                Sabit Karakter Kimliği • Çoklu Mekan Kurgu • Temiz Ses & Hareketli Video Motoru
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-3 py-1.5 rounded-full font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              YouTube COPPA Uyumlu
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6 text-xs">
        <section className="rounded-3xl bg-slate-900 border border-amber-400/25 p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold">
            <Camera className="w-4 h-4" />
            <span>Sabit Sinematik Karakter Kimliği (Referans Profil)</span>
          </div>
          <p className="text-slate-200 leading-relaxed font-medium">
            {CINEMATIC_LEAD_ANCHOR}
          </p>
          <p className="text-[11px] text-slate-400">
            Mekan Akışı: Analiz odası ekranları → Depo koridoru → Sıcak lambalı çalışma masası → Üretim atölyesi → Yağmurlu cam kenarı → Gün batımı dağ manzarası.
          </p>
        </section>

        <form
          onSubmit={handleGenerateEpisode}
          className="rounded-3xl bg-slate-900 border border-white/10 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-extrabold text-xs">
              <Sparkles className="w-4 h-4" />
              <span>Senaryo ve Sinematik Sahne Planlayıcı</span>
            </span>
            <span className="text-[11px] text-slate-400">
              Senaryo → 1. Temiz Ses → 2. Hareketli Sahne → 3. Video Oluştur
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                Tema
              </label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as StudioTheme)}
                className="w-full bg-slate-950 border border-white/15 rounded-xl px-3 py-2.5 text-white font-bold outline-none focus:border-amber-400"
              >
                {THEMES.map((th) => (
                  <option key={th} value={th}>
                    {th}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                Bölüm / Film Konusu
              </label>
              <input
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Örn: Geleceğin Ticaret Modelleri, Üretim ve Yolculuk"
                className="w-full bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-slate-400 text-[11px] font-bold">
                <Globe className="w-3.5 h-3.5 text-sky-400" />
                <span>Diller:</span>
              </span>
              {ALL_LANGS.map((lng) => {
                const active = selectedLangs.includes(lng.code);
                return (
                  <button
                    key={lng.code}
                    type="button"
                    onClick={() => toggleLang(lng.code)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                      active
                        ? "bg-amber-400 text-slate-950"
                        : "bg-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {lng.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-black px-5 py-2.5 rounded-xl transition"
            >
              <Play className="w-4 h-4" />
              <span>
                {generating
                  ? "Senaryo Hazırlanıyor..."
                  : "Sinematik Bölümü Üret"}
              </span>
            </button>
          </div>

          {errorMsg && (
            <p className="text-rose-400 font-bold text-xs">{errorMsg}</p>
          )}
        </form>

        {scenes.length > 0 && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono bg-sky-500/20 text-sky-300 px-2.5 py-0.5 rounded-md">
                    {episodeCode}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-300">
                    {scenes.length} Sahne • {formatClock(totalDurationSec)}
                  </span>
                </div>
                <h2 className="text-base font-black text-white">{titleTr}</h2>
                <p className="text-slate-400 leading-relaxed">{synopsisTr}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSynthesizeAudio}
                  disabled={synthesizingAudio}
                  className="inline-flex items-center gap-1.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>
                    {synthesizingAudio
                      ? "Ses Hazırlanıyor..."
                      : "1. Temiz Ses (TTS)"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRenderScenes(null)}
                  disabled={renderingScenes}
                  className="inline-flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                >
                  <Video className="w-4 h-4" />
                  <span>
                    {renderingScenes && renderingSceneNo === null
                      ? "Sahneler Üretiliyor..."
                      : "2. Hareketli Sahne Üret"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadAllFlowPrompts}
                  className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/30 font-extrabold px-4 py-2.5 rounded-xl transition"
                >
                  <FileText className="w-4 h-4" />
                  <span>Tüm Flow Promptlarını İndir</span>
                </button>

                <button
                  type="button"
                  onClick={handlePublishYoutubeDraft}
                  disabled={publishingYoutube}
                  className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>
                    {publishingYoutube
                      ? "Taslak Hazırlanıyor..."
                      : "YouTube Taslak"}
                  </span>
                </button>

                <select
                  value={durationMode}
                  onChange={(e) =>
                    setDurationMode(e.target.value as VideoDurationMode)
                  }
                  className="bg-slate-950 border border-white/15 rounded-xl px-3 py-2.5 text-white font-bold outline-none"
                >
                  <option value="FAST_PREVIEW">Hızlı Film (24 sn • 6 Sahne)</option>
                  <option value="FULL_8M">Tam Süre: 8 Dakika (480 sn)</option>
                </select>

                <label className="inline-flex items-center gap-1.5 bg-slate-950 border border-white/15 rounded-xl px-3 py-2.5 text-white font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voiceEnabled}
                    onChange={(e) => setVoiceEnabled(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>Seslendirme Aktif</span>
                </label>

                {!buildingVideo ? (
                  <button
                    type="button"
                    onClick={handleBuildAndExportVideo}
                    className="inline-flex items-center gap-1.5 bg-violet-400 hover:bg-violet-300 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                  >
                    <Clapperboard className="w-4 h-4" />
                    <span>3. Filmi Oluştur</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStopVideoBuild}
                    className="inline-flex items-center gap-1.5 bg-rose-500 hover:bg-rose-400 text-white font-extrabold px-4 py-2.5 rounded-xl transition"
                  >
                    <Square className="w-4 h-4" />
                    <span>Kaydı Bitir ve İndir</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownloadEpisodePackage}
                  className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white border border-white/15 font-extrabold px-4 py-2.5 rounded-xl transition"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  <span>JSON Paket</span>
                </button>
              </div>
            </div>

            {videoProgressText && (
              <div className="rounded-xl bg-violet-500/15 border border-violet-400/30 text-violet-200 px-4 py-3 font-bold">
                {videoProgressText}
              </div>
            )}

            {stageBanner && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 px-4 py-3 flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{stageBanner}</span>
              </div>
            )}

            {(exportedVideoUrl || srtContent) && (
              <div className="rounded-2xl bg-slate-900 border border-violet-400/30 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-white">
                    Oluşturulan Sinematik Film ve Altyazı Çıktısı
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    {exportedVideoUrl && (
                      <a
                        href={exportedVideoUrl}
                        download={`${(
                          episodeCode || "bolum"
                        ).toLowerCase()}-${previewLang}.${exportedVideoExt}`}
                        className="inline-flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold px-4 py-2 rounded-xl transition"
                      >
                        <Download className="w-4 h-4" />
                        <span>
                          Videoyu İndir (.{exportedVideoExt.toUpperCase()})
                        </span>
                      </a>
                    )}
                    {srtContent && (
                      <button
                        type="button"
                        onClick={handleDownloadSrt}
                        className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 border border-white/15 font-extrabold px-4 py-2 rounded-xl transition"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Altyazıyı İndir (.SRT)</span>
                      </button>
                    )}
                  </div>
                </div>

                {exportedVideoUrl && (
                  <video
                    ref={videoElRef}
                    controls
                    playsInline
                    preload="auto"
                    src={exportedVideoUrl}
                    className="w-full max-h-96 rounded-xl bg-black border border-white/10"
                  />
                )}
              </div>
            )}

            {publishResult && (
              <div className="rounded-2xl bg-slate-900 border border-amber-400/30 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-amber-300 font-black">
                    {publishResult.draftId} • {publishResult.publishMode}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-300">
                    Made For Kids: EVET (COPPA) • Gizlilik:{" "}
                    {publishResult.privacyStatus}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {publishResult.chapters.map((ch) => (
                    <span
                      key={`${ch.timestamp}-${ch.label}`}
                      className="px-2.5 py-1 rounded-lg bg-slate-950 border border-white/10 text-[11px] text-slate-200"
                    >
                      <strong className="text-amber-300">{ch.timestamp}</strong>{" "}
                      {ch.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Layers className="w-4 h-4 text-slate-400 mr-1" />
                {["ALL", "Hook", "Problem", "Discovery", "Quiz", "Summary"].map(
                  (act) => (
                    <button
                      key={act}
                      type="button"
                      onClick={() => setActFilter(act)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                        actFilter === act
                          ? "bg-white text-slate-950"
                          : "bg-slate-900 text-slate-400 hover:text-white border border-white/10"
                      }`}
                    >
                      {act === "ALL" ? `Tümü (${scenes.length})` : act}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">
                  Önizleme Dili:
                </span>
                {ALL_LANGS.map((lng) => (
                  <button
                    key={lng.code}
                    type="button"
                    onClick={() => setPreviewLang(lng.code)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      previewLang === lng.code
                        ? "bg-sky-500 text-slate-950"
                        : "bg-slate-900 text-slate-400 border border-white/10"
                    }`}
                  >
                    {lng.code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleScenes.map((sc, idx) => {
                const localizedText =
                  previewLang === "tr"
                    ? sc.dialogue_tr
                    : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr;
                const localizedConcept =
                  previewLang === "tr"
                    ? sc.on_screen_concept_tr
                    : sc.translations?.[previewLang]?.concept ||
                      sc.on_screen_concept_tr;
                const audioMeta = audioByScene[sc.scene_number];
                const renderMeta = renderByScene[sc.scene_number];
                const flowPrompt = buildCinematicFlowPrompt(
                  sc,
                  idx,
                  topic.trim()
                );
                const draftUrl = flowUrlDrafts[sc.scene_number] || "";

                return (
                  <div
                    key={sc.scene_number}
                    className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-amber-300">
                          Sahne #{sc.scene_number}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                          {sc.act_name} • {sc.duration_sec} sn
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-300">
                        {CINEMATIC_ENVIRONMENTS[
                          idx % CINEMATIC_ENVIRONMENTS.length
                        ].slice(0, 32)}
                        ...
                      </span>
                    </div>

                    <p className="text-[11px] font-extrabold text-emerald-300">
                      Sahne Odağı: {localizedConcept}
                    </p>

                    <p className="text-slate-100 leading-relaxed">
                      {localizedText}
                    </p>

                    {audioMeta && (
                      <div className="rounded-xl bg-sky-950/50 border border-sky-400/25 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between text-sky-200 font-bold">
                          <span>
                            Ses: {audioMeta.tts_status} • Tahmini:{" "}
                            {audioMeta.estimated_speech_sec} sn
                          </span>
                        </div>
                        {audioMeta.audio_url &&
                          audioMeta.audio_url.startsWith("data:audio/") && (
                            <audio
                              controls
                              src={audioMeta.audio_url}
                              className="w-full h-8"
                            />
                          )}
                      </div>
                    )}

                    {renderMeta && (
                      <div className="rounded-xl bg-emerald-950/40 border border-emerald-400/25 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between text-emerald-200 font-bold">
                          <span>
                            Durum: {renderMeta.render_status} (
                            {renderMeta.render_mode})
                          </span>
                        </div>
                        {renderMeta.video_url.startsWith("http") ||
                        renderMeta.video_url.startsWith("data:video/") ||
                        renderMeta.video_url.startsWith("blob:") ? (
                          <video
                            controls
                            loop
                            muted
                            playsInline
                            src={renderMeta.video_url}
                            className="w-full h-44 object-cover rounded-lg border border-white/10"
                          />
                        ) : renderMeta.preview_image_url ? (
                          <img
                            src={renderMeta.preview_image_url}
                            alt={`Sahne #${sc.scene_number}`}
                            className="w-full h-44 object-cover rounded-lg border border-white/10"
                          />
                        ) : null}
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-950 border border-white/10 p-2.5 space-y-2 text-[11px] text-slate-400">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-amber-300">
                          Google Flow Sinematik Prompt
                        </strong>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyFlowPrompt(sc, idx)}
                            className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold px-2.5 py-1 rounded-md text-[10px]"
                          >
                            {copiedSceneNo === sc.scene_number ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Kopyalandı</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Promptu Kopyala</span>
                              </>
                            )}
                          </button>
                          <a
                            href="https://flow.google.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-bold px-2.5 py-1 rounded-md text-[10px]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Flow&apos;a Aç</span>
                          </a>
                        </div>
                      </div>

                      <p className="leading-relaxed text-slate-300">
                        {flowPrompt}
                      </p>

                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <Link2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <input
                          value={draftUrl}
                          onChange={(e) =>
                            setFlowUrlDrafts((prev) => ({
                              ...prev,
                              [sc.scene_number]: e.target.value,
                            }))
                          }
                          placeholder="Flow görsel/video URL yapıştır..."
                          className="flex-1 min-w-[160px] bg-slate-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-emerald-400"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAttachFlowMedia(sc.scene_number, draftUrl)
                          }
                          className="bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold px-2.5 py-1.5 rounded-lg text-[10px] shrink-0"
                        >
                          Bağla
                        </button>
                        <label className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-2.5 py-1.5 rounded-lg text-[10px] cursor-pointer shrink-0">
                          Dosya Seç
                          <input
                            type="file"
                            accept="video/*,image/*"
                            onChange={(e) =>
                              handleLocalFileAttach(
                                sc.scene_number,
                                e.target.files?.[0]
                              )
                            }
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRenderScenes(sc.scene_number)}
                        disabled={renderingScenes}
                        className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-emerald-300 font-bold px-3 py-1.5 rounded-lg text-[11px] transition"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>
                          {renderingScenes &&
                          renderingSceneNo === sc.scene_number
                            ? "Üretiliyor..."
                            : "Bu Sahneyi Üret"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
