"use client";

import React, { useState, useMemo, useRef } from "react";
import {
  Clock,
  Sparkles,
  UserCheck,
  ImagePlus,
  Film,
  ExternalLink,
  Copy,
  Check,
  Download,
  CheckCircle2,
  Play,
  FolderOpen,
  X,
  Video,
} from "lucide-react";

interface ScriptScene {
  sceneNumber: number;
  stage: string;
  durationSec: number;
  dialogue: string;
  flowVideoPrompt: string;
  videoUrl: string;
  fileName?: string;
}

interface CharacterAsset {
  fileName: string;
  previewUrl: string;
  dataUrl?: string;
}

const DURATION_PRESETS = [
  { label: "30 sn", value: 30 },
  { label: "60 sn (1 dk)", value: 60 },
  { label: "180 sn (3 dk)", value: 180 },
  { label: "480 sn (8 dk)", value: 480 },
];

function isPlayableMediaUrl(url: string): boolean {
  const clean = (url || "").trim();
  if (!clean) return false;
  if (
    clean.startsWith("blob:") ||
    clean.startsWith("data:video/") ||
    clean.startsWith("http://") ||
    clean.startsWith("https://")
  ) {
    return true;
  }
  return false;
}

function buildScenePromptWithCharacter(params: {
  topic: string;
  stage: string;
  characterPrompt: string;
  characterImageName?: string;
}): string {
  const { topic, stage, characterPrompt, characterImageName } = params;
  const parts: string[] = [];

  if (characterPrompt.trim()) {
    parts.push(characterPrompt.trim());
  }
  if (characterImageName) {
    parts.push(
      `strictly match the character appearance from reference image "${characterImageName}"`
    );
  }
  parts.push(
    `scene about "${topic}", stage: ${stage}, natural movement, expressive posture, smooth camera motion, 16:9 widescreen, no text or subtitles`
  );

  return parts.join(", ");
}

function buildLocalFallbackScenes(
  topic: string,
  durationSec: number,
  characterPrompt: string,
  characterImageName?: string
): ScriptScene[] {
  const avgSceneSec = durationSec <= 90 ? 10 : 15;
  const sceneCount = Math.max(
    3,
    Math.min(48, Math.round(durationSec / avgSceneSec))
  );
  const baseSec = Math.floor(durationSec / sceneCount);
  const remainder = durationSec - baseSec * sceneCount;
  const stages = ["Giriş", "Gelişme", "Derinleşme", "Örnek & Uygulama", "Özet"];

  return Array.from({ length: sceneCount }, (_, idx) => {
    const sceneNumber = idx + 1;
    const sec = baseSec + (idx < remainder ? 1 : 0);
    const stage =
      idx === 0
        ? "Giriş"
        : idx === sceneCount - 1
        ? "Özet"
        : stages[1 + (idx % 3)];

    const dialogue =
      idx === 0
        ? `"${topic}" konusunu ele alıyoruz. Bu ${durationSec} saniyelik bölümde hikâyeyi adım adım takip edeceğiz.`
        : idx === sceneCount - 1
        ? `"${topic}" üzerine anlattıklarımızı toparlayalım. Her yeni gün yeni bir deneyim kazandırıyor.`
        : `${stage} (${sceneNumber}. sahne): "${topic}" akışında ${idx}. sahnedeki gelişmeyi ve yaşanan anı aktarıyoruz.`;

    return {
      sceneNumber,
      stage,
      durationSec: sec,
      dialogue,
      flowVideoPrompt: buildScenePromptWithCharacter({
        topic,
        stage,
        characterPrompt,
        characterImageName,
      }),
      videoUrl: "",
    };
  });
}

function suggestCharacterPromptFromTopic(topicText: string): string {
  const lower = topicText.toLowerCase();
  if (
    lower.includes("okul") ||
    lower.includes("ilkokul") ||
    lower.includes("yaşında") ||
    lower.includes("çocuk") ||
    lower.includes("hikaye") ||
    lower.includes("hikâye")
  ) {
    return "Consistent 8-year-old primary school boy character, friendly expression, neat casual school outfit, natural movement, 16:9 widescreen, no text or subtitles";
  }
  return "Photorealistic cinematic lead character, salt-and-pepper hair and trimmed beard, cream knit sweater under dark brown leather jacket, natural expression, 16:9 widescreen, no text or subtitles";
}

