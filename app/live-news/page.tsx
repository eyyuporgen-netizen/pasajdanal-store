"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Radio,
  Globe2,
  MapPin,
  Volume2,
  VolumeX,
  SkipForward,
  RefreshCw,
  ExternalLink,
  Clock,
} from "lucide-react";

type NewsRegion = "TR" | "WORLD";

interface AnchorBulletinItem {
  id: string;
  region: NewsRegion;
  isBreaking: boolean;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  headline: string;
  tickerText: string;
  anchorScript: string;
  estimatedReadSec: number;
}

interface FeedResponse {
  bulletins: AnchorBulletinItem[];
  fetchedAt: string;
  activeSources: string[];
  failedSources: string[];
}

const FALLBACK_BULLETINS: AnchorBulletinItem[] = [
  {
    id: "fallback-tr-1",
    region: "TR",
    isBreaking: true,
    sourceName: "TRT Haber",
    sourceUrl: "https://www.trthaber.com",
    publishedAt: new Date().toISOString(),
    headline: "Türkiye gündeminde ekonomi ve altyapı başlıkları öne çıkıyor",
    tickerText:
      "SON DAKİKA • TÜRKİYE: Türkiye gündeminde ekonomi ve altyapı başlıkları öne çıkıyor [TRT Haber]",
    anchorScript:
      "Son dakika, Türkiye gündeminden bir gelişme. Türkiye gündeminde ekonomi ve altyapı başlıkları öne çıkıyor. Kaynak: TRT Haber.",
    estimatedReadSec: 8,
  },
  {
    id: "fallback-world-1",
    region: "WORLD",
    isBreaking: false,
    sourceName: "BBC News World",
    sourceUrl: "https://www.bbc.com/news/world",
    publishedAt: new Date().toISOString(),
    headline: "Küresel piyasalarda enerji ve ticaret gelişmeleri izleniyor",
    tickerText:
      "DÜNYA: Küresel piyasalarda enerji ve ticaret gelişmeleri izleniyor [BBC News World]",
    anchorScript:
      "Dünya gündeminden öne çıkan gelişme. Küresel piyasalarda enerji ve ticaret gelişmeleri izleniyor. Kaynak: BBC News World.",
    estimatedReadSec: 8,
  },
];

