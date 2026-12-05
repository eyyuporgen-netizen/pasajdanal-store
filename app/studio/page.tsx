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

function speakAdventureDialogue(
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
    const matchingVoices = voices.filter((v) =>
      v.lang.toLowerCase().startsWith(prefix)
    );

    if (matchingVoices.length > 0) {
      utter.voice =
        speaker === "Çınar"
          ? matchingVoices[0]
          : matchingVoices.length > 1
          ? matchingVoices[1]
          : matchingVoices[0];
    }

    utter.lang = localeMap[lang] || "tr-TR";
    utter.pitch = speaker === "Çınar" ? 1.32 : 1.48;
    utter.rate = speaker === "Çınar" ? 1.06 : 1.12;
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

function draw3DAdventureBeeScene(params: {
  ctx: CanvasRenderingContext2D;
  sc: StudioSceneItem;
  sceneIndex: number;
  totalScenes: number;
  elapsedSec: number;
  sceneElapsedSec: number;
  sceneDurationSec: number;
  theme: StudioTheme;
  speakerText: string;
  customImage?: HTMLImageElement;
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
    customImage,
  } = params;

  const w = 1280;
  const h = 720;
  const progress = Math.max(
    0,
    Math.min(1, sceneElapsedSec / Math.max(0.1, sceneDurationSec))
  );

  // Macera boyunca sahneye göre hafif kamera kaydırma ve yakınlaşma
  const camZoom = 1 + Math.sin(progress * Math.PI) * 0.04;
  const camPanX = Math.sin(elapsedSec * 0.75 + sceneIndex * 0.9) * 28;

  ctx.save();
  ctx.translate(w / 2 + camPanX, h / 2);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-w / 2, -h / 2);

  // 1. Canlı 3D Gökyüzü ve Güneş Işınları
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.75);
  if (theme === "Bilim & Uzay") {
    sky.addColorStop(0, "#0f172a");
    sky.addColorStop(0.55, "#312e81");
    sky.addColorStop(1, "#6366f1");
  } else if (theme === "Tarih & İcatlar") {
    sky.addColorStop(0, "#f59e0b");
    sky.addColorStop(0.6, "#fde68a");
    sky.addColorStop(1, "#fef9c3");
  } else {
    sky.addColorStop(0, "#0ea5e9");
    sky.addColorStop(0.55, "#7dd3fc");
    sky.addColorStop(1, "#fef08a");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(-80, -80, w + 160, h + 160);

  // Parlak Güneş ve Huzmeler
  const sunX = 1040;
  const sunY = 125;
  const sunPulse = 1 + Math.sin(elapsedSec * 3) * 0.07;

  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(elapsedSec * 0.12);
  ctx.strokeStyle = "rgba(255, 250, 205, 0.28)";
  ctx.lineWidth = 6;
  for (let r = 0; r < 12; r++) {
    const ang = (r * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 70, Math.sin(ang) * 70);
    ctx.lineTo(Math.cos(ang) * 145, Math.sin(ang) * 145);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58 * sunPulse, 0, Math.PI * 2);
  ctx.fill();

  // Kabarık 3D Bulutlar
  const drawPuffyCloud = (cx: number, cy: number, s: number) => {
    ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
    ctx.beginPath();
    ctx.arc(cx, cy, 28 * s, 0, Math.PI * 2);
    ctx.arc(cx + 26 * s, cy - 10 * s, 36 * s, 0, Math.PI * 2);
    ctx.arc(cx + 56 * s, cy - 2 * s, 30 * s, 0, Math.PI * 2);
    ctx.arc(cx + 28 * s, cy + 12 * s, 26 * s, 0, Math.PI * 2);
    ctx.fill();
  };

  drawPuffyCloud(((180 + elapsedSec * 16) % (w + 180)) - 90, 120, 1.05);
  drawPuffyCloud(((650 + elapsedSec * 11) % (w + 180)) - 90, 165, 0.85);

  // 2. Arka Tepeler, Şelale ve Gizemli Vadi
  ctx.fillStyle = "#34d399";
  ctx.beginPath();
  ctx.moveTo(-80, 460);
  ctx.quadraticCurveTo(280, 345, 640, 445);
  ctx.quadraticCurveTo(980, 355, 1360, 450);
  ctx.lineTo(1360, 520);
  ctx.lineTo(-80, 520);
  ctx.closePath();
  ctx.fill();

  // Parlayan Şelale (Macera videosundaki şelale detayı)
  const fallGrad = ctx.createLinearGradient(0, 380, 0, 530);
  fallGrad.addColorStop(0, "#38bdf8");
  fallGrad.addColorStop(1, "#bae6fd");
  ctx.fillStyle = fallGrad;
  ctx.fillRect(930, 390, 68, 125);

  // Ön Çayır Zemin
  const groundGrad = ctx.createLinearGradient(0, 480, 0, h + 60);
  groundGrad.addColorStop(0, "#22c55e");
  groundGrad.addColorStop(1, "#15803d");
  ctx.fillStyle = groundGrad;
  ctx.fillRect(-80, 480, w + 160, h - 420);

  // Çiçekler ve Uçuşan Polen Parçacıkları
  const flowerCoords = [130, 260, 540, 740, 1080, 1190];
  flowerCoords.forEach((fx, idx) => {
    const sway = Math.sin(elapsedSec * 3.2 + idx * 1.1) * 9;
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(fx, 565);
    ctx.quadraticCurveTo(fx + sway, 520, fx + sway * 1.3, 485);
    ctx.stroke();

    const bx = fx + sway * 1.3;
    const by = 482;
    const petalColors = ["#fb7185", "#f472b6", "#c084fc", "#fb923c", "#facc15"];
    ctx.fillStyle = petalColors[idx % petalColors.length];
    for (let p = 0; p < 6; p++) {
      const ang = (p * Math.PI * 2) / 6 + elapsedSec * 0.5;
      ctx.beginPath();
      ctx.arc(bx + Math.cos(ang) * 12, by + Math.sin(ang) * 12, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sahneye özel üretilmiş görsel varsa merkez panoda canlı göster
  if (customImage && customImage.complete && customImage.naturalWidth > 0) {
    const bob = Math.sin(elapsedSec * 2.2) * 8;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(510, 165 + bob, 260, 185, 22);
    ctx.clip();
    ctx.drawImage(customImage, 510, 165 + bob, 260, 185);
    ctx.restore();

    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(510, 165 + bob, 260, 185, 22);
    ctx.stroke();
  }

  // 3. Sevimli Uçan Arı (Hikâyenin odak kahramanı: çiçekten çiçeğe polen taşıyor)
  const beeOrbitX = 640 + Math.cos(elapsedSec * 1.9 + sceneIndex) * 230;
  const beeOrbitY = 250 + Math.sin(elapsedSec * 3.4) * 48;
  const beeTilt = Math.cos(elapsedSec * 1.9 + sceneIndex) * 0.18;

  ctx.save();
  ctx.translate(beeOrbitX, beeOrbitY);
  ctx.rotate(beeTilt);

  // Kanatlar
  const wingFlap = Math.sin(elapsedSec * 32) * 10;
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.beginPath();
  ctx.ellipse(-4, -22 + wingFlap * 0.4, 15, 8, -0.5, 0, Math.PI * 2);
  ctx.ellipse(8, -22 - wingFlap * 0.4, 15, 8, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Arı gövdesi
  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-10, -17, 6, 34);
  ctx.fillRect(4, -17, 6, 34);

  // Gözler
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(16, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Karakter Çınar (Sol Taraf - 6-9 Yaş Macera Kaşifi)
  const cinarSpeaking = sc.speaker === "Çınar";
  const cinarHop =
    Math.abs(Math.sin(elapsedSec * (cinarSpeaking ? 6.5 : 3.2))) *
    (cinarSpeaking ? 15 : 6);
  const cinarStep = Math.sin(elapsedSec * (cinarSpeaking ? 7 : 3.5)) * 10;
  const cx = 340;
  const cy = 465 - cinarHop;

  // Gölge
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.beginPath();
  ctx.ellipse(cx, 566, 50, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bacaklar
  ctx.strokeStyle = "#1d4ed8";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 50);
  ctx.lineTo(cx - 17 + cinarStep, 558);
  ctx.moveTo(cx + 15, cy + 50);
  ctx.lineTo(cx + 17 - cinarStep, 558);
  ctx.stroke();

  // Gövde
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.roundRect(cx - 32, cy, 64, 56, 16);
  ctx.fill();

  // Kollar
  const armWave = Math.sin(elapsedSec * (cinarSpeaking ? 10 : 3)) * 14;
  ctx.strokeStyle = "#fed7aa";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy + 14);
  ctx.lineTo(cx - 60, cy + 16 + armWave);
  ctx.moveTo(cx + 32, cy + 14);
  ctx.lineTo(cx + 60, cy + 16 - armWave);
  ctx.stroke();

  // Kafa ve saç
  ctx.fillStyle = "#78350f";
  ctx.beginPath();
  ctx.arc(cx, cy - 34, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fed7aa";
  ctx.beginPath();
  ctx.arc(cx, cy - 24, 34, 0, Math.PI * 2);
  ctx.fill();

  // Gözler ve ağız
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(cx - 11, cy - 28, 5.5, 0, Math.PI * 2);
  ctx.arc(cx + 11, cy - 28, 5.5, 0, Math.PI * 2);
  ctx.fill();

  const mouthRadius = cinarSpeaking
    ? 4 + Math.abs(Math.sin(elapsedSec * 14)) * 6
    : 3;
  ctx.fillStyle = "#e11d48";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 9, 9, mouthRadius, 0, 0, Math.PI * 2);
  ctx.fill();

  // 5. Karakter Pıtırcık (Sağ Taraf - Parlayan Macera Dostu)
  const pitSpeaking = sc.speaker === "Pıtırcık";
  const pitFloat =
    Math.sin(elapsedSec * (pitSpeaking ? 7.5 : 4.2)) * (pitSpeaking ? 16 : 9);
  const px = 860;
  const py = 425 + pitFloat;

  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath();
  ctx.ellipse(px, 566, 42, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anten
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px, py - 44);
  ctx.lineTo(px + Math.sin(elapsedSec * 6) * 10, py - 82);
  ctx.stroke();

  ctx.fillStyle = pitSpeaking ? "#facc15" : "#38bdf8";
  ctx.beginPath();
  ctx.arc(px + Math.sin(elapsedSec * 6) * 10, py - 86, 10, 0, Math.PI * 2);
  ctx.fill();

  // Gövde
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(px, py, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Yüz ekranı
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(px - 28, py - 22, 56, 42, 14);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(px - 12, py - 3, 6.5, 0, Math.PI * 2);
  ctx.arc(px + 12, py - 3, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(px, py + 8, 10, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();

  // 6. Sade Üst Bilgi ve Alt Altyazı Şeridi
  ctx.fillStyle = "rgba(15, 23, 42, 0.58)";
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
  const visibleWords = Math.max(
    1,
    Math.min(words.length, Math.floor(progress * words.length * 1.4))
  );
  const subText = words.slice(0, visibleWords).join(" ");

  ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
  ctx.fillRect(96, 618, 1088, 72);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${sc.speaker}: ${subText.slice(0, 98)}`, w / 2, 662);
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
        `${data.totalScenesSynthesized} sahne için (${previewLang.toUpperCase()}) 6–9 yaş seslendirme profili hazırlandı.`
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
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "3D sahne üretimi başlatılamadı.");
        return;
      }

      setRenderByScene((prev) => {
        const next = { ...prev };
        for (const item of data.renderedItems || []) {
          next[item.scene_number] = {
            video_url: item.video_url,
            preview_image_url: item.preview_image_url,
            render_mode: item.render_mode,
            render_status: item.render_status,
          };
        }
        return next;
      });

      setStageBanner(
        targetSceneNumber !== null
          ? `Sahne #${targetSceneNumber} için 3D macera sahnesi güncellendi.`
          : `${data.totalScenesRendered} sahne için 3D macera sahneleri hazırlandı.`
      );
    } catch {
      setErrorMsg("3D sahne render servisine ulaşılamadı.");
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
    setVideoProgressText(
      "8 dakikalık 3D macera animasyonu ve seslendirme hazırlanıyor..."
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

      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const loadedImages: Record<number, HTMLImageElement> = {};
      for (const sc of scenes) {
        const previewUrl = renderByScene[sc.scene_number]?.preview_image_url;
        if (previewUrl) {
          try {
            const img = new Image();
            img.crossOrigin = "anonymous";
            await new Promise<void>((resImg) => {
              img.onload = () => {
                loadedImages[sc.scene_number] = img;
                resImg();
              };
              img.onerror = () => resImg();
              img.src = previewUrl;
            });
          } catch {
            // ignore
          }
        }
      }

      const stream = canvas.captureStream(24);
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

        if (voiceEnabled) {
          const audioDataUrl = audioByScene[sc.scene_number]?.audio_url;
          if (audioDataUrl && audioDataUrl.startsWith("data:audio/")) {
            try {
              const audioEl = new Audio(audioDataUrl);
              await audioEl.play();
            } catch {
              speakAdventureDialogue(dialogue, previewLang, sc.speaker);
            }
          } else {
            speakAdventureDialogue(dialogue, previewLang, sc.speaker);
          }
        }

        const actualSceneSec =
          durationMode === "FULL_8M" ? Number(sc.duration_sec || 10) : 0.5;

        const startTime = performance.now();
        while (!stopRecordingRef.current) {
          const now = performance.now();
          const sceneElapsed = (now - startTime) / 1000;
          if (sceneElapsed >= actualSceneSec) {
            elapsedSec += actualSceneSec;
            break;
          }

          draw3DAdventureBeeScene({
            ctx,
            sc,
            sceneIndex: i,
            totalScenes: scenes.length,
            elapsedSec: elapsedSec + sceneElapsed,
            sceneElapsedSec: sceneElapsed,
            sceneDurationSec: actualSceneSec,
            theme,
            speakerText: dialogue,
            customImage: loadedImages[sc.scene_number],
          });

          setVideoProgressText(
            `${
              durationMode === "FULL_8M"
                ? "8 Dakika Macera Animasyonu"
                : "Hızlı 24sn Önizleme"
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
      if (exportedVideoUrl) {
        URL.revokeObjectURL(exportedVideoUrl);
      }

      const url = URL.createObjectURL(blob);
      setExportedVideoExt(ext);
      setExportedVideoUrl(url);
      setStageBanner(
        `${episodeCode} için ${scenes.length} sahnelik 3D macera animasyonu (${Math.round(
          elapsedSec
        )} sn) ve SRT altyazısı oluşturuldu.`
      );
    } catch {
      setErrorMsg("Animasyon oluşturma sırasında bir hata oluştu.");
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
                3D Çocuk Macera Stüdyosu (6–9 Yaş)
              </h1>
              <p className="text-[11px] text-slate-400">
                8 AI Agent Hattı • Canlı 3D Macera Tarzı • Önce Türkçe, Sonra Çok Dilli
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
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.values(STUDIO_CHARACTERS).map((char) => (
            <div
              key={char.key}
              className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex items-start gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black text-white">{char.name}</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                    {char.role}
                  </span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  {char.visualAnchor}
                </p>
                <p className="text-[11px] text-sky-300">
                  6–9 Yaş Ses Tonu: {char.voiceToneTr}
                </p>
              </div>
            </div>
          ))}
        </section>

        <form
          onSubmit={handleGenerateEpisode}
          className="rounded-3xl bg-slate-900 border border-white/10 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-extrabold text-xs">
              <Sparkles className="w-4 h-4" />
              <span>
                8 Dakikalık (480 sn) 3D Macera Bölümü Üret
              </span>
            </span>
            <span className="text-[11px] text-slate-400">
              Curriculum → Script → 3D Adventure Director → Localization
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
                  ? "Agentlar Çalışıyor..."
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
                      ? "3D Sahneler Üretiliyor..."
                      : "3D Sahne Üretimine Geç"}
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
                  <option value="FAST_24S">Hızlı Önizleme: 24 sn</option>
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
                    <span>3D Macera Filmini Oluştur</span>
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
                    Oluşturulan 3D Macera Filmi ve Altyazı Çıktısı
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
                            3D Render: {renderMeta.render_status} (
                            {renderMeta.render_mode})
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-emerald-300/90 break-all">
                          {renderMeta.video_url}
                        </p>
                        {renderMeta.preview_image_url && (
                          <img
                            src={renderMeta.preview_image_url}
                            alt={`Sahne #${sc.scene_number} 3D önizleme`}
                            className="w-full h-36 object-cover rounded-lg border border-white/10"
                          />
                        )}
                      </div>
                    )}

                    <div className="rounded-xl bg-slate-950 border border-white/10 p-2.5 space-y-1 text-[11px] text-slate-400">
                      <p>
                        <strong className="text-slate-200">3D Prompt:</strong>{" "}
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
                            : "Bu Sahneyi 3D Üret"}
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
