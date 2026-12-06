"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  Sparkles,
  Film,
  Users,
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
  Bot,
  Copy,
  Check,
  Link2,
  ExternalLink,
} from "lucide-react";
import {
  STUDIO_CHARACTERS,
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

interface CharacterAgentAsset {
  characterKey: "cinar" | "pitircik";
  name: "Çınar" | "Pıtırcık";
  promptSummary: string;
  imageUrl: string | null;
}

type VideoDurationMode = "FULL_8M" | "FAST_PREVIEW";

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

function buildGoogleFlowPrompt(sc: StudioSceneItem, theme: StudioTheme): string {
  return [
    `3D Pixar-style family animation shot (${theme}).`,
    `Act: ${sc.act_name}. Active speaker: ${sc.speaker}.`,
    sc.visual_prompt_3d,
    `Camera: ${sc.camera_note}.`,
    `Cinematic golden-hour daylight, expressive character animation, natural depth of field, 16:9 widescreen, no text or subtitles.`,
  ].join(" ");
}

function pickBestVideoMimeType(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "", ext: "webm" };
  }
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return { mimeType: type, ext: type.includes("mp4") ? "mp4" : "webm" };
    }
  }
  return { mimeType: "", ext: "webm" };
}

function speakSceneDialogue(
  text: string,
  lang: StudioLang,
  speaker: "Çınar" | "Pıtırcık"
) {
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
      utter.voice =
        speaker === "Çınar"
          ? matching[0]
          : matching.length > 1
          ? matching[1]
          : matching[0];
    }
    utter.lang = localeMap[lang] || "tr-TR";
    utter.pitch = speaker === "Çınar" ? 1.18 : 1.32;
    utter.rate = 1.02;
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