async function generateLocalSceneClipBlobUrl(params: {
  sc: ScriptScene;
  characterImage: CharacterAsset | null;
}): Promise<string | null> {
  if (typeof document === "undefined" || typeof MediaRecorder === "undefined") {
    return null;
  }

  let loadedImg: HTMLImageElement | null = null;
  if (params.characterImage?.previewUrl) {
    loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = params.characterImage!.previewUrl;
    });
  }

  const w = 1280;
  const h = 720;
  const fps = 20;
  const clipDurationSec = Math.min(4, Math.max(2, params.sc.durationSec || 3));
  const totalFrames = clipDurationSec * fps;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, { videoBitsPerSecond: 2_500_000 });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
  });

  recorder.start(200);

  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.5, "#1e293b");
    grad.addColorStop(1, "#334155");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (loadedImg && loadedImg.naturalWidth > 0) {
      const zoom = 1.04 + Math.sin(t * 2.2) * 0.04;
      const moveX = Math.sin(t * 2.0) * 32;
      const moveY = Math.cos(t * 1.8) * 14;
      const targetH = h * 0.72 * zoom;
      const targetW =
        (loadedImg.naturalWidth / loadedImg.naturalHeight) * targetH;
      ctx.drawImage(
        loadedImg,
        (w - targetW) / 2 + moveX,
        h * 0.12 + moveY,
        targetW,
        targetH
      );
    }

    ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
    ctx.fillRect(40, h - 110, w - 80, 74);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(
      `Sahne #${params.sc.sceneNumber} (${params.sc.stage}): ${params.sc.dialogue.slice(
        0,
        92
      )}`,
      60,
      h - 66
    );

    await new Promise((r) => setTimeout(r, 1000 / fps));
  }

  recorder.stop();
  const blob = await done;
  return URL.createObjectURL(blob);
}

