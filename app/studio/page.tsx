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
  character_image_url?: string | null;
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

// 6-9 yaş gerçek çocuk karakter (Çınar) için gerçek fotoğraf havuzu
const REAL_CHILD_CHARACTER_POOL: string[] = [
  "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1596464716127-f2a82984de30?auto=format&fit=crop&w=600&q=85",
];

// Tema bazlı gerçek sahne fotoğraf havuzu
const REAL_SCENE_PHOTO_POOL: Record<StudioTheme, string[]> = {
  "Doğa & Hayvanlar": [
    "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1280&q=85",
  ],
  "Bilim & Uzay": [
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1280&q=85",
  ],
  "Tarih & İcatlar": [
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=1280&q=85",
    "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1280&q=85",
  ],
};

function getRealSceneImageUrl(
  theme: StudioTheme,
  sceneIndex: number,
  backendUrl?: string | null
): string {
  if (
    backendUrl &&
    (backendUrl.startsWith("http://") ||
      backendUrl.startsWith("https://") ||
      backendUrl.startsWith("data:image/"))
  ) {
    return backendUrl;
  }
  const pool =
    REAL_SCENE_PHOTO_POOL[theme] || REAL_SCENE_PHOTO_POOL["Doğa & Hayvanlar"];
  return pool[sceneIndex % pool.length];
}

