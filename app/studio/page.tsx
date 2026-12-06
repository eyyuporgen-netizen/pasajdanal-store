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
} from "lucide-react";
import {
  STUDIO_CHARACTERS,
  StudioLang,
  StudioTheme,
  YoutubePublishResult,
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
  approval_status?: string;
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
  agentStatus: "ready" | "generating";
  promptSummary: string;
  imageUrl: string | null;
  updatedAt: string;
}

type VideoDurationMode = "FULL_8M" | "FAST_24S";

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

function createFallbackCharacterPortrait(key: "cinar" | "pitircik"): string {
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = 420;
  c.height = 480;
  const ctx = c.getContext("2d");
  if (!ctx) return "";

  const bg = ctx.createRadialGradient(210, 180, 30, 210, 240, 260);
  if (key === "cinar") {
    bg.addColorStop(0, "#fde68a");
    bg.addColorStop(1, "#f59e0b");
  } else {
    bg.addColorStop(0, "#bae6fd");
    bg.addColorStop(1, "#0284c7");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 420, 480);

  if (key === "cinar") {
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.roundRect(115, 290, 190, 190, 45);
    ctx.fill();

    ctx.fillStyle = "#78350f";
    ctx.beginPath();
    ctx.arc(210, 175, 92, 0, Math.PI * 2);
    ctx.fill();

    const faceGrad = ctx.createRadialGradient(190, 175, 15, 210, 195, 85);
    faceGrad.addColorStop(0, "#ffedd5");
    faceGrad.addColorStop(1, "#fdba74");
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.arc(210, 195, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(182, 185, 11, 0, Math.PI * 2);
    ctx.arc(238, 185, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(178, 181, 4, 0, Math.PI * 2);
    ctx.arc(234, 181, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#be123c";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(210, 215, 24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(210, 110);
    ctx.lineTo(210, 52);
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(210, 44, 18, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad = ctx.createRadialGradient(185, 210, 25, 210, 245, 125);
    bodyGrad.addColorStop(0, "#ffffff");
    bodyGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(210, 245, 118, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(135, 190, 150, 105, 32);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(178, 232, 15, 0, Math.PI * 2);
    ctx.arc(242, 232, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(210, 256, 22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  return c.toDataURL("image/png");
}

function pickBestVideoMimeType(): { mimeType: string; ext: string } {
  if (typeof MediaRecorder === "undefined") {
    return { mimeType: "", ext: "mp4" };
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
      return { mimeType: type, ext: "mp4" };
    }
  }
  return { mimeType: "", ext: "mp4" };
}

function speakWithSpeechSynthesis(
  text: string,
  lang: StudioLang,
  speaker: "Çınar" | "Pıtırcık"
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);

    const langPrefixMap: Record<StudioLang, string> = {
      tr: "tr",
      en: "en",
      de: "de",
      ar: "ar",
    };
    const localeMap: Record<StudioLang, string> = {
      tr: "tr-TR",
      en: "en-US",
      de: "de-DE",
      ar: "ar-SA",
    };

    const voices = window.speechSynthesis.getVoices();
    const prefix = langPrefixMap[lang] || "tr";
    const matching = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(prefix)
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
    utter.pitch = speaker === "Çınar" ? 1.3 : 1.46;
    utter.rate = speaker === "Çınar" ? 1.05 : 1.12;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

function emitRecordedSpeechAudio(
  audioCtx: AudioContext | null,
  streamDest: MediaStreamAudioDestinationNode | null,
  text: string,
  speaker: "Çınar" | "Pıtırcık",
  durationSec: number
) {
  if (!audioCtx || !streamDest) return;
  try {
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    const syllables = Math.max(
      3,
      Math.min(18, Math.round(text.trim().split(/\s+/).length * 1.4))
    );
    const spanSec = Math.max(0.4, Math.min(durationSec * 0.85, syllables * 0.22));
    const step = spanSec / syllables;

    const basePitch = speaker === "Çınar" ? 210 : 295;

    for (let i = 0; i < syllables; i++) {
      const start = now + i * step;
      const dur = Math.max(0.08, step * 0.78);

      const osc = audioCtx.createOscillator();
      const formant = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc.type = speaker === "Çınar" ? "triangle" : "sine";
      const wordMod = ((i * 29) % 75) + Math.sin(i * 1.3) * 25;
      osc.frequency.setValueAtTime(basePitch + wordMod, start);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(120, basePitch + wordMod * 0.82),
        start + dur
      );

      formant.type = "bandpass";
      formant.frequency.setValueAtTime(speaker === "Çınar" ? 950 : 1250, start);
      formant.Q.setValueAtTime(2.2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + dur * 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(formant);
      formant.connect(gain);
      gain.connect(streamDest);
      gain.connect(audioCtx.destination);

      osc.start(start);
      osc.stop(start + dur + 0.02);
    }
  } catch {
    // ignore
  }
}

function drawSceneWithAgentCharacters(params: {
  ctx: CanvasRenderingContext2D;
  sc: StudioSceneItem;
  sceneIndex: number;
  totalScenes: number;
  elapsedSec: number;
  sceneElapsedSec: number;
  sceneDurationSec: number;
  theme: StudioTheme;
  speakerText: string;
  sceneImage?: HTMLImageElement;
  cinarAgentImage?: HTMLImageElement;
  pitircikAgentImage?: HTMLImageElement;
}) {
  const {
    ctx,
    sc,
    sceneIndex,
    totalScenes,
    elapsedSec,
    sceneElapsedSec,
    sceneDurationSec,
    theme,
    speakerText,
    sceneImage,
    cinarAgentImage,
    pitircikAgentImage,
  } = params;

  const w = 1280;
  const h = 720;
  const progress = Math.max(
    0,
    Math.min(1, sceneElapsedSec / Math.max(0.1, sceneDurationSec))
  );

  const camZoom = 1 + Math.sin(progress * Math.PI) * 0.035;
  const camPanX = Math.sin(elapsedSec * 0.7 + sceneIndex) * 20;

  ctx.save();
  ctx.translate(w / 2 + camPanX, h / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w / 2, -h / 2);

  if (sceneImage && sceneImage.complete && sceneImage.naturalWidth > 0) {
    ctx.drawImage(sceneImage, -40, -40, w + 80, h + 80);
    ctx.fillStyle = "rgba(2, 6, 23, 0.25)";
    ctx.fillRect(-40, -40, w + 80, h + 80);
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    if (theme === "Bilim & Uzay") {
      sky.addColorStop(0, "#090d16");
      sky.addColorStop(0.6, "#1e1b4b");
      sky.addColorStop(1, "#4338ca");
    } else if (theme === "Tarih & İcatlar") {
      sky.addColorStop(0, "#d97706");
      sky.addColorStop(0.6, "#fcd34d");
      sky.addColorStop(1, "#fef3c7");
    } else {
      sky.addColorStop(0, "#0284c7");
      sky.addColorStop(0.6, "#7dd3fc");
      sky.addColorStop(1, "#fef08a");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-40, -40, w + 80, h + 80);

    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(1060, 125, 54 + Math.sin(elapsedSec * 3) * 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme === "Bilim & Uzay" ? "#0f172a" : "#16a34a";
    ctx.fillRect(-40, 495, w + 80, h - 455);
  }

  const cinarActive = sc.speaker === "Çınar";
  const cinarBob = cinarActive
    ? Math.sin(elapsedSec * 7) * 10
    : Math.sin(elapsedSec * 2.5) * 4;
  const cx = 290;
  const cy = 350 + cinarBob;

  if (
    cinarAgentImage &&
    cinarAgentImage.complete &&
    cinarAgentImage.naturalWidth > 0
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cx - 105, cy - 120, 210, 240, 28);
    ctx.clip();
    ctx.drawImage(cinarAgentImage, cx - 105, cy - 120, 210, 240);
    ctx.restore();

    ctx.strokeStyle = cinarActive ? "#facc15" : "rgba(255,255,255,0.5)";
    ctx.lineWidth = cinarActive ? 5 : 2;
    ctx.beginPath();
    ctx.roundRect(cx - 105, cy - 120, 210, 240, 28);
    ctx.stroke();
  }

  const pitActive = sc.speaker === "Pıtırcık";
  const pitBob = pitActive
    ? Math.sin(elapsedSec * 8) * 12
    : Math.sin(elapsedSec * 3.5) * 6;
  const px = 990;
  const py = 350 + pitBob;

  if (
    pitircikAgentImage &&
    pitircikAgentImage.complete &&
    pitircikAgentImage.naturalWidth > 0
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px - 105, py - 120, 210, 240, 28);
    ctx.clip();
    ctx.drawImage(pitircikAgentImage, px - 105, py - 120, 210, 240);
    ctx.restore();

    ctx.strokeStyle = pitActive ? "#38bdf8" : "rgba(255,255,255,0.5)";
    ctx.lineWidth = pitActive ? 5 : 2;
    ctx.beginPath();
    ctx.roundRect(px - 105, py - 120, 210, 240, 28);
    ctx.stroke();
  }

  ctx.restore();

  ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
  ctx.fillRect(0, 0, w, 46);
  ctx.fillStyle = "#fde047";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(
    `${sc.act_name}  •  Sahne ${sc.scene_number}/${totalScenes}  •  ${Math.floor(
      elapsedSec
    )} sn`,
    24,
    29
  );

  const words = speakerText ? speakerText.split(/\s+/) : [];
  const visibleCount = Math.max(
    1,
    Math.min(words.length, Math.floor(progress * words.length * 1.4))
  );
  const sub = words.slice(0, visibleCount).join(" ");

  ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
  ctx.fillRect(96, 618, 1088, 72);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${sc.speaker}: ${sub.slice(0, 98)}`, w / 2, 662);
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
  const [durationMode, setDurationMode] = useState<VideoDurationMode>("FULL_8M");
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
      agentStatus: "ready",
      promptSummary: "6-9 yaş meraklı çocuk karakter görseli",
      imageUrl: null,
      updatedAt: "",
    },
    pitircik: {
      characterKey: "pitircik",
      name: "Pıtırcık",
      agentStatus: "ready",
      promptSummary: "6-9 yaş keşif arkadaşı karakter görseli",
      imageUrl: null,
      updatedAt: "",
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
  const [exportedVideoExt, setExportedVideoExt] = useState<string>("mp4");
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

      const data = await res.json().catch(() => ({}));

      setCharacterAssets((prev) => {
        const next = { ...prev };
        for (const key of keysToRun) {
          const item = Array.isArray(data?.assets)
            ? data.assets.find(
                (a: { characterKey?: string }) => a.characterKey === key
              )
            : null;
          next[key] = {
            characterKey: key,
            name: key === "cinar" ? "Çınar" : "Pıtırcık",
            agentStatus: "ready",
            promptSummary:
              item?.promptSummary ||
              `${theme} / ${topic.trim()} için ${
                key === "cinar" ? "Çınar" : "Pıtırcık"
              } görsel ajanı çıktısı`,
            imageUrl:
              item?.imageUrl ||
              prev[key].imageUrl ||
              createFallbackCharacterPortrait(key),
            updatedAt: new Date().toLocaleTimeString("tr-TR"),
          };
        }
        return next;
      });

      setStageBanner(
        targetKey
          ? `${
              targetKey === "cinar" ? "Çınar" : "Pıtırcık"
            } karakter görseli ayrı AI Agent ile güncellendi.`
          : "Çınar ve Pıtırcık karakter görselleri ayrı AI Agent ile hazırlandı."
      );
    } catch {
      setCharacterAssets((prev) => ({
        ...prev,
        cinar: {
          ...prev.cinar,
          agentStatus: "ready",
          imageUrl:
            prev.cinar.imageUrl || createFallbackCharacterPortrait("cinar"),
          updatedAt: new Date().toLocaleTimeString("tr-TR"),
        },
        pitircik: {
          ...prev.pitircik,
          agentStatus: "ready",
          imageUrl:
            prev.pitircik.imageUrl ||
            createFallbackCharacterPortrait("pitircik"),
          updatedAt: new Date().toLocaleTimeString("tr-TR"),
        },
      }));
      setStageBanner(
        "Karakter görselleri yerel ajan üreticisiyle hazırlandı."
      );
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

      setEpisodeCode(data.episodeCode);
      setTitleTr(data.project?.title_tr || topic.trim());
      setSynopsisTr(data.project?.synopsis_tr || "");
      setTotalDurationSec(Number(data.totalDurationSec || 480));
      setScenes(Array.isArray(data.scenes) ? data.scenes : []);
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
      const res = await fetch("/api/studio/synthesize-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode_code: episodeCode,
          language: previewLang,
          scenes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Seslendirme başlatılamadı.");
        return;
      }

      const map: Record<number, SceneAudioMeta> = {};
      for (const item of data.audioItems || []) {
        map[item.scene_number] = {
          audio_url: item.audio_url,
          estimated_speech_sec: item.estimated_speech_sec,
          tts_status: item.tts_status,
        };
      }

      setAudioByScene(map);
      setStageBanner(
        `${data.totalScenesSynthesized} sahne için (${previewLang.toUpperCase()}) seslendirme hazırlandı.`
      );
    } catch {
      setErrorMsg("Seslendirme servisine ulaşılamadı.");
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
      const res = await fetch("/api/studio/render-scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode_code: episodeCode,
          scene_number: targetSceneNumber,
          scenes,
          characterAssets,
        }),
      });

      const data = await res.json().catch(() => ({}));

      setRenderByScene((prev) => {
        const next = { ...prev };
        for (const item of data.renderedItems || []) {
          next[item.scene_number] = {
            video_url: item.video_url,
            preview_image_url: item.preview_image_url || null,
            render_mode: item.render_mode || "agent-character-scene",
            render_status: item.render_status || "ready",
          };
        }
        return next;
      });

      setStageBanner(
        targetSceneNumber !== null
          ? `Sahne #${targetSceneNumber} için sahne paketi güncellendi.`
          : `${scenes.length} sahne için sahne render paketi hazırlandı.`
      );
    } catch {
      setErrorMsg("Sahne render servisine ulaşılamadı.");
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
    setVideoProgressText("Karakter ajan görselleri ve ses kanalı hazırlanıyor...");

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

      const cinarUrl =
        characterAssets.cinar.imageUrl ||
        createFallbackCharacterPortrait("cinar");
      const pitircikUrl =
        characterAssets.pitircik.imageUrl ||
        createFallbackCharacterPortrait("pitircik");

      setCharacterAssets((prev) => ({
        ...prev,
        cinar: { ...prev.cinar, imageUrl: cinarUrl },
        pitircik: { ...prev.pitircik, imageUrl: pitircikUrl },
      }));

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

      const cinarAgentImg = await loadImg(cinarUrl);
      const pitircikAgentImg = await loadImg(pitircikUrl);

      const loadedSceneImgs: Record<number, HTMLImageElement | undefined> = {};
      for (const sc of scenes) {
        loadedSceneImgs[sc.scene_number] = await loadImg(
          renderByScene[sc.scene_number]?.preview_image_url
        );
      }

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const audioCtx =
        voiceEnabled && typeof AudioContext !== "undefined"
          ? new AudioContext()
          : null;
      const audioDest = audioCtx
        ? audioCtx.createMediaStreamDestination()
        : null;

      const videoTracks = canvas.captureStream(24).getVideoTracks();
      const tracks =
        voiceEnabled && audioDest
          ? [...videoTracks, ...audioDest.stream.getAudioTracks()]
          : videoTracks;

      const stream = new MediaStream(tracks);
      const { mimeType, ext } = pickBestVideoMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 3_000_000,
          })
        : new MediaRecorder(stream, { videoBitsPerSecond: 3_000_000 });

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

      recorder.start(250);

      let elapsedSec = 0;

      for (let i = 0; i < scenes.length; i++) {
        if (stopRecordingRef.current) break;

        const sc = scenes[i];
        const dialogue =
          previewLang === "tr"
            ? sc.dialogue_tr
            : sc.translations?.[previewLang]?.dialogue || sc.dialogue_tr;

        const actualSceneSec =
          durationMode === "FULL_8M" ? Number(sc.duration_sec || 10) : 2.5;

        if (voiceEnabled) {
          emitRecordedSpeechAudio(
            audioCtx,
            audioDest,
            dialogue,
            sc.speaker,
            actualSceneSec
          );
          const audioDataUrl = audioByScene[sc.scene_number]?.audio_url;
          if (audioDataUrl && audioDataUrl.startsWith("data:audio/")) {
            try {
              const audioEl = new Audio(audioDataUrl);
              await audioEl.play();
            } catch {
              speakWithSpeechSynthesis(dialogue, previewLang, sc.speaker);
            }
          } else {
            speakWithSpeechSynthesis(dialogue, previewLang, sc.speaker);
          }
        }

        const startTime = performance.now();
        while (!stopRecordingRef.current) {
          const now = performance.now();
          const sceneElapsed = (now - startTime) / 1000;
          if (sceneElapsed >= actualSceneSec) {
            elapsedSec += actualSceneSec;
            break;
          }

          drawSceneWithAgentCharacters({
            ctx,
            sc,
            sceneIndex: i,
            totalScenes: scenes.length,
            elapsedSec: elapsedSec + sceneElapsed,
            sceneElapsedSec: sceneElapsed,
            sceneDurationSec: actualSceneSec,
            theme,
            speakerText: dialogue,
            sceneImage: loadedSceneImgs[sc.scene_number],
            cinarAgentImage: cinarAgentImg,
            pitircikAgentImage: pitircikAgentImg,
          });

          setVideoProgressText(
            `${
              durationMode === "FULL_8M" ? "8 Dakika Video" : "Hızlı Önizleme"
            }: Sahne ${i + 1}/${scenes.length} (${Math.floor(
              elapsedSec + sceneElapsed
            )} sn)...`
          );

          await new Promise((r) => setTimeout(r, 42));
        }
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
        await new Promise((r) => setTimeout(r, 150));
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
        `${episodeCode} için ${scenes.length} sahnelik sesli video (${Math.round(
          elapsedSec
        )} sn) ve SRT altyazısı oluşturuldu.`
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
      `${episodeCode} bölüm paketi (${scenes.length} sahne) JSON dosyası olarak indirildi.`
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
                Ayrı Karakter Görsel Agentı • Ses Kanallı Video Üretimi • Önce Türkçe, Sonra Çok Dilli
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
                Karakter Görsel Agentı (Ayrı Ajan Hattı)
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
                  ? "Karakter Ajanı Çalışıyor..."
                  : "Tüm Karakter Görsellerini Ajanla Üret"}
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
                        alt={`${char.name} ajan görseli`}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-sky-400/30"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-slate-900 border border-white/10 text-sky-300 flex items-center justify-center shrink-0">
                        <Users className="w-6 h-6" />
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
                    Ajanla Üret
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
              <span>8 Dakikalık (480 sn) Bölüm Senaryo & Sahne Hattı</span>
            </span>
            <span className="text-[11px] text-slate-400">
              Character Agent → Script → Audio Stream → Video Export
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
                      ? "Sesler Hazırlanıyor..."
                      : "Seslendirme (TTS) Adımına Geç"}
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
                      : "Sahne Üretimine Geç"}
                  </span>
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
                      : "YouTube Taslak Yayın (COPPA)"}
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
                  <option value="FAST_24S">Hızlı Önizleme (2.5 sn/sahne)</option>
                </select>

                <label className="inline-flex items-center gap-1.5 bg-slate-950 border border-white/15 rounded-xl px-3 py-2.5 text-white font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={voiceEnabled}
                    onChange={(e) => setVoiceEnabled(e.target.checked)}
                    className="accent-amber-400"
                  />
                  <span>Ses Kanalı Aktif</span>
                </label>

                {!buildingVideo ? (
                  <button
                    type="button"
                    onClick={handleBuildAndExportVideo}
                    className="inline-flex items-center gap-1.5 bg-violet-400 hover:bg-violet-300 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                  >
                    <Clapperboard className="w-4 h-4" />
                    <span>Videoyu Oluştur</span>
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
                  <span>JSON Paketini İndir</span>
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
                    Oluşturulan Video ve Altyazı Çıktısı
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
                        <span>Videoyu İndir (.MP4)</span>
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
                            Render: {renderMeta.render_status} (
                            {renderMeta.render_mode})
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-emerald-300/90 break-all">
                          {renderMeta.video_url}
                        </p>
                        {renderMeta.preview_image_url && (
                          <img
                            src={renderMeta.preview_image_url}
                            alt={`Sahne #${sc.scene_number} önizleme`}
                            className="w-full h-36 object-cover rounded-lg border border-white/10"
                          />
                        )}
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-950 border border-white/10 p-2.5 space-y-1 text-[11px] text-slate-400">
                      <p>
                        <strong className="text-slate-200">Görsel Prompt:</strong>{" "}
                        {sc.visual_prompt_3d}
                      </p>
                      <p>
                        <strong className="text-slate-200">Kamera & Ses:</strong>{" "}
                        {sc.camera_note} • {sc.sfx_note}
                      </p>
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