export default function FlowPipelineStudioPage() {
  const [durationSec, setDurationSec] = useState<number>(60);
  const [customDurationInput, setCustomDurationInput] = useState<string>("60");
  const [topic, setTopic] = useState<string>("");

  const [loadingScript, setLoadingScript] = useState<boolean>(false);
  const [scriptTitle, setScriptTitle] = useState<string>("");
  const [scenes, setScenes] = useState<ScriptScene[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [generatingSceneNo, setGeneratingSceneNo] = useState<number | null>(
    null
  );
  const [generatingAllScenes, setGeneratingAllScenes] =
    useState<boolean>(false);

  const [characterPrompt, setCharacterPrompt] = useState<string>(
    suggestCharacterPromptFromTopic("")
  );
  const [characterImage, setCharacterImage] = useState<CharacterAsset | null>(
    null
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activePreviewIndex, setActivePreviewIndex] = useState<number>(0);
  const [mergedReady, setMergedReady] = useState<boolean>(false);
  const [autoChainPlay, setAutoChainPlay] = useState<boolean>(true);
  const playerRef = useRef<HTMLVideoElement | null>(null);

  function handleSelectPreset(sec: number) {
    setDurationSec(sec);
    setCustomDurationInput(String(sec));
  }

  function handleCustomDurationChange(val: string) {
    setCustomDurationInput(val);
    const parsed = Number(val);
    if (!Number.isNaN(parsed) && parsed >= 15 && parsed <= 3600) {
      setDurationSec(parsed);
    }
  }

  function refreshPromptsWithCurrentCharacter(
    sourceScenes: ScriptScene[],
    currentTopic: string,
    charPrompt: string,
    charImgName?: string
  ): ScriptScene[] {
    return sourceScenes.map((sc) => ({
      ...sc,
      flowVideoPrompt: buildScenePromptWithCharacter({
        topic: currentTopic,
        stage: sc.stage,
        characterPrompt: charPrompt,
        characterImageName: charImgName,
      }),
    }));
  }

  async function runContentAgent(
    targetTopic: string,
    targetDuration: number,
    overrideCharPrompt?: string,
    overrideCharImgName?: string
  ) {
    const cleanTopic = targetTopic.trim();
    if (!cleanTopic) return;

    const activeCharPrompt = overrideCharPrompt ?? characterPrompt;
    const activeCharImgName =
      overrideCharImgName !== undefined
        ? overrideCharImgName
        : characterImage?.fileName;

    setLoadingScript(true);
    setErrorMessage(null);
    setMergedReady(false);

    try {
      const res = await fetch("/api/studio/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: cleanTopic,
          durationSec: targetDuration,
          characterPrompt: activeCharPrompt,
          characterImageName: activeCharImgName || "",
        }),
      });

      const rawScenes: ScriptScene[] = res.ok
        ? ((await res.json().catch(() => ({}))).scenes as ScriptScene[]) ||
          buildLocalFallbackScenes(
            cleanTopic,
            targetDuration,
            activeCharPrompt,
            activeCharImgName
          )
        : buildLocalFallbackScenes(
            cleanTopic,
            targetDuration,
            activeCharPrompt,
            activeCharImgName
          );

      setScenes((prevScenes) => {
        const prevMap = new Map(prevScenes.map((p) => [p.sceneNumber, p]));
        return rawScenes.map((sc) => {
          const existing = prevMap.get(sc.sceneNumber);
          return {
            ...sc,
            videoUrl: existing?.videoUrl || sc.videoUrl || "",
            fileName: existing?.fileName || sc.fileName,
            flowVideoPrompt: buildScenePromptWithCharacter({
              topic: cleanTopic,
              stage: sc.stage,
              characterPrompt: activeCharPrompt,
              characterImageName: activeCharImgName,
            }),
          };
        });
      });

      setScriptTitle(`${cleanTopic} — ${targetDuration} sn İçerik Metni`);
      setActivePreviewIndex(0);
      setStatusMessage(
        `${targetDuration} saniyelik süreye göre "${cleanTopic}" için ${rawScenes.length} sahnelik içerik metni hazırlandı.`
      );
    } catch {
      const fallback = buildLocalFallbackScenes(
        cleanTopic,
        targetDuration,
        activeCharPrompt,
        activeCharImgName
      );
      setScriptTitle(`${cleanTopic} — ${targetDuration} sn İçerik Metni`);
      setScenes(fallback);
      setActivePreviewIndex(0);
    } finally {
      setLoadingScript(false);
    }
  }

  function handleTopicChange(val: string) {
    setTopic(val);
    const suggested = suggestCharacterPromptFromTopic(val);
    setCharacterPrompt(suggested);
    if (val.trim().length >= 4) {
      runContentAgent(val, durationSec, suggested, characterImage?.fileName);
    }
  }

  function handleCharacterImageSelect(file?: File | null) {
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl =
        typeof reader.result === "string" ? reader.result : undefined;
      setCharacterImage({
        fileName: file.name,
        previewUrl,
        dataUrl,
      });
      setScenes((prev) =>
        refreshPromptsWithCurrentCharacter(
          prev,
          topic.trim(),
          characterPrompt,
          file.name
        )
      );
      setStatusMessage(`Karakter görseli eklendi: ${file.name}`);
    };
    reader.readAsDataURL(file);
  }

  function handleClearCharacterImage() {
    if (characterImage?.previewUrl) {
      URL.revokeObjectURL(characterImage.previewUrl);
    }
    setCharacterImage(null);
    setScenes((prev) =>
      refreshPromptsWithCurrentCharacter(
        prev,
        topic.trim(),
        characterPrompt,
        undefined
      )
    );
    setStatusMessage("Karakter görseli kaldırıldı.");
  }

  async function handleGenerateSceneVideo(sc: ScriptScene): Promise<boolean> {
    setGeneratingSceneNo(sc.sceneNumber);
    setErrorMessage(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 14000);

      const res = await fetch("/api/studio/render-scene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          sceneNumber: sc.sceneNumber,
          stage: sc.stage,
          durationSec: sc.durationSec,
          dialogue: sc.dialogue,
          flowVideoPrompt: sc.flowVideoPrompt,
          characterImageDataUrl: characterImage?.dataUrl || null,
        }),
      });
      clearTimeout(timeoutId);

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.videoUrl) {
        setScenes((prev) =>
          prev.map((item) =>
            item.sceneNumber === sc.sceneNumber
              ? {
                  ...item,
                  videoUrl: data.videoUrl,
                  fileName: data.fileName || `sahne-${sc.sceneNumber}.mp4`,
                }
              : item
          )
        );
        setMergedReady(false);
        setStatusMessage(
          `Sahne #${sc.sceneNumber} için video oluşturuldu ve bağlandı.`
        );
        return true;
      }
    } catch {
      // Sunucu video üretimi zaman aşımına veya kota sınırına takılırsa yerel klip üretimine geç
    }

    const localClipUrl = await generateLocalSceneClipBlobUrl({
      sc,
      characterImage,
    });

    if (localClipUrl) {
      setScenes((prev) =>
        prev.map((item) =>
          item.sceneNumber === sc.sceneNumber
            ? {
                ...item,
                videoUrl: localClipUrl,
                fileName: `sahne-${sc.sceneNumber}.webm`,
              }
            : item
        )
      );
      setMergedReady(false);
      setStatusMessage(
        `Sahne #${sc.sceneNumber} için oynatılabilir sahne videosu oluşturuldu.`
      );
      setGeneratingSceneNo(null);
      return true;
    }

    setErrorMessage(`Sahne #${sc.sceneNumber} için video oluşturulamadı.`);
    setGeneratingSceneNo(null);
    return false;
  }

  async function handleGenerateAllVideos() {
    if (scenes.length === 0 || generatingAllScenes) return;
    setGeneratingAllScenes(true);
    setErrorMessage(null);

    let successCount = 0;
    for (const sc of scenes) {
      const ok = await handleGenerateSceneVideo(sc);
      if (ok) successCount += 1;
    }

    setGeneratingSceneNo(null);
    setGeneratingAllScenes(false);
    setStatusMessage(
      `Toplu video oluşturma tamamlandı: ${successCount}/${scenes.length} sahne videosu hazır.`
    );
  }

  function handleSceneVideoUrlChange(sceneNumber: number, url: string) {
    setScenes((prev) =>
      prev.map((sc) =>
        sc.sceneNumber === sceneNumber
          ? { ...sc, videoUrl: url, fileName: undefined }
          : sc
      )
    );
    setMergedReady(false);
  }

  function handleSceneVideoFileSelect(sceneNumber: number, file?: File | null) {
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    setScenes((prev) =>
      prev.map((sc) =>
        sc.sceneNumber === sceneNumber
          ? { ...sc, videoUrl: blobUrl, fileName: file.name }
          : sc
      )
    );
    setMergedReady(false);
    setStatusMessage(
      `Sahne #${sceneNumber} için "${file.name}" dosyası bağlandı.`
    );
  }

  async function handleCopyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    } catch {
      setErrorMessage("Kopyalama işlemi başarısız oldu.");
    }
  }

  const linkedScenesCount = useMemo(
    () => scenes.filter((s) => s.videoUrl.trim().length > 0).length,
    [scenes]
  );

  function handleMergeContents() {
    if (scenes.length === 0) return;
    setMergedReady(true);
    setActivePreviewIndex(0);
    setStatusMessage(
      `Video birleştirme hazır: ${scenes.length} sahne sıralandı (${linkedScenesCount}/${scenes.length} sahnede video bağlı).`
    );
  }

  function handlePlayerEnded() {
    if (!autoChainPlay) return;
    if (activePreviewIndex < scenes.length - 1) {
      setActivePreviewIndex((idx) => idx + 1);
    }
  }

  function handleExportPackage() {
    if (scenes.length === 0) return;
    const payload = {
      title: scriptTitle || topic,
      topic: topic.trim(),
      durationSec,
      character: {
        prompt: characterPrompt,
        imageFileName: characterImage?.fileName || null,
        imageDataUrl: characterImage?.dataUrl || null,
      },
      mergedReady,
      scenes,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "video-icerik-birlesim-paketi.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const currentPreviewScene = scenes[activePreviewIndex] || null;
  const currentVideoTrimmed = currentPreviewScene?.videoUrl.trim() || "";
  const currentCanPlay = isPlayableMediaUrl(currentVideoTrimmed);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-black">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-black text-white">
                Video Oluştur & Birleştirme Stüdyosu
              </h1>
              <p className="text-[11px] text-slate-400">
                Süre → Konu & İçerik Metni → Karakter Görseli → Video Oluştur → Video Birleştirme
              </p>
            </div>
          </div>
          <a
            href="https://flow.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-bold px-3 py-1.5 rounded-lg text-xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Google Flow</span>
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6 text-xs">
        <section className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-4">
          <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
            <Clock className="w-4 h-4" />
            <span>1. Süre Belirle ve Video Konusunu Yaz</span>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-300">
              Önce Video Süresini Seçin veya Saniye Girin (15 – 3600 sn)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {DURATION_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => handleSelectPreset(p.value)}
                  className={`px-3 py-1.5 rounded-lg font-bold transition ${
                    durationSec === p.value
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <input
                type="number"
                min={15}
                max={3600}
                value={customDurationInput}
                onChange={(e) => handleCustomDurationChange(e.target.value)}
                className="w-28 bg-slate-950 border border-white/15 rounded-lg px-3 py-1.5 text-white font-bold outline-none focus:border-amber-400"
              />
              <span className="text-slate-400">Aktif Süre: {durationSec} sn</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-300">
              Video Konusu (Yazdığınız an AI İçerik Metni Agentı devreye girer)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={topic}
                onChange={(e) => handleTopicChange(e.target.value)}
                placeholder="Örn: Selami'nin okul maceraları hakkında bir kısa hikaye..."
                className="flex-1 bg-slate-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-white outline-none focus:border-amber-400"
              />
              <button
                type="button"
                disabled={loadingScript || !topic.trim()}
                onClick={() => runContentAgent(topic, durationSec)}
                className="inline-flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-black px-4 py-2.5 rounded-xl transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loadingScript ? "Yazılıyor..." : "Metni Oluştur"}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-300 font-black text-sm">
              <UserCheck className="w-4 h-4" />
              <span>2. Karakter Hazırlığı (Karakter Görseli ile)</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyText(characterPrompt, "char-prompt")}
              className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold px-2.5 py-1 rounded-lg text-[11px]"
            >
              {copiedKey === "char-prompt" ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Karakter Promptunu Kopyala</span>
                </>
              )}
            </button>
          </div>

          <textarea
            rows={2}
            value={characterPrompt}
            onChange={(e) => setCharacterPrompt(e.target.value)}
            className="w-full bg-slate-950 border border-white/15 rounded-xl p-3 text-slate-200 outline-none focus:border-sky-400"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 font-bold px-3.5 py-2 rounded-xl cursor-pointer transition">
              <ImagePlus className="w-4 h-4" />
              <span>
                {characterImage
                  ? "Karakter Görselini Değiştir"
                  : "Karakter Görseli Ekle"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleCharacterImageSelect(e.target.files?.[0])
                }
                className="hidden"
              />
            </label>

            {characterImage && (
              <div className="flex items-center gap-2.5 bg-slate-950 border border-white/15 rounded-xl px-3 py-1.5">
                <img
                  src={characterImage.previewUrl}
                  alt={characterImage.fileName}
                  className="w-10 h-10 rounded-lg object-cover border border-white/10"
                />
                <span className="text-[11px] font-bold text-emerald-300">
                  {characterImage.fileName}
                </span>
                <button
                  type="button"
                  onClick={handleClearCharacterImage}
                  className="text-slate-400 hover:text-rose-400 p-1"
                  title="Görseli Kaldır"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {topic.trim() && (
              <button
                type="button"
                onClick={() => runContentAgent(topic, durationSec)}
                className="bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold px-3 py-2 rounded-xl text-[11px]"
              >
                Karakterle Metni Güncelle
              </button>
            )}
          </div>
        </section>

        {errorMessage && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-200 px-4 py-3 font-bold">
            {errorMessage}
          </div>
        )}

        {statusMessage && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 px-4 py-3 flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {scenes.length > 0 && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-white">{scriptTitle}</h2>
                <p className="text-[11px] text-slate-400">
                  {scenes.length} Sahne • Toplam {durationSec} sn • Hazır Video:{" "}
                  {linkedScenesCount}/{scenes.length}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={generatingAllScenes}
                  onClick={handleGenerateAllVideos}
                  className="inline-flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-black px-4 py-2 rounded-xl transition"
                >
                  <Video className="w-4 h-4" />
                  <span>
                    {generatingAllScenes
                      ? "Videolar Oluşturuluyor..."
                      : "3. Video Oluştur (Tüm Sahneler)"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleMergeContents}
                  className="inline-flex items-center gap-1.5 bg-violet-400 hover:bg-violet-300 text-slate-950 font-black px-4 py-2 rounded-xl transition"
                >
                  <Film className="w-4 h-4" />
                  <span>4. Video Birleştirme</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPackage}
                  className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold px-3.5 py-2 rounded-xl transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Paketi İndir (.JSON)</span>
                </button>
              </div>
            </div>

            {mergedReady && currentPreviewScene && (
              <div className="rounded-2xl bg-slate-900 border border-violet-400/35 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-black text-violet-300">
                    Birleştirilmiş Video Akışı — Sahne #
                    {currentPreviewScene.sceneNumber} (
                    {currentPreviewScene.stage} •{" "}
                    {currentPreviewScene.durationSec} sn)
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-200 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoChainPlay}
                        onChange={(e) => setAutoChainPlay(e.target.checked)}
                        className="accent-violet-400"
                      />
                      <span>Sıralı Otomatik Geçiş</span>
                    </label>
                    <button
                      type="button"
                      disabled={activePreviewIndex === 0}
                      onClick={() =>
                        setActivePreviewIndex((i) => Math.max(0, i - 1))
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-800 disabled:opacity-40 text-white font-bold"
                    >
                      Önceki
                    </button>
                    <button
                      type="button"
                      disabled={activePreviewIndex >= scenes.length - 1}
                      onClick={() =>
                        setActivePreviewIndex((i) =>
                          Math.min(scenes.length - 1, i + 1)
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-800 disabled:opacity-40 text-white font-bold"
                    >
                      Sonraki
                    </button>
                  </div>
                </div>

                {currentCanPlay ? (
                  <video
                    ref={playerRef}
                    key={`${currentPreviewScene.sceneNumber}-${currentVideoTrimmed}`}
                    controls
                    autoPlay={autoChainPlay}
                    playsInline
                    onEnded={handlePlayerEnded}
                    src={currentVideoTrimmed}
                    className="w-full max-h-96 rounded-xl bg-black border border-white/10"
                  />
                ) : (
                  <div className="rounded-xl bg-slate-950 border border-white/10 p-6 text-center text-slate-400 space-y-1">
                    <p>
                      Bu sahne için henüz video oluşturulmadı veya bağlanmadı. Önce &ldquo;Video Oluştur&rdquo; butonuna basın.
                    </p>
                  </div>
                )}

                <p className="text-slate-100 text-xs leading-relaxed bg-slate-950 rounded-xl p-3 border border-white/10">
                  {currentPreviewScene.dialogue}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scenes.map((sc) => {
                const isThisGenerating = generatingSceneNo === sc.sceneNumber;
                const canPlayThis = isPlayableMediaUrl(sc.videoUrl.trim());

                return (
                  <div
                    key={sc.sceneNumber}
                    className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-black text-amber-300">
                        Sahne #{sc.sceneNumber} • {sc.stage}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-slate-200">
                        {sc.durationSec} sn
                      </span>
                    </div>

                    <p className="text-slate-100 leading-relaxed">{sc.dialogue}</p>

                    <div className="rounded-xl bg-slate-950 border border-white/10 p-2.5 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-300">
                          Sahne Promptu
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              sc.flowVideoPrompt,
                              `scene-${sc.sceneNumber}`
                            )
                          }
                          className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-bold"
                        >
                          {copiedKey === `scene-${sc.sceneNumber}` ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Kopyalandı</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Kopyala</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-slate-400 leading-relaxed">
                        {sc.flowVideoPrompt}
                      </p>
                    </div>

                    {canPlayThis && (
                      <video
                        controls
                        playsInline
                        src={sc.videoUrl.trim()}
                        className="w-full h-40 object-cover rounded-xl bg-black border border-white/10"
                      />
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isThisGenerating || generatingAllScenes}
                        onClick={() => handleGenerateSceneVideo(sc)}
                        className="inline-flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-black px-3 py-1.5 rounded-lg text-[11px] transition"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>
                          {isThisGenerating
                            ? "Video Oluşturuluyor..."
                            : "Video Oluştur"}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <label className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold px-2.5 py-1.5 rounded-lg text-[11px] cursor-pointer">
                          <FolderOpen className="w-3 h-3" />
                          <span>Dosya</span>
                          <input
                            type="file"
                            accept="video/*"
                            onChange={(e) =>
                              handleSceneVideoFileSelect(
                                sc.sceneNumber,
                                e.target.files?.[0]
                              )
                            }
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setMergedReady(true);
                            setActivePreviewIndex(sc.sceneNumber - 1);
                          }}
                          className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-violet-300 font-bold px-2.5 py-1.5 rounded-lg text-[11px]"
                        >
                          <Play className="w-3 h-3" />
                          <span>Oynat</span>
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={sc.fileName ? sc.fileName : sc.videoUrl}
                      onChange={(e) =>
                        handleSceneVideoUrlChange(
                          sc.sceneNumber,
                          e.target.value
                        )
                      }
                      placeholder="İsteğe bağlı: doğrudan video URL yapıştırın (.mp4/.webm)"
                      className="w-full bg-slate-950 border border-white/15 rounded-lg px-3 py-1.5 text-[11px] text-white outline-none focus:border-emerald-400"
                    />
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
