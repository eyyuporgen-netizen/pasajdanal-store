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

function speakSceneDialogue(
  text: string,
  lang: StudioLang,
  speaker: "Çınar" | "Pıtırcık"
) {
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
    utter.pitch = speaker === "Çınar" ? 1.2 : 1.4;
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

function triggerWebAudioVoicePulse(
  audioCtx: AudioContext | null,
  dest: MediaStreamAudioDestinationNode | null,
  speaker: "Çınar" | "Pıtırcık",
  durationSec: number
) {
  if (!audioCtx || !dest) return;
  try {
    const now = audioCtx.currentTime;
    const baseFreq = speaker === "Çınar" ? 220 : 310;
    const steps = Math.min(8, Math.max(2, Math.floor(durationSec * 2)));
    for (let i = 0; i < steps; i++) {
      const start = now + i * 0.22;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = speaker === "Çınar" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(
        baseFreq + ((i * 37) % 90),
        start
      );
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.19);
    }
  } catch {
    // ignore
  }
}

function drawRealisticMotionFrame(params: {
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
  const t = Math.max(0, Math.min(1, sceneElapsedSec / Math.max(0.1, sceneDurationSec)));

  ctx.clearRect(0, 0, w, h);

  if (customImage) {
    // Gerçek/üretilmiş sahne görseli üzerinde sinematik Ken Burns hareketi (zoom + pan)
    const zoom = 1.04 + t * 0.12 + Math.sin(elapsedSec * 1.2) * 0.015;
    const panX = Math.sin(elapsedSec * 0.7 + sceneIndex) * 32;
    const panY = Math.cos(elapsedSec * 0.55 + sceneIndex) * 18;

    const drawW = w * zoom;
    const drawH = h * zoom;
    const drawX = (w - drawW) / 2 + panX;
    const drawY = (h - drawH) / 2 + panY;

    ctx.drawImage(customImage, drawX, drawY, drawW, drawH);

    // Sinematik derinlik ve ışık katmanı
    const vignette = ctx.createRadialGradient(
      w / 2,
      h / 2,
      w * 0.22,
      w / 2,
      h / 2,
      w * 0.72
    );
    vignette.addColorStop(0, "rgba(0,0,0,0.05)");
    vignette.addColorStop(1, "rgba(2,6,23,0.58)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  } else {
    // Görsel henüz üretilmediyse atmosferik sinematik arka plan + ışık huzmeleri
    const bg = ctx.createLinearGradient(0, 0, w, h);
    if (theme === "Doğa & Hayvanlar") {
      bg.addColorStop(0, "#0c4a6e");
      bg.addColorStop(0.5, "#14532d");
      bg.addColorStop(1, "#052e16");
    } else if (theme === "Bilim & Uzay") {
      bg.addColorStop(0, "#090d16");
      bg.addColorStop(0.5, "#1e1b4b");
      bg.addColorStop(1, "#0f172a");
    } else {
      bg.addColorStop(0, "#451a03");
      bg.addColorStop(0.5, "#78350f");
      bg.addColorStop(1, "#1c1917");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Hareketli ışık ışınları ve bokeh parçacıkları
    for (let i = 0; i < 18; i++) {
      const bx = ((i * 151 + elapsedSec * (18 + (i % 5) * 6)) % (w + 120)) - 60;
      const by =
        80 +
        ((i * 89) % (h - 220)) +
        Math.sin(elapsedSec * 2 + i) * 16;
      const br = 8 + (i % 5) * 6;

      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fillStyle =
        i % 2 === 0
          ? "rgba(250, 204, 21, 0.16)"
          : "rgba(56, 189, 248, 0.14)";
      ctx.fill();
    }

    // Merkezde canlı nabız veren sahne halkası
    const ringRadius = 120 + Math.sin(elapsedSec * 3.5) * 14;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 20, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(sc.speaker, w / 2, h / 2 - 26);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(
      "Gerçek sahne görseli için '3D Sahne Üretimine Geç' butonuna basın",
      w / 2,
      h / 2 + 16
    );
    ctx.textAlign = "left";
  }

  // Üst ince bilgi şeridi
  ctx.fillStyle = "rgba(2, 6, 23, 0.62)";
  ctx.fillRect(0, 0, w, 48);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(
    `${sc.act_name}  •  Sahne ${sc.scene_number}/${totalScenes}  •  ${Math.floor(
      elapsedSec
    )} sn`,
    24,
    30
  );

  // Altta senkronize altyazı bandı
  const words = speakerText ? speakerText.split(/\s+/) : [];
  const visibleCount = Math.max(
    1,
    Math.min(words.length, Math.floor(t * words.length * 1.35))
  );
  const sub = words.slice(0, visibleCount).join(" ");

  ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
  ctx.fillRect(100, 616, 1080, 74);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${sc.speaker}: ${sub.slice(0, 96)}`, w / 2, 661);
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
        setErrorMsg(data?.error || "Sahne görselleri üretilemedi.");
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
          ? `Sahne #${targetSceneNumber} için görsel paketi güncellendi.`
          : `${data.totalScenesRendered} sahne için görsel paketi hazırlandı.`
      );
    } catch {
      setErrorMsg("Sahne görsel servisine ulaşılamadı.");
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
    setVideoProgressText("Sahne görselleri, ses kanalı ve SRT hazırlanıyor...");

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
            // Görsel yüklenemezse hareketli arka planla devam et
          }
        }
      }

      const audioCtx =
        voiceEnabled && typeof AudioContext !== "undefined"
          ? new AudioContext()
          : null;
      const audioDest = audioCtx
        ? audioCtx.createMediaStreamDestination()
        : null;

      const videoTracks = canvas.captureStream(24).getVideoTracks();
      const combinedTracks = audioDest
        ? [...videoTracks, ...audioDest.stream.getAudioTracks()]
        : videoTracks;

      const stream = new MediaStream(combinedTracks);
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
          durationMode === "FULL_8M" ? Number(sc.duration_sec || 10) : 0.5;

        if (voiceEnabled) {
          triggerWebAudioVoicePulse(
            audioCtx,
            audioDest,
            sc.speaker,
            actualSceneSec
          );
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

        const startTime = performance.now();
        while (!stopRecordingRef.current) {
          const now = performance.now();
          const sceneElapsed = (now - startTime) / 1000;
          if (sceneElapsed >= actualSceneSec) {
            elapsedSec += actualSceneSec;
            break;
          }

          drawRealisticMotionFrame({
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
        `${episodeCode} için ${scenes.length} sahnelik video (${Math.round(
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
                3D Çocuk Animasyon Stüdyosu (6–9 Yaş)
              </h1>
              <p className="text-[11px] text-slate-400">
                8 AI Agent Hattı • Gerçek Görsel & Hareket • Önce Türkçe, Sonra Çok Dilli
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
                      ? "Görseller Üretiliyor..."
                      : "Sahne Görsellerini Üret"}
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
                  <span>Ses Kanalı Aktif</span>
                </label>

                {!buildingVideo ? (
                  <button
                    type="button"
                    onClick={handleBuildAndExportVideo}
                    className="inline-flex items-center gap-1.5 bg-violet-400 hover:bg-violet-300 text-slate-950 font-extrabold px-4 py-2.5 rounded-xl transition"
                  >
                    <Clapperboard className="w-4 h-4" />
                    <span>Gerçek Görselli Video Oluştur</span>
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
                            Görsel Durumu: {renderMeta.render_status} (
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
                            : "Bu Sahneyi Görselleştir"}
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
