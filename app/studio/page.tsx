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

function speakSceneDialogue(text: string, lang: StudioLang, speaker: "Çınar" | "Pıtırcık") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const langMap: Record<StudioLang, string> = {
      tr: "tr-TR",
      en: "en-US",
      de: "de-DE",
      ar: "ar-SA",
    };
    utter.lang = langMap[lang] || "tr-TR";
    utter.pitch = speaker === "Çınar" ? 1.25 : 1.45;
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ses sentezi desteklenmiyorsa sessiz geç
  }
}

function drawCartoonWorldScene(params: {
  ctx: CanvasRenderingContext2D;
  sc: StudioSceneItem;
  sceneIndex: number;
  totalScenes: number;
  elapsedSec: number;
  sceneElapsedSec: number;
  theme: StudioTheme;
  customImage?: HTMLImageElement;
}) {
  const {
    ctx,
    sc,
    sceneIndex,
    totalScenes,
    elapsedSec,
    sceneElapsedSec,
    theme,
    customImage,
  } = params;

  const w = 1280;
  const h = 720;
  const panX = Math.sin(elapsedSec * 0.9 + sceneIndex) * 24;

  // 1. Gökyüzü ve Atmosfer (Çizgi Film Gradyanı)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  if (theme === "Doğa & Hayvanlar") {
    sky.addColorStop(0, "#38bdf8");
    sky.addColorStop(0.6, "#bae6fd");
    sky.addColorStop(1, "#fef9c3");
  } else if (theme === "Bilim & Uzay") {
    sky.addColorStop(0, "#090d16");
    sky.addColorStop(0.55, "#1e1b4b");
    sky.addColorStop(1, "#312e81");
  } else {
    sky.addColorStop(0, "#f59e0b");
    sky.addColorStop(0.6, "#fde68a");
    sky.addColorStop(1, "#fef3c7");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Güneş / Gezegen / Atölye Işığı
  if (theme === "Bilim & Uzay") {
    for (let s = 0; s < 36; s++) {
      const sx = ((s * 97 + elapsedSec * 12) % (w - 40)) + 20;
      const sy = ((s * 53) % 420) + 20;
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(elapsedSec * 3 + s));
      ctx.fillStyle = `rgba(255,255,255,${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (s % 3) + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    const planetX = 1020 + panX * 0.5;
    const planetY = 175 + Math.sin(elapsedSec * 1.5) * 10;
    ctx.fillStyle = "#fb923c";
    ctx.beginPath();
    ctx.arc(planetX, planetY, 72, 0, Math.PI * 2);
    ctx.fill();

    // Satürn halkası
    ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(planetX, planetY, 118, 24, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const sunX = 1060 + panX * 0.4;
    const sunY = 135;
    const pulse = 1 + Math.sin(elapsedSec * 3) * 0.06;

    ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 96 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Kabarık Bulutlar
  const drawCloud = (cx: number, cy: number, scale: number) => {
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.arc(cx, cy, 28 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 24 * scale, cy - 8 * scale, 34 * scale, 0, Math.PI * 2);
    ctx.arc(cx + 52 * scale, cy, 26 * scale, 0, Math.PI * 2);
    ctx.fill();
  };

  if (theme !== "Bilim & Uzay") {
    drawCloud(((160 + elapsedSec * 18) % (w + 160)) - 80, 125, 1.1);
    drawCloud(((620 + elapsedSec * 12) % (w + 160)) - 80, 175, 0.85);
  }

  // Uzak Tepeler / Manzara
  ctx.fillStyle =
    theme === "Doğa & Hayvanlar"
      ? "#22c55e"
      : theme === "Bilim & Uzay"
      ? "#1e293b"
      : "#d97706";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(340 + panX, 370, 680 + panX, 465);
  ctx.quadraticCurveTo(1000 + panX, 385, 1280, 465);
  ctx.lineTo(1280, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Ön Zemin / Çayır
  ctx.fillStyle =
    theme === "Doğa & Hayvanlar"
      ? "#15803d"
      : theme === "Bilim & Uzay"
      ? "#0f172a"
      : "#92400e";
  ctx.fillRect(0, 485, w, h - 485);

  // Doğa temasında sallanan çiçekler ve uçan minik arı
  if (theme === "Doğa & Hayvanlar") {
    const flowerPositions = [150, 310, 890, 1080];
    flowerPositions.forEach((fx, idx) => {
      const sway = Math.sin(elapsedSec * 3.5 + idx) * 8;
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(fx, 560);
      ctx.quadraticCurveTo(fx + sway, 520, fx + sway * 1.4, 490);
      ctx.stroke();

      const petX = fx + sway * 1.4;
      const petY = 486;
      ctx.fillStyle = idx % 2 === 0 ? "#f43f5e" : "#fb923c";
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5 + elapsedSec * 0.8;
        ctx.beginPath();
        ctx.arc(petX + Math.cos(ang) * 11, petY + Math.sin(ang) * 11, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(petX, petY, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Uçan sevimli arı
    const beeX = 640 + Math.cos(elapsedSec * 2.4) * 260;
    const beeY = 310 + Math.sin(elapsedSec * 4.2) * 55;
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.ellipse(beeX, beeY, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(beeX - 8, beeY - 13, 5, 26);
    ctx.fillRect(beeX + 3, beeY - 13, 5, 26);
    const wingLift = Math.sin(elapsedSec * 28) * 8;
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.ellipse(beeX - 2, beeY - 18 + wingLift, 11, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Üretilmiş özel sahne görseli varsa orta sahneye yerleştir
  if (customImage) {
    const scale = 1 + Math.sin(elapsedSec * 2) * 0.025;
    const iw = 240 * scale;
    const ih = 240 * scale;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(520, 210, iw, ih, 24);
    ctx.clip();
    ctx.drawImage(customImage, 520, 210, iw, ih);
    ctx.restore();
  }

  // 2. Karakter Çınar (Sol Taraf - 8 Yaş Çocuk Kaşif)
  const cinarSpeaking = sc.speaker === "Çınar";
  const cinarWalk = Math.sin(elapsedSec * (cinarSpeaking ? 7 : 3.5)) * 10;
  const cinarHop = Math.abs(Math.sin(elapsedSec * (cinarSpeaking ? 6 : 2.5))) * (cinarSpeaking ? 16 : 5);
  const cx = 360 + panX * 0.6;
  const cy = 465 - cinarHop;

  // Gölge
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(cx, 565, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bacaklar (yürüme animasyonu)
  ctx.strokeStyle = "#1e3a8a";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 52);
  ctx.lineTo(cx - 18 + cinarWalk, 556);
  ctx.moveTo(cx + 16, cy + 52);
  ctx.lineTo(cx + 18 - cinarWalk, 556);
  ctx.stroke();

  // Sırt çantası
  ctx.fillStyle = "#ea580c";
  ctx.beginPath();
  ctx.roundRect(cx - 48, cy + 4, 24, 46, 8);
  ctx.fill();

  // Gövde (kaşif yeleği)
  ctx.fillStyle = "#2563eb";
  ctx.beginPath();
  ctx.roundRect(cx - 34, cy, 68, 58, 16);
  ctx.fill();

  // Kollar (konuşurken el hareketi)
  const leftArmY = cy + 16 + Math.sin(elapsedSec * (cinarSpeaking ? 11 : 3)) * 14;
  const rightArmY = cy + 16 - Math.sin(elapsedSec * (cinarSpeaking ? 11 : 3)) * 14;
  ctx.strokeStyle = "#fdba74";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy + 14);
  ctx.lineTo(cx - 64, leftArmY);
  ctx.moveTo(cx + 34, cy + 14);
  ctx.lineTo(cx + 64, rightArmY);
  ctx.stroke();

  // Kafa & Kıvırcık Saç
  ctx.fillStyle = "#78350f";
  for (let curl = 0; curl < 7; curl++) {
    const ca = Math.PI + (curl / 6) * Math.PI;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ca) * 34, cy - 32 + Math.sin(ca) * 24, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#fed7aa";
  ctx.beginPath();
  ctx.arc(cx, cy - 26, 36, 0, Math.PI * 2);
  ctx.fill();

  // Gözler ve gülümseme
  const blink = Math.sin(elapsedSec * 1.8) > 0.96;
  ctx.fillStyle = "#0f172a";
  if (blink) {
    ctx.fillRect(cx - 17, cy - 30, 10, 3);
    ctx.fillRect(cx + 7, cy - 30, 10, 3);
  } else {
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 30, 6, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy - 30, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx - 14, cy - 32, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 10, cy - 32, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const mouthH = cinarSpeaking ? 4 + Math.abs(Math.sin(elapsedSec * 14)) * 7 : 3;
  ctx.fillStyle = "#e11d48";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 10, 10, mouthH, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Karakter Pıtırcık (Sağ Taraf - Sevimli 3D Keşif Dostu)
  const pitSpeaking = sc.speaker === "Pıtırcık";
  const pitFloat = Math.sin(elapsedSec * (pitSpeaking ? 7.5 : 4)) * (pitSpeaking ? 18 : 10);
  const px = 840 + panX * 0.6;
  const py = 420 + pitFloat;

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath();
  ctx.ellipse(px, 565, 44, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anten
  const antTilt = Math.sin(elapsedSec * 6) * 10;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px, py - 46);
  ctx.quadraticCurveTo(px + antTilt * 0.5, py - 72, px + antTilt, py - 84);
  ctx.stroke();

  ctx.fillStyle = pitSpeaking ? "#fbbf24" : "#38bdf8";
  ctx.beginPath();
  ctx.arc(px + antTilt, py - 88, 10, 0, Math.PI * 2);
  ctx.fill();

  // Yuvarlak gövde
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(px, py, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Ekran yüzü
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(px - 30, py - 24, 60, 44, 14);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(px - 13, py - 4, 7, 0, Math.PI * 2);
  ctx.arc(px + 13, py - 4, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (pitSpeaking) {
    ctx.arc(px, py + 9, 11, 0, Math.PI * 2);
  } else {
    ctx.arc(px, py + 7, 11, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  // 4. Üstte Sade Bölüm Başlığı ve Altta İnce Altyazı Şeridi (Yazılar sahneyi boğmadan)
  ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
  ctx.fillRect(0, 0, w, 46);
  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(
    `${sc.act_name}  •  Sahne ${sc.scene_number}/${totalScenes}  •  ${Math.floor(
      elapsedSec
    )} sn`,
    24,
    29
  );

  // Altta ince altyazı bandı
  const words = sc.dialogue_tr ? sc.dialogue_tr.split(/\s+/) : [];
  const visibleWordCount = Math.max(
    1,
    Math.min(words.length, Math.floor((sceneElapsedSec / Math.max(1, sc.duration_sec)) * words.length * 1.4))
  );
  const subtitleText = words.slice(0, visibleWordCount).join(" ") || sc.on_screen_concept_tr;

  ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
  ctx.fillRect(140, 622, 1000, 68);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${sc.speaker}: ${subtitleText.slice(0, 92)}`, w / 2, 663);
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
        `${data.totalScenesSynthesized} sahne için (${previewLang.toUpperCase()}) seslendirme zamanlaması hazırlandı (Tahmini konuşma süresi: ${data.totalEstimatedSpeechSec} sn).`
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
          ? `Sahne #${targetSceneNumber} için 3D Pixar render paketi güncellendi.`
          : `${data.totalScenesRendered} sahne için 3D Pixar render paketi hazırlandı.`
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
    setVideoProgressText("Çizgi film sahneleri, sesler ve SRT hazırlanıyor...");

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

      const manifestData = await manifestRes.json();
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
            // Görsel yoksa çizgi film sahnesiyle devam et
          }
        }
      }

      const canvasStream = canvas.captureStream(24);
      const { mimeType, ext } = pickBestVideoMimeType();
      const recorder = mimeType
        ? new MediaRecorder(canvasStream, {
            mimeType,
            videoBitsPerSecond: 2_500_000,
          })
        : new MediaRecorder(canvasStream, { videoBitsPerSecond: 2_500_000 });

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

        // Seslendirme (varsa gerçek ses dosyası, yoksa tarayıcı konuşma sentezi)
        if (voiceEnabled) {
          const audioDataUrl = audioByScene[sc.scene_number]?.audio_url;
          if (audioDataUrl && audioDataUrl.startsWith("data:audio/")) {
            try {
              const audioEl = new Audio(audioDataUrl);
              await audioEl.play();
            } catch {
              speakSceneDialogue(dialogue, previewLang, sc.speaker);
            }
          } else {
            speakSceneDialogue(dialogue, previewLang, sc.speaker);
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

          drawCartoonWorldScene({
            ctx,
            sc,
            sceneIndex: i,
            totalScenes: scenes.length,
            elapsedSec: elapsedSec + sceneElapsed,
            sceneElapsedSec: sceneElapsed,
            theme,
            customImage: loadedImages[sc.scene_number],
          });

          setVideoProgressText(
            `${
              durationMode === "FULL_8M" ? "8 Dakika Çizgi Film" : "Hızlı 24sn Önizleme"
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
        `${episodeCode} için ${scenes.length} sahnelik çizgi film (${Math.round(
          elapsedSec
        )} sn) ve SRT altyazısı oluşturuldu.`
      );
    } catch {
      setErrorMsg("Çizgi film oluşturma sırasında bir hata oluştu.");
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
                3D Çocuk Animasyon Stüdyosu (6–9 Yaş)
              </h1>
              <p className="text-[11px] text-slate-400">
                8 AI Agent Hattı • 3D Pixar Tarzı • Önce Türkçe, Sonra Çok Dilli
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
                  Ses Tonu: {char.voiceToneTr}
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
                8 Dakikalık (480 sn) Bölüm Senaryo & Sahne Agentlarını Çalıştır
              </span>
            </span>
            <span className="text-[11px] text-slate-400">
              Curriculum → Script → Visual Director → Localization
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
                    <span>Çizgi Filmi Oluştur</span>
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
                    Oluşturulan Çizgi Film ve Altyazı Çıktısı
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