function drawRich3DMeadowBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  sceneIndex: number,
  theme: StudioTheme
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  if (sceneIndex % 3 === 0) {
    sky.addColorStop(0, "#1e3a8a");
    sky.addColorStop(0.45, "#0284c7");
    sky.addColorStop(1, "#fde68a");
  } else if (sceneIndex % 3 === 1) {
    sky.addColorStop(0, "#0f766e");
    sky.addColorStop(0.5, "#38bdf8");
    sky.addColorStop(1, "#fef08a");
  } else {
    sky.addColorStop(0, "#1d4ed8");
    sky.addColorStop(0.5, "#60a5fa");
    sky.addColorStop(1, "#fed7aa");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const sunX = 980 - ((sceneIndex * 55) % 260);
  const sunY = 125;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 15, sunX, sunY, 240);
  sunGlow.addColorStop(0, "rgba(255, 251, 235, 0.95)");
  sunGlow.addColorStop(0.35, "rgba(253, 224, 71, 0.45)");
  sunGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme === "Bilim & Uzay" ? "#1e1b4b" : "#14532d";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  for (let x = 0; x <= w + 80; x += 80) {
    const hillH = 355 + Math.sin(x * 0.008 + sceneIndex) * 35;
    ctx.lineTo(x, hillH);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const meadowGrad = ctx.createLinearGradient(0, 445, 0, h);
  meadowGrad.addColorStop(0, "#22c55e");
  meadowGrad.addColorStop(0.55, "#15803d");
  meadowGrad.addColorStop(1, "#052e16");
  ctx.fillStyle = meadowGrad;
  ctx.beginPath();
  ctx.moveTo(0, 465);
  ctx.quadraticCurveTo(w * 0.5, 435, w, 465);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  const flowerColors = ["#f43f5e", "#facc15", "#c084fc", "#fb923c", "#38bdf8"];
  for (let f = 0; f < 16; f++) {
    const fx = ((f * 79 + sceneIndex * 43) % (w - 80)) + 40;
    const fy = 495 + ((f * 37) % 120);
    const stemSway = Math.sin(t * 3.5 + f) * 5;

    ctx.strokeStyle = "#86efac";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 16);
    ctx.quadraticCurveTo(fx + stemSway, fy + 6, fx + stemSway * 1.2, fy);
    ctx.stroke();

    ctx.fillStyle = flowerColors[f % flowerColors.length];
    ctx.beginPath();
    ctx.arc(fx + stemSway * 1.2, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCharacterCornerBadge(params: {
  ctx: CanvasRenderingContext2D;
  sprite?: HTMLImageElement;
  fallbackName: "Çınar" | "Pıtırcık";
  x: number;
  groundY: number;
  t: number;
  isSpeaker: boolean;
  isWalking: boolean;
  size: number;
}) {
  const {
    ctx,
    sprite,
    fallbackName,
    x,
    groundY,
    t,
    isSpeaker,
    isWalking,
    size,
  } = params;

  const stepBounce = isWalking
    ? Math.abs(Math.sin(t * 7)) * 8
    : isSpeaker
    ? Math.abs(Math.sin(t * 10)) * 5
    : 0;
  const drawY = groundY - size - stepBounce;

  ctx.save();

  if (isSpeaker) {
    ctx.shadowColor = "rgba(250, 204, 21, 0.75)";
    ctx.shadowBlur = 18;
  }

  ctx.beginPath();
  ctx.roundRect(x - size / 2, drawY, size, size, 18);
  ctx.clip();

  if (sprite && sprite.complete && sprite.naturalWidth > 0) {
    const iw = sprite.naturalWidth;
    const ih = sprite.naturalHeight;
    const scale = Math.max(size / iw, size / ih);
    const sw = iw * scale;
    const sh = ih * scale;
    ctx.drawImage(
      sprite,
      x - size / 2 + (size - sw) / 2,
      drawY + (size - sh) / 2,
      sw,
      sh
    );
  } else {
    ctx.fillStyle = fallbackName === "Çınar" ? "#ef4444" : "#22c55e";
    ctx.fillRect(x - size / 2, drawY, size, size);
  }

  ctx.restore();

  ctx.save();
  ctx.strokeStyle = isSpeaker ? "#facc15" : "rgba(255,255,255,0.35)";
  ctx.lineWidth = isSpeaker ? 3 : 1.5;
  ctx.beginPath();
  ctx.roundRect(x - size / 2, drawY, size, size, 18);
  ctx.stroke();
  ctx.restore();
}

function drawCinematic3DFrame(params: {
  ctx: CanvasRenderingContext2D;
  sc: StudioSceneItem;
  sceneIndex: number;
  totalScenes: number;
  elapsedSec: number;
  sceneElapsedSec: number;
  sceneDurationSec: number;
  speakerText: string;
  theme: StudioTheme;
  cinarSprite?: HTMLImageElement;
  pitircikSprite?: HTMLImageElement;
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
    theme,
    cinarSprite,
    pitircikSprite,
    sceneVideo,
    sceneImage,
  } = params;

  const w = 1280;
  const h = 720;
  const progress = Math.max(
    0,
    Math.min(1, sceneElapsedSec / Math.max(0.1, sceneDurationSec))
  );

  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, w, h);

  const hasFullSceneVideo = Boolean(sceneVideo && sceneVideo.readyState >= 2);
  const hasFullSceneImage = Boolean(
    sceneImage && sceneImage.complete && sceneImage.naturalWidth > 0
  );

  if (hasFullSceneVideo && sceneVideo) {
    ctx.drawImage(sceneVideo, 0, 0, w, h);
  } else if (hasFullSceneImage && sceneImage) {
    const zoom = 1.03 + Math.sin(progress * Math.PI) * 0.03;
    const panX = Math.sin(progress * Math.PI * 2) * 14;
    const panY = Math.cos(progress * Math.PI) * 8;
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
    drawRich3DMeadowBackground(ctx, w, h, sceneElapsedSec, sceneIndex, theme);
  }

  // Tam ekran AI video yoksa karakter rozetlerini sol/sağ alt köşede göster
  if (!hasFullSceneVideo) {
    const groundY = 535;
    const isWalking = sc.act_name === "Hook" || sc.act_name === "Discovery";
    const walkOffset = isWalking ? Math.sin(sceneElapsedSec * 2) * 28 : 0;

    drawCharacterCornerBadge({
      ctx,
      sprite: cinarSprite,
      fallbackName: "Çınar",
      x: 165 + walkOffset,
      groundY,
      t: sceneElapsedSec,
      isSpeaker: sc.speaker === "Çınar",
      isWalking,
      size: 112,
    });

    drawCharacterCornerBadge({
      ctx,
      sprite: pitircikSprite,
      fallbackName: "Pıtırcık",
      x: 1115 - walkOffset,
      groundY,
      t: sceneElapsedSec + 0.4,
      isSpeaker: sc.speaker === "Pıtırcık",
      isWalking,
      size: 112,
    });
  }

  ctx.fillStyle = "rgba(2, 6, 23, 0.58)";
  ctx.fillRect(0, 0, w, 40);
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText(
    `${sc.act_name} • Sahne ${sc.scene_number}/${totalScenes} • ${Math.floor(
      elapsedSec
    )} sn`,
    24,
    26
  );

  const bottomFade = ctx.createLinearGradient(0, h - 165, 0, h);
  bottomFade.addColorStop(0, "rgba(2, 6, 23, 0)");
  bottomFade.addColorStop(1, "rgba(2, 6, 23, 0.94)");
  ctx.fillStyle = bottomFade;
  ctx.fillRect(0, h - 165, w, 165);

  const words = speakerText ? speakerText.split(/\s+/) : [];
  const visibleCount = Math.max(
    1,
    Math.min(words.length, Math.floor(progress * words.length * 1.4))
  );
  const activeSub = words.slice(0, visibleCount).join(" ");

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(sc.speaker, w / 2, h - 92);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 21px sans-serif";
  const lines = wrapSubtitleLines(ctx, activeSub, w - 180, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, h - 58 + idx * 28);
  });
  ctx.textAlign = "left";
}