export default function LiveNewsAnchorPage() {
  const [bulletins, setBulletins] = useState<AnchorBulletinItem[]>(
    FALLBACK_BULLETINS
  );
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [regionFilter, setRegionFilter] = useState<"ALL" | NewsRegion>("ALL");
  const [activeSources, setActiveSources] = useState<string[]>([]);
  const [isLoadingFeed, setIsLoadingFeed] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [liveClock, setLiveClock] = useState<string>("");

  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visibleBulletins =
    regionFilter === "ALL"
      ? bulletins
      : bulletins.filter((b) => b.region === regionFilter);

  const currentBulletin =
    visibleBulletins[activeIndex % Math.max(1, visibleBulletins.length)] ||
    FALLBACK_BULLETINS[0];

  const loadFeed = useCallback(async () => {
    setIsLoadingFeed(true);
    try {
      const res = await fetch("/api/news/feed", { cache: "no-store" });
      if (!res.ok) return;
      const data: FeedResponse = await res.json();
      if (Array.isArray(data.bulletins) && data.bulletins.length > 0) {
        setBulletins(data.bulletins);
        setActiveSources(data.activeSources || []);
      }
    } catch {
      // Mevcut veya yedek bülten akışı korunur
    } finally {
      setIsLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    const interval = setInterval(loadFeed, 180_000);
    return () => clearInterval(interval);
  }, [loadFeed]);

  useEffect(() => {
    const updateClock = () => {
      try {
        const now = new Date();
        setLiveClock(
          now.toLocaleTimeString("tr-TR", {
            timeZone: "Europe/Istanbul",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      } catch {
        setLiveClock("");
      }
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const goNextBulletin = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setActiveIndex((prev) =>
      visibleBulletins.length > 0 ? (prev + 1) % visibleBulletins.length : 0
    );
  }, [visibleBulletins.length]);

  useEffect(() => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (voiceEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(currentBulletin.anchorScript);
      utterance.lang = "tr-TR";
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        advanceTimerRef.current = setTimeout(goNextBulletin, 1500);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        advanceTimerRef.current = setTimeout(
          goNextBulletin,
          currentBulletin.estimatedReadSec * 1000
        );
      };
      window.speechSynthesis.speak(utterance);
    } else {
      setIsSpeaking(false);
      advanceTimerRef.current = setTimeout(
        goNextBulletin,
        currentBulletin.estimatedReadSec * 1000
      );
    }

    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, [currentBulletin, voiceEnabled, goNextBulletin]);

  const combinedTickerLine = visibleBulletins
    .map((item) => item.tickerText)
    .join("   ///   ");

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      {/* ÜST YAYIN BARI */}
      <header className="border-b border-white/10 bg-slate-900/95 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 bg-rose-600 text-white font-black text-xs px-2.5 py-1 rounded-md tracking-wider">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>7/24 CANLI</span>
          </span>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white">
              Türkiye & Dünya Son Dakika Haber Spikeri
            </h1>
            <p className="text-[11px] text-slate-400">
              Kaynak Gösteren Otomatik Haber Bülteni
              {activeSources.length > 0 ? ` • ${activeSources.length} Aktif Kaynak` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-lg">
            {(["ALL", "TR", "WORLD"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setRegionFilter(tab);
                  setActiveIndex(0);
                }}
                className={`px-2.5 py-1 rounded-md font-bold transition ${
                  regionFilter === tab
                    ? "bg-amber-400 text-slate-950"
                    : "text-slate-300 hover:bg-slate-700"
                }`}
              >
                {tab === "ALL" ? "Tümü" : tab === "TR" ? "Türkiye" : "Dünya"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
              voiceEnabled
                ? "bg-emerald-400 text-slate-950"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {voiceEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>Spiker Sesi Açık</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span>Spiker Sesi Kapalı</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={goNextBulletin}
            className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-white font-bold px-3 py-1.5 rounded-lg"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Sonraki Haber</span>
          </button>

          <button
            type="button"
            onClick={loadFeed}
            disabled={isLoadingFeed}
            className="inline-flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold px-3 py-1.5 rounded-lg"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoadingFeed ? "animate-spin" : ""}`}
            />
            <span>Yenile</span>
          </button>

          <div className="inline-flex items-center gap-1.5 bg-slate-950 border border-white/10 px-3 py-1.5 rounded-lg font-mono font-bold text-amber-300">
            <Clock className="w-3.5 h-3.5" />
            <span>{liveClock || "00:00:00"}</span>
          </div>
        </div>
      </header>

      {/* ANA YAYIN SAHNESİ */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* SOL: AI SPİKER / AVATAR PANELİ */}
        <section className="lg:col-span-4 rounded-2xl bg-slate-900 border border-white/10 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                AI Haber Spikeri
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  isSpeaking
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {isSpeaking ? "Bülten Okuyor" : "Yayında"}
              </span>
            </div>

            <div className="aspect-video lg:aspect-[4/4] rounded-xl bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 border border-white/10 flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
              <div
                className={`w-24 h-24 rounded-full bg-amber-400/15 border-2 flex items-center justify-center transition-transform duration-300 ${
                  isSpeaking
                    ? "border-emerald-400 scale-105"
                    : "border-amber-400/60"
                }`}
              >
                <span className="text-3xl font-black text-amber-300">AI</span>
              </div>
              <p className="mt-3 text-sm font-black text-white">
                Dijital Haber Sunucusu
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Kaynaklı Bülten • 7/24 Akış
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-white/10 p-3 text-xs space-y-1.5">
            <div className="text-[11px] font-bold text-amber-300">
              Spiker Okuma Metni
            </div>
            <p className="text-slate-200 leading-relaxed">
              {currentBulletin.anchorScript}
            </p>
          </div>
        </section>

        {/* SAĞ: AKTİF HABER KARTI VE KAYNAK BİLGİSİ */}
        <section className="lg:col-span-8 rounded-2xl bg-slate-900 border border-white/10 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {currentBulletin.isBreaking && (
                  <span className="bg-rose-600 text-white font-black text-[11px] px-2.5 py-1 rounded-md">
                    SON DAKİKA
                  </span>
                )}
                <span className="inline-flex items-center gap-1 bg-slate-800 text-sky-300 font-bold text-xs px-2.5 py-1 rounded-md">
                  {currentBulletin.region === "TR" ? (
                    <>
                      <MapPin className="w-3.5 h-3.5" />
                      <span>TÜRKİYE</span>
                    </>
                  ) : (
                    <>
                      <Globe2 className="w-3.5 h-3.5" />
                      <span>DÜNYA</span>
                    </>
                  )}
                </span>
              </div>

              <span className="text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-3 py-1 rounded-full">
                Kaynak: {currentBulletin.sourceName}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug">
              {currentBulletin.headline}
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed bg-slate-950/80 border border-white/10 rounded-xl p-4">
              {currentBulletin.anchorScript}
            </p>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-slate-400">
              Bülten Sırası:{" "}
              <strong className="text-white">
                {(activeIndex % Math.max(1, visibleBulletins.length)) + 1} /{" "}
                {visibleBulletins.length}
              </strong>
            </div>

            {currentBulletin.sourceUrl && (
              <a
                href={currentBulletin.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 font-bold"
              >
                <span>Haber Kaynağına Git</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </section>
      </main>

      {/* EN ALT: KAYAN CANLI ALT BANT (TICKER) */}
      <footer className="border-t border-white/15 bg-slate-900 overflow-hidden">
        <div className="flex items-center">
          <div className="shrink-0 bg-amber-400 text-slate-950 font-black text-xs px-4 py-2.5 tracking-wider z-10">
            SON DAKİKA AKIŞI
          </div>
          <div className="flex-1 overflow-hidden py-2.5 px-3">
            <div className="whitespace-nowrap text-xs font-bold text-slate-100">
              {combinedTickerLine}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