function getRealChildCharacterUrl(
  sceneIndex: number,
  backendCharUrl?: string | null
): string {
  if (
    backendCharUrl &&
    (backendCharUrl.startsWith("http://") ||
      backendCharUrl.startsWith("https://") ||
      backendCharUrl.startsWith("data:image/"))
  ) {
    return backendCharUrl;
  }
  return REAL_CHILD_CHARACTER_POOL[sceneIndex % REAL_CHILD_CHARACTER_POOL.length];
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

function speakAgeAppropriateDialogue(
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
      if (speaker === "Çınar") {
        utter.voice = matchingVoices[0];
        utter.pitch = 1.34;
        utter.rate = 1.06;
      } else {
        utter.voice =
          matchingVoices.length > 1 ? matchingVoices[1] : matchingVoices[0];
        utter.pitch = 1.48;
        utter.rate = 1.12;
      }
    } else {
      utter.pitch = speaker === "Çınar" ? 1.34 : 1.48;
      utter.rate = speaker === "Çınar" ? 1.06 : 1.12;
    }

    utter.lang = localeMap[lang] || "tr-TR";
    utter.volume = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

function drawRealChildAndSceneFrame(params: {
  ctx: CanvasRenderingContext2D;
  sc: StudioSceneItem;
  sceneIndex: number;
  totalScenes: number;
  elapsedSec: number;
  sceneElapsedSec: number;
  sceneDurationSec: number;
  speakerText: string;
  realSceneImage?: HTMLImageElement;
  realChildImage?: HTMLImageElement;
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
    realSceneImage,
    realChildImage,
  } = params;

  const w = 1280;
  const h = 720;
  const progress = Math.max(
    0,
    Math.min(1, sceneElapsedSec / Math.max(0.1, sceneDurationSec))
  );

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, w, h);

  // 1. Gerçek Sahne Arka Plan Fotoğrafı (Ken Burns hareketi)
  if (realSceneImage && realSceneImage.complete && realSceneImage.naturalWidth > 0) {
    const zoom = 1.04 + progress * 0.12;
    const dir = sceneIndex % 2 === 0 ? 1 : -1;
    const panX = dir * ((progress - 0.5) * 56 + Math.sin(elapsedSec * 0.8) * 10);
    const panY = Math.cos(elapsedSec * 0.6 + sceneIndex) * 12;

    const imgRatio = realSceneImage.naturalWidth / realSceneImage.naturalHeight;
    const canvasRatio = w / h;

    let baseW = w;
    let baseH = h;
    if (imgRatio > canvasRatio) {
      baseH = h * zoom;
      baseW = baseH * imgRatio;
    } else {
      baseW = w * zoom;
      baseH = baseW / imgRatio;
    }

    ctx.drawImage(
      realSceneImage,
      (w - baseW) / 2 + panX,
      (h - baseH) / 2 + panY,
      baseW,
      baseH
    );
  } else {
    const fallbackGrad = ctx.createLinearGradient(0, 0, w, h);
    fallbackGrad.addColorStop(0, "#0f172a");
    fallbackGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Alt kısımda sinematik gradyan
  const bottomGrad = ctx.createLinearGradient(0, h * 0.55, 0, h);
  bottomGrad.addColorStop(0, "rgba(2, 6, 23, 0)");
  bottomGrad.addColorStop(1, "rgba(2, 6, 23, 0.82)");
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  // 2. 6-9 Yaş Gerçek Çocuk Karakter (Çınar) — Gerçek Fotoğraf Portresi ile Canlı Hareket
  if (realChildImage && realChildImage.complete && realChildImage.naturalWidth > 0) {
    const isCinarSpeaking = sc.speaker === "Çınar";
    const childBounce = isCinarSpeaking
      ? Math.sin(elapsedSec * 7) * 8
      : Math.sin(elapsedSec * 2.5) * 3;
    const childScale = isCinarSpeaking
      ? 1.04 + Math.sin(elapsedSec * 6) * 0.02
      : 1.0;

    const cardW = 240 * childScale;
    const cardH = 300 * childScale;
    const cardX = 68;
    const cardY = 278 + childBounce;

    ctx.save();
    // Konuşurken hafif vurgu çerçevesi
    if (isCinarSpeaking) {
      ctx.shadowColor = "rgba(250, 204, 21, 0.65)";
      ctx.shadowBlur = 22;
    }
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 24);
    ctx.clip();

    const cRatio = realChildImage.naturalWidth / realChildImage.naturalHeight;
    const boxRatio = cardW / cardH;
    let drawCW = cardW;
    let drawCH = cardH;
    if (cRatio > boxRatio) {
      drawCH = cardH;
      drawCW = drawCH * cRatio;
    } else {
      drawCW = cardW;
      drawCH = drawCW / cRatio;
    }

    ctx.drawImage(
      realChildImage,
      cardX + (cardW - drawCW) / 2,
      cardY + (cardH - drawCH) / 2,
      drawCW,
      drawCH
    );
    ctx.restore();

    ctx.strokeStyle = isCinarSpeaking ? "#facc15" : "rgba(255,255,255,0.45)";
    ctx.lineWidth = isCinarSpeaking ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 24);
    ctx.stroke();

    // Karakter isim etiketi
    ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
    ctx.beginPath();
    ctx.roundRect(cardX + 12, cardY + cardH - 38, cardW - 24, 28, 8);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Çınar (6–9 Yaş)", cardX + cardW / 2, cardY + cardH - 19);
    ctx.textAlign = "left";
  }

  // 3. Üst İnce Sahne Bandı
  ctx.fillStyle = "rgba(2, 6, 23, 0.62)";
  ctx.fillRect(0, 0, w, 46);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(
    `${sc.act_name}  •  Sahne ${sc.scene_number}/${totalScenes}  •  ${Math.floor(
      elapsedSec
    )} sn`,
    24,
    29
  );

  // 4. Altta Senkronize Altyazı Şeridi
  const words = speakerText ? speakerText.split(/\s+/) : [];
  const visibleWords = Math.max(
    1,
    Math.min(words.length, Math.floor(progress * words.length * 1.4))
  );
  const subText = words.slice(0, visibleWords).join(" ");

  ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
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

      const nextScenes: StudioSceneItem[] = Array.isArray(data.scenes)
        ? data.scenes
        : [];
      setEpisodeCode(data.episodeCode);
      setTitleTr(data.project?.title_tr || topic.trim());
      setSynopsisTr(data.project?.synopsis_tr || "");
      setTotalDurationSec(Number(data.totalDurationSec || 480));
      setScenes(nextScenes);
      setActFilter("ALL");

      const initialRenders: Record<number, SceneRenderMeta> = {};
      nextScenes.forEach((sc, idx) => {
        initialRenders[sc.scene_number] = {
          video_url: `scene://${data.episodeCode}/real-child-${sc.scene_number}.mp4`,
          preview_image_url: getRealSceneImageUrl(theme, idx, null),
          character_image_url: getRealChildCharacterUrl(idx, null),
          render_mode: "real-child-and-scene",
          render_status: "ready",
        };
      });
      setRenderByScene(initialRenders);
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

      const data = await res.json().catch(() => ({}));

      setRenderByScene((prev) => {
        const next = { ...prev };
        scenes.forEach((sc, idx) => {
          if (targetSceneNumber !== null && sc.scene_number !== targetSceneNumber) {
            return;
          }
          const apiMatch = Array.isArray(data?.renderedItems)
            ? data.renderedItems.find(
                (r: {
                  scene_number?: number;
                  preview_image_url?: string;
                  character_image_url?: string;
                }) => r.scene_number === sc.scene_number
              )
            : null;

          const bump = targetSceneNumber !== null ? 1 : 0;
          next[sc.scene_number] = {
            video_url:
              apiMatch?.video_url ||
              `scene://${episodeCode}/real-child-${sc.scene_number}.mp4`,
            preview_image_url: getRealSceneImageUrl(
              theme,
              idx + bump,
              apiMatch?.preview_image_url
            ),
            character_image_url: getRealChildCharacterUrl(
              idx + bump,
              apiMatch?.character_image_url
            ),
            render_mode: "real-child-and-scene",
            render_status: "ready",
          };
        });
        return next;
      });

      setStageBanner(
        targetSceneNumber !== null
          ? `Sahne #${targetSceneNumber} için 6–9 yaş gerçek çocuk ve sahne görüntüsü güncellendi.`
          : `${scenes.length} sahne için 6–9 yaş gerçek çocuk ve sahne görüntüleri hazırlandı.`
      );
    } catch {
      setErrorMsg("Sahne görüntüleri hazırlanırken hata oluştu.");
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
      "6–9 yaş gerçek çocuk karakter ve sahne görüntüleri yükleniyor..."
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

      const loadedSceneImages: Record<number, HTMLImageElement> = {};
      const loadedChildImages: Record<number, HTMLImageElement> = {};

      await Promise.all(
        scenes.map(async (sc, idx) => {
          const sceneUrl = getRealSceneImageUrl(
            theme,
            idx,
            renderByScene[sc.scene_number]?.preview_image_url
          );
          const childUrl = getRealChildCharacterUrl(
            idx,
            renderByScene[sc.scene_number]?.character_image_url
          );

          try {
            const img = new Image();
            img.crossOrigin = "anonymous";
            await new Promise<void>((resImg) => {
              img.onload = () => {
                loadedSceneImages[sc.scene_number] = img;
                resImg();
              };
              img.onerror = () => resImg();
              img.src = sceneUrl;
            });
          } catch {
            // ignore
          }

          try {
            const cImg = new Image();
            cImg.crossOrigin = "anonymous";
            await new Promise<void>((resChild) => {
              cImg.onload = () => {
                loadedChildImages[sc.scene_number] = cImg;
                resChild();
              };
              cImg.onerror = () => resChild();
              cImg.src = childUrl;
            });
          } catch {
            // ignore
          }
        })
      );

      const videoStream = canvas.captureStream(24);
      const { mimeType, ext } = pickBestVideoMimeType();
      const recorder = mimeType
        ? new MediaRecorder(videoStream, {
            mimeType,
            videoBitsPerSecond: 3_500_000,
          })
        : new MediaRecorder(videoStream, { videoBitsPerSecond: 3_500_000 });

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
          durationMode === "FULL_8M" ? Number(sc.duration_sec || 10) : 0.5;

        if (voiceEnabled) {
          const audioDataUrl = audioByScene[sc.scene_number]?.audio_url;
          if (audioDataUrl && audioDataUrl.startsWith("data:audio/")) {
            try {
              const audioEl = new Audio(audioDataUrl);
              await audioEl.play();
            } catch {
              speakAgeAppropriateDialogue(dialogue, previewLang, sc.speaker);
            }
          } else {
            speakAgeAppropriateDialogue(dialogue, previewLang, sc.speaker);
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

          drawRealChildAndSceneFrame({
            ctx,
            sc,
            sceneIndex: i,
            totalScenes: scenes.length,
            elapsedSec: elapsedSec + sceneElapsed,
            sceneElapsedSec: sceneElapsed,
            sceneDurationSec: actualSceneSec,
            speakerText: dialogue,
            realSceneImage: loadedSceneImages[sc.scene_number],
            realChildImage: loadedChildImages[sc.scene_number],
          });

          setVideoProgressText(
            `${
              durationMode === "FULL_8M" ? "8 Dakika Video" : "Hızlı 24sn Önizleme"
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
        `${episodeCode} için 6–9 yaş gerçek çocuk karakterli ve gerçek görüntülü video (${Math.round(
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
                Gerçek Görüntülü Video Stüdyosu (6–9 Yaş)
              </h1>
              <p className="text-[11px] text-slate-400">
                6–9 Yaş Gerçek Çocuk Karakter • Gerçek Sahne Görüntüleri • Önce Türkçe, Sonra Çok Dilli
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
          {Object.values(STUDIO_CHARACTERS).map((char, idx) => (
            <div
              key={char.key}
              className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex items-start gap-3"
            >
              {char.name === "Çınar" ? (
                <img
                  src={getRealChildCharacterUrl(idx, null)}
                  alt="Çınar 6–9 yaş gerçek çocuk karakter"
                  className="w-12 h-12 rounded-xl object-cover shrink-0 border border-amber-400/40"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-sky-500/15 text-sky-300 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
              )}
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
                8 Dakikalık (480 sn) Gerçek Görüntülü Bölüm Senaryo & Sahne Hattı
              </span>
            </span>
            <span className="text-[11px] text-slate-400">
              Curriculum → Script → 6–9 Yaş Gerçek Karakter & Sahne → Localization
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
                      ? "Görüntüler Hazırlanıyor..."
                      : "Gerçek Karakter & Sahne Hazırla"}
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
                  <span>6–9 Yaş Seslendirme Aktif</span>
                </label>

                {!buildingVideo ? (
                  <button
                    type="button"
                    onClick={handleBuildAndExportVideo}
                    className="inline-flex items-center gap-1.5 bg-violet-400 hover:bg-violet-300 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                  >
                    <Clapperboard className="w-4 h-4" />
                    <span>Gerçek Görüntülü Video Oluştur</span>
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
                    Oluşturulan Gerçek Görüntülü Video ve Altyazı Çıktısı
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
                const cardImageUrl = getRealSceneImageUrl(
                  theme,
                  idx,
                  renderMeta?.preview_image_url
                );
                const cardChildUrl = getRealChildCharacterUrl(
                  idx,
                  renderMeta?.character_image_url
                );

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

                    <div className="rounded-xl bg-emerald-950/40 border border-emerald-400/25 p-2.5 space-y-2 text-[11px]">
                      <div className="flex items-center justify-between text-emerald-200 font-bold">
                        <span>
                          6–9 Yaş Gerçek Çocuk Karakter & Gerçek Sahne
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <img
                          src={cardChildUrl}
                          alt={`Sahne #${sc.scene_number} 6-9 yaş çocuk karakter`}
                          className="w-full h-32 object-cover rounded-lg border border-amber-400/30"
                        />
                        <img
                          src={cardImageUrl}
                          alt={`Sahne #${sc.scene_number} gerçek görüntü`}
                          className="col-span-2 w-full h-32 object-cover rounded-lg border border-white/10"
                        />
                      </div>
                    </div>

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
                            ? "Güncelleniyor..."
                            : "Karakter & Sahne Görselini Değiştir"}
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