export default function AnimationStudioPage() {
  const [theme, setTheme] = useState<StudioTheme>("Doğa & Hayvanlar");
  const [topic, setTopic] = useState("Arılar Neden Çiçeklerden Vazgeçmez?");
  const [selectedLangs, setSelectedLangs] = useState<StudioLang[]>([
    "tr",
    "en",
    "de",
    "ar",
  ]);
  const [previewLang, setPreviewLang] = useState<StudioLang>("tr");
  const [actFilter, setActFilter] = useState<string>("ALL");
  const [durationMode, setDurationMode] =
    useState<VideoDurationMode>("FULL_8M");
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);

  const [generating, setGenerating] = useState(false);
  const [generatingCharAgent, setGeneratingCharAgent] = useState(false);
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
  const [characterAssets, setCharacterAssets] = useState<
    Record<"cinar" | "pitircik", CharacterAgentAsset>
  >({
    cinar: {
      characterKey: "cinar",
      name: "Çınar",
      promptSummary: "3D Pixar Macera Kaşifi",
      imageUrl: null,
    },
    pitircik: {
      characterKey: "pitircik",
      name: "Pıtırcık",
      promptSummary: "3D Işıltılı Doğa Dostu",
      imageUrl: null,
    },
  });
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
  const [exportedVideoExt, setExportedVideoExt] = useState<string>("webm");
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

  async function handleCopyFlowPrompt(sc: StudioSceneItem) {
    const prompt = buildGoogleFlowPrompt(sc, theme);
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
      `BÖLÜM KODU: ${episodeCode || "STUDIO"}`,
      `BAŞLIK: ${titleTr}`,
      `TEMA: ${theme}`,
      `GOOGLE FLOW ADRESİ: https://flow.google.com/`,
      "============================================================",
      "",
      ...scenes.flatMap((sc) => [
        `SAHNE #${sc.scene_number} (${sc.act_name} • ${sc.duration_sec} sn • Konuşan: ${sc.speaker})`,
        `DİYALOG (${previewLang.toUpperCase()}): ${
          previewLang === "tr"
            ? sc.dialogue_tr
            : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr
        }`,
        `GOOGLE FLOW PROMPT:`,
        buildGoogleFlowPrompt(sc, theme),
        "------------------------------------------------------------",
        "",
      ]),
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(episodeCode || "bolum").toLowerCase()}-google-flow-promptlar.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setStageBanner(
      `${scenes.length} sahne için Google Flow prompt listesi (.TXT) indirildi.`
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
        render_mode: "Google Flow Medya Bağlantısı",
        render_status: "completed",
      },
    }));

    setStageBanner(
      `Sahne #${sceneNumber} için Google Flow medyası bağlandı.`
    );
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
        render_mode: `Flow Yerel Dosya (${file.name})`,
        render_status: "completed",
      },
    }));

    setStageBanner(
      `Sahne #${sceneNumber} için "${file.name}" dosyası bağlandı.`
    );
  }

  async function handleRunCharacterVisualAgent(
    targetKey?: "cinar" | "pitircik"
  ) {
    setGeneratingCharAgent(true);
    setErrorMsg(null);

    try {
      const keysToRun: Array<"cinar" | "pitircik"> = targetKey
        ? [targetKey]
        : ["cinar", "pitircik"];

      const res = await fetch("/api/studio/character-assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode_code: episodeCode || "STUDIO",
          theme,
          topic: topic.trim(),
          characters: keysToRun,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Karakter Görsel Agentı görsel üretemedi.");
        return;
      }

      setCharacterAssets((prev) => {
        const next = { ...prev };
        for (const item of data.assets || []) {
          const key = item.characterKey as "cinar" | "pitircik";
          if (key === "cinar" || key === "pitircik") {
            next[key] = {
              characterKey: key,
              name: key === "cinar" ? "Çınar" : "Pıtırcık",
              promptSummary: item.promptSummary || prev[key].promptSummary,
              imageUrl: item.imageUrl || prev[key].imageUrl,
            };
          }
        }
        return next;
      });

      setStageBanner("Karakter Agentı ile 3D karakter görselleri oluşturuldu.");
    } catch {
      setErrorMsg("Karakter Görsel Agentı servisine bağlanılamadı.");
    } finally {
      setGeneratingCharAgent(false);
    }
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
          `Gerçek ses kayıtları hazırlanıyor (${doneSoFar}/${scenes.length})...`
        );

        let apiItems: Array<{
          scene_number: number;
          audio_url: string | null;
          estimated_speech_sec?: number;
          tts_status?: string;
        }> = [];

        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8000);
          const res = await fetch("/api/studio/synthesize-audio", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              episode_code: episodeCode,
              language: previewLang,
              scenes: chunk,
            }),
          });
          clearTimeout(timer);

          if (res.ok) {
            const data = await res.json().catch(() => ({}));
            if (Array.isArray(data.audioItems)) {
              apiItems = data.audioItems;
            }
          }
        } catch {
          // Tarayıcı konuşma sentezine düş
        }

        const apiMap = new Map<number, (typeof apiItems)[number]>();
        for (const it of apiItems) {
          apiMap.set(it.scene_number, it);
        }

        for (const sc of chunk) {
          const dialogue =
            previewLang === "tr"
              ? sc.dialogue_tr
              : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr;
          const estSec = Number(
            Math.max(
              2.5,
              dialogue.trim().split(/\s+/).filter(Boolean).length * 0.42
            ).toFixed(1)
          );
          const fromApi = apiMap.get(sc.scene_number);

          mergedMap[sc.scene_number] = {
            audio_url:
              fromApi?.audio_url && fromApi.audio_url.startsWith("data:audio/")
                ? fromApi.audio_url
                : null,
            estimated_speech_sec: Number(
              fromApi?.estimated_speech_sec || estSec
            ),
            tts_status:
              fromApi?.audio_url && fromApi.audio_url.startsWith("data:audio/")
                ? "READY_WAV_TTS"
                : "READY_SPEECH_SYNTHESIS",
          };
        }

        setAudioByScene({ ...mergedMap });
      }

      setStageBanner(
        `${scenes.length} sahne için seslendirme hattı hazırlandı.`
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
          `AI 3D Video & Sahne Agentı çalışıyor (${Math.min(
            start + chunk.length,
            targetList.length
          )}/${targetList.length})...`
        );

        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 16000);
          const res = await fetch("/api/studio/render-scenes", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              episode_code: episodeCode,
              scene_number: targetSceneNumber,
              scenes: chunk,
              characterAssets,
            }),
          });
          clearTimeout(timer);

          const data = res.ok ? await res.json().catch(() => ({})) : {};
          if (Array.isArray(data.renderedItems) && data.renderedItems.length > 0) {
            setRenderByScene((prev) => {
              const next = { ...prev };
              for (const item of data.renderedItems) {
                next[item.scene_number] = {
                  video_url: item.video_url,
                  preview_image_url: item.preview_image_url || null,
                  render_mode: item.render_mode || "AI 3D Sahne",
                  render_status: item.render_status || "completed",
                };
                completedCount += 1;
              }
              return next;
            });
            continue;
          }
        } catch {
          // Fallback
        }

        setRenderByScene((prev) => {
          const next = { ...prev };
          for (const sc of chunk) {
            next[sc.scene_number] = {
              video_url: `flow-ready://scene-${sc.scene_number}`,
              preview_image_url:
                sc.speaker === "Çınar"
                  ? characterAssets.cinar.imageUrl
                  : characterAssets.pitircik.imageUrl,
              render_mode: "Google Flow Prompt Hazır",
              render_status: "ready_for_flow",
            };
            completedCount += 1;
          }
          return next;
        });
      }

      setStageBanner(
        `${completedCount} sahne için AI 3D video/sahne üretimi tamamlandı.`
      );
    } catch {
      setErrorMsg("AI Sahne üretimi sırasında hata oluştu.");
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
        `YouTube COPPA ("Çocuklara Özel") taslak paketi hazırlandı: ${data.draftId}`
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
    setVideoProgressText("AI 3D video klipleri, Flow medyaları ve ses birleştiriliyor...");

    try {
      const manifestRes = await fetch("/api/studio/export-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode_code: episodeCode,
          language: previewLang,
          title_tr: titleTr,
          scenes,
          characterAssets,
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

      const cinarSprite = await loadImg(characterAssets.cinar.imageUrl);
      const pitircikSprite = await loadImg(characterAssets.pitircik.imageUrl);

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

      const fps = 15;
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

      const videoTracks = canvas.captureStream(fps).getVideoTracks();
      const tracks =
        voiceEnabled && audioDest
          ? [...videoTracks, ...audioDest.stream.getAudioTracks()]
          : videoTracks;

      const stream = new MediaStream(tracks);
      const { mimeType, ext } = pickBestVideoMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 3_500_000,
          })
        : new MediaRecorder(stream, { videoBitsPerSecond: 3_500_000 });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          const finalMime = mimeType || "video/webm";
          resolve(new Blob(chunks, { type: finalMime }));
        };
      });

      recorder.start(500);

      const rawTotalSec = scenes.reduce(
        (acc, s) => acc + Math.max(2, Number(s.duration_sec || 10)),
        0
      );
      const targetTotalSec = durationMode === "FULL_8M" ? 480 : 30;
      const scaleFactor =
        durationMode === "FULL_8M"
          ? 480 / Math.max(1, rawTotalSec)
          : targetTotalSec / (scenes.length * 2);

      let elapsedSec = 0;

      for (let i = 0; i < scenes.length; i++) {
        if (stopRecordingRef.current) break;

        const sc = scenes[i];
        const dialogue =
          previewLang === "tr"
            ? sc.dialogue_tr
            : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr;

        const sceneSec =
          durationMode === "FULL_8M"
            ? Math.max(2, Number(sc.duration_sec || 10) * scaleFactor)
            : Math.max(1.2, targetTotalSec / scenes.length);

        const totalFramesInScene = Math.max(1, Math.round(sceneSec * fps));

        const clipVid = loadedSceneVideos[sc.scene_number];
        if (clipVid) {
          clipVid.currentTime = 0;
          clipVid.play().catch(() => {});
        }

        if (voiceEnabled) {
          const audioDataUrl = audioByScene[sc.scene_number]?.audio_url;
          if (audioDataUrl && audioDataUrl.startsWith("data:audio/")) {
            try {
              const audioEl = new Audio(audioDataUrl);
              audioEl.volume = 1.0;
              if (audioCtx && audioDest) {
                const srcNode = audioCtx.createMediaElementSource(audioEl);
                srcNode.connect(audioDest);
                srcNode.connect(audioCtx.destination);
              }
              await audioEl.play();
            } catch {
              // ignore
            }
          }
          speakSceneDialogue(dialogue, previewLang, sc.speaker);
        }

        for (let frameIdx = 0; frameIdx < totalFramesInScene; frameIdx++) {
          if (stopRecordingRef.current) break;

          const sceneElapsed = frameIdx / fps;
          const currentTotalElapsed = elapsedSec + sceneElapsed;

          drawCinematic3DFrame({
            ctx,
            sc,
            sceneIndex: i,
            totalScenes: scenes.length,
            elapsedSec: currentTotalElapsed,
            sceneElapsedSec: sceneElapsed,
            sceneDurationSec: sceneSec,
            speakerText: dialogue,
            theme,
            cinarSprite,
            pitircikSprite,
            sceneVideo: clipVid,
            sceneImage: loadedSceneImgs[sc.scene_number],
          });

          if (frameIdx % fps === 0 || frameIdx === totalFramesInScene - 1) {
            setVideoProgressText(
              `${
                durationMode === "FULL_8M"
                  ? "Tam 8 Dakika (480 sn) 3D Doğa Filmi"
                  : "Hızlı Önizleme (30 sn)"
              }: Sahne ${i + 1}/${scenes.length} • ${Math.floor(
                currentTotalElapsed
              )} / ${Math.round(targetTotalSec)} sn`
            );
          }

          await new Promise((r) => setTimeout(r, 1000 / fps));
        }

        if (clipVid) {
          clipVid.pause();
        }
        elapsedSec += sceneSec;
      }

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }

      if (recorder.state !== "inactive") {
        recorder.requestData();
        await new Promise((r) => setTimeout(r, 250));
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
        `${episodeCode} için ${scenes.length} sahnelik 3D animasyon filmi (${Math.round(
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
      theme,
      topic: topic.trim(),
      ageGroup: "6-9",
      totalDurationSec,
      previewLang,
      characterAssets,
      youtubeDraft: publishResult,
      srtContent,
      scenes: scenes.map((sc) => ({
        ...sc,
        googleFlowPrompt: buildGoogleFlowPrompt(sc, theme),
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
    link.download = `${episodeCode.toLowerCase()}-paket.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setStageBanner(
      `${episodeCode} bölüm paketi (${scenes.length} sahne ve Google Flow promptları) JSON olarak indirildi.`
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
                3D Çocuk Animasyon Stüdyosu (6–9 Yaş)
              </h1>
              <p className="text-[11px] text-slate-400">
                AI 3D Karakter & Video Agentı • Google Flow Sahne Bağlantısı • Temiz Ses Hattı
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 px-3 py-1.5 rounded-full font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              YouTube COPPA: Çocuklara Özel
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6 text-xs">
        <section className="rounded-3xl bg-slate-900 border border-sky-400/25 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-black text-white">
                Agent 1: Karakter Tasarım Agentı (3D Animasyon Karakterleri)
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleRunCharacterVisualAgent()}
              disabled={generatingCharAgent}
              className="inline-flex items-center gap-1.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold px-4 py-2 rounded-xl transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>
                {generatingCharAgent
                  ? "Karakterler Üretiliyor..."
                  : "3D Karakter Görsellerini Üret"}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.values(STUDIO_CHARACTERS).map((char) => {
              const key = char.name === "Çınar" ? "cinar" : "pitircik";
              const asset = characterAssets[key];

              return (
                <div
                  key={char.key}
                  className="rounded-2xl bg-slate-950 border border-white/10 p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {asset.imageUrl ? (
                      <img
                        src={asset.imageUrl}
                        alt={`${char.name} 3D görseli`}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 border border-sky-400/40"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-xl bg-slate-900 border border-white/10 text-sky-300 flex items-center justify-center shrink-0">
                        <Users className="w-7 h-7" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-black text-white">
                          {char.name}
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                          {char.role}
                        </span>
                      </div>
                      <p className="text-slate-400 leading-relaxed">
                        {asset.promptSummary}
                      </p>
                      <p className="text-[11px] text-sky-300">
                        Ses Tonu: {char.voiceToneTr}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRunCharacterVisualAgent(key)}
                    disabled={generatingCharAgent}
                    className="shrink-0 bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold px-3 py-1.5 rounded-lg text-[11px] transition"
                  >
                    Yeniden Üret
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <form
          onSubmit={handleGenerateEpisode}
          className="rounded-3xl bg-slate-900 border border-white/10 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-extrabold text-xs">
              <Sparkles className="w-4 h-4" />
              <span>Agent 2: 8 Dakikalık (480 sn) 3D Macera Senaryosu</span>
            </span>
            <span className="text-[11px] text-slate-400">
              Senaryo → 1. Ses → 2. AI 3D Video / Flow Medya → 3. 3D Film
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
                Bölüm Konusu (6–9 Yaş)
              </label>
              <input
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Örn: Arılar Neden Çiçeklerden Vazgeçmez?"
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
                  : "8 Dakikalık Bölümü Üret"}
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
                      : "1. Seslendirme (TTS)"}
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
                      ? "AI Sahneler Üretiliyor..."
                      : "2. AI 3D Video Üret"}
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
                      : "YouTube Taslak (COPPA)"}
                  </span>
                </button>

                <select
                  value={durationMode}
                  onChange={(e) =>
                    setDurationMode(e.target.value as VideoDurationMode)
                  }
                  className="bg-slate-950 border border-white/15 rounded-xl px-3 py-2.5 text-white font-bold outline-none"
                >
                  <option value="FULL_8M">Tam Süre: 8 Dakika (480 sn)</option>
                  <option value="FAST_PREVIEW">Hızlı Önizleme (30 sn)</option>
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
                    <span>3. 3D Filmi Oluştur</span>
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
                  <span>JSON + Flow Paket</span>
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
                    Oluşturulan 3D Animasyon Filmi ve Altyazı Çıktısı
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
                        <span>Videoyu İndir (.{exportedVideoExt.toUpperCase()})</span>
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
              {visibleScenes.map((sc) => {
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
                const flowPrompt = buildGoogleFlowPrompt(sc, theme);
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
                      <span className="text-[11px] font-bold text-sky-300">
                        Konuşan: {sc.speaker}
                      </span>
                    </div>

                    <p className="text-[11px] font-extrabold text-emerald-300">
                      Ekran Kavramı: {localizedConcept}
                    </p>

                    <p className="text-slate-100 leading-relaxed">
                      {localizedText}
                    </p>

                    {audioMeta && (
                      <div className="rounded-xl bg-sky-950/50 border border-sky-400/25 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between text-sky-200 font-bold">
                          <span>
                            Ses Durumu: {audioMeta.tts_status} • Tahmini
                            Konuşma: {audioMeta.estimated_speech_sec} sn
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
                            Sahne Durumu: {renderMeta.render_status} (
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
                            alt={`Sahne #${sc.scene_number} önizleme`}
                            className="w-full h-44 object-cover rounded-lg border border-white/10"
                          />
                        ) : null}
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-950 border border-white/10 p-2.5 space-y-2 text-[11px] text-slate-400">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-amber-300">
                          Google Flow Sahne Promptu
                        </strong>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyFlowPrompt(sc)}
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
                            : "Bu Sahneyi AI Video Üret"}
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
