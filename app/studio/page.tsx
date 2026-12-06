"use client";

import React, { useState, useMemo } from "react";
import {
  Clock,
  Sparkles,
  UserCheck,
  Link2,
  Film,
  ExternalLink,
  Copy,
  Check,
  Download,
  CheckCircle2,
  Play,
} from "lucide-react";

interface ScriptScene {
  sceneNumber: number;
  stage: string;
  durationSec: number;
  dialogue: string;
  flowVideoPrompt: string;
  videoUrl: string;
}

const DURATION_PRESETS = [
  { label: "30 sn", value: 30 },
  { label: "60 sn (1 dk)", value: 60 },
  { label: "180 sn (3 dk)", value: 180 },
  { label: "480 sn (8 dk)", value: 480 },
];

function buildLocalFallbackScenes(
  topic: string,
  durationSec: number,
  characterPrompt: string,
  characterFlowUrl: string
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

    const anchorPrefix = characterFlowUrl
      ? `Consistent character matching reference (${characterFlowUrl}), `
      : characterPrompt
      ? `${characterPrompt}, `
      : "Consistent main character, ";

    const flowVideoPrompt = `${anchorPrefix}cinematic scene for "${topic}", stage: ${stage}, natural movement, expressive posture, smooth camera motion, 16:9 widescreen, no text or subtitles.`;

    return {
      sceneNumber,
      stage,
      durationSec: sec,
      dialogue,
      flowVideoPrompt,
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

export default function FlowPipelineStudioPage() {
  const [durationSec, setDurationSec] = useState<number>(60);
  const [customDurationInput, setCustomDurationInput] = useState<string>("60");
  const [topic, setTopic] = useState<string>("");

  const [loadingScript, setLoadingScript] = useState<boolean>(false);
  const [scriptTitle, setScriptTitle] = useState<string>("");
  const [scenes, setScenes] = useState<ScriptScene[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [characterPrompt, setCharacterPrompt] = useState<string>(
    suggestCharacterPromptFromTopic("")
  );
  const [characterFlowUrl, setCharacterFlowUrl] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activePreviewIndex, setActivePreviewIndex] = useState<number>(0);
  const [mergedReady, setMergedReady] = useState<boolean>(false);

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

  async function runContentAgent(
    targetTopic: string,
    targetDuration: number,
    overrideCharPrompt?: string
  ) {
    const cleanTopic = targetTopic.trim();
    if (!cleanTopic) return;

    const activeCharPrompt = overrideCharPrompt ?? characterPrompt;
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
          characterFlowUrl: characterFlowUrl.trim(),
          characterPrompt: activeCharPrompt,
        }),
      });

      if (!res.ok) {
        const fallbackScenes = buildLocalFallbackScenes(
          cleanTopic,
          targetDuration,
          activeCharPrompt,
          characterFlowUrl.trim()
        );
        setScriptTitle(`${cleanTopic} — ${targetDuration} sn İçerik Metni`);
        setScenes(fallbackScenes);
        setActivePreviewIndex(0);
        setStatusMessage(
          `Yerel metin agentı devreye girdi: ${targetDuration} sn için ${fallbackScenes.length} sahne hazırlandı.`
        );
        return;
      }

      const data = await res.json();
      const nextScenes: ScriptScene[] = Array.isArray(data.scenes)
        ? data.scenes
        : buildLocalFallbackScenes(
            cleanTopic,
            targetDuration,
            activeCharPrompt,
            characterFlowUrl.trim()
          );

      setScriptTitle(data.title || `${cleanTopic} — ${targetDuration} sn İçerik Metni`);
      setScenes(nextScenes);
      setActivePreviewIndex(0);
      setStatusMessage(
        `${targetDuration} saniyelik süreye göre "${cleanTopic}" için ${nextScenes.length} sahnelik içerik metni hazırlandı.`
      );
    } catch {
      const fallbackScenes = buildLocalFallbackScenes(
        cleanTopic,
        targetDuration,
        activeCharPrompt,
        characterFlowUrl.trim()
      );
      setScriptTitle(`${cleanTopic} — ${targetDuration} sn İçerik Metni`);
      setScenes(fallbackScenes);
      setActivePreviewIndex(0);
      setStatusMessage(
        `Yerel metin agentı ile ${targetDuration} sn için ${fallbackScenes.length} sahne oluşturuldu.`
      );
    } finally {
      setLoadingScript(false);
    }
  }

  function handleTopicChange(val: string) {
    setTopic(val);
    const suggested = suggestCharacterPromptFromTopic(val);
    setCharacterPrompt(suggested);
    if (val.trim().length >= 4) {
      runContentAgent(val, durationSec, suggested);
    }
  }

  function handleSceneVideoUrlChange(sceneNumber: number, url: string) {
    setScenes((prev) =>
      prev.map((sc) =>
        sc.sceneNumber === sceneNumber ? { ...sc, videoUrl: url } : sc
      )
    );
    setMergedReady(false);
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
      `İçerik birleştirme hazır: ${scenes.length} sahne sıralandı (${linkedScenesCount} sahnede video linki bağlı).`
    );
  }

  function handleExportPackage() {
    if (scenes.length === 0) return;
    const payload = {
      title: scriptTitle || topic,
      topic: topic.trim(),
      durationSec,
      character: {
        prompt: characterPrompt,
        flowUrl: characterFlowUrl.trim(),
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
                Google Flow Destekli Video İçerik Stüdyosu
              </h1>
              <p className="text-[11px] text-slate-400">
                Süre → Konu & İçerik Metni Agentı → Flow Karakter Linki → Sahne Video Linkleri → Birleştirme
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
                <span>
                  {loadingScript ? "Yazılıyor..." : "Metni Oluştur"}
                </span>
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-slate-900 border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-300 font-black text-sm">
              <UserCheck className="w-4 h-4" />
              <span>2. Karakter Hazırlığı (Google Flow Linki ile)</span>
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

          <div className="flex flex-wrap items-center gap-2">
            <Link2 className="w-4 h-4 text-sky-400 shrink-0" />
            <input
              type="url"
              value={characterFlowUrl}
              onChange={(e) => setCharacterFlowUrl(e.target.value)}
              placeholder="Google Flow'da ürettiğiniz karakter görsel/video linkini yapıştırın..."
              className="flex-1 min-w-[220px] bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-white outline-none focus:border-sky-400"
            />
            {topic.trim() && (
              <button
                type="button"
                onClick={() => runContentAgent(topic, durationSec)}
                className="bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold px-3 py-2 rounded-xl text-[11px]"
              >
                Karakter Linkiyle Metni Güncelle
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
                  {scenes.length} Sahne • Toplam {durationSec} sn • Bağlı Video Linki:{" "}
                  {linkedScenesCount}/{scenes.length}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMergeContents}
                  className="inline-flex items-center gap-1.5 bg-violet-400 hover:bg-violet-300 text-slate-950 font-black px-4 py-2 rounded-xl transition"
                >
                  <Film className="w-4 h-4" />
                  <span>3. Video İçeriklerini Birleştir</span>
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
                    Birleştirilmiş İçerik Akışı — Sahne #{currentPreviewScene.sceneNumber} (
                    {currentPreviewScene.stage} • {currentPreviewScene.durationSec} sn)
                  </span>
                  <div className="flex items-center gap-1.5">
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

                {currentPreviewScene.videoUrl.trim() ? (
                  <video
                    key={currentPreviewScene.videoUrl}
                    controls
                    playsInline
                    src={currentPreviewScene.videoUrl.trim()}
                    className="w-full max-h-96 rounded-xl bg-black border border-white/10"
                  />
                ) : (
                  <div className="rounded-xl bg-slate-950 border border-white/10 p-6 text-center text-slate-400">
                    Bu sahne için henüz video linki eklenmedi. Aşağıdaki sahne kartından link ekleyebilirsiniz.
                  </div>
                )}

                <p className="text-slate-100 text-xs leading-relaxed bg-slate-950 rounded-xl p-3 border border-white/10">
                  {currentPreviewScene.dialogue}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scenes.map((sc) => (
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
                        Google Flow Sahne Promptu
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

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-emerald-300">
                      Sahne Video Linki (Google Flow)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={sc.videoUrl}
                        onChange={(e) =>
                          handleSceneVideoUrlChange(
                            sc.sceneNumber,
                            e.target.value
                          )
                        }
                        placeholder="https://... video linkini yapıştırın"
                        className="flex-1 bg-slate-950 border border-white/15 rounded-lg px-3 py-1.5 text-white outline-none focus:border-emerald-400"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMergedReady(true);
                          setActivePreviewIndex(sc.sceneNumber - 1);
                        }}
                        className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold px-2.5 py-1.5 rounded-lg text-[11px]"
                      >
                        <Play className="w-3 h-3" />
                        <span>Aç</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
