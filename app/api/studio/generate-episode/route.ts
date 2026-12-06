import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  runEpisodeOrchestratorAgent,
  StudioLang,
  StudioTheme,
} from "@/lib/studio-agents";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "placeholder-key",
  { auth: { persistSession: false } }
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const theme: StudioTheme = body?.theme || "Doğa & Hayvanlar";
    const topic: string = String(body?.topic || "").trim();
    const ageGroup: string = String(body?.ageGroup || body?.age_group || "6-9");
    const requestedDuration = Number(
      body?.targetDurationSec ?? body?.target_duration_sec ?? 480
    );
    const targetDurationSec = Number.isFinite(requestedDuration)
      ? Math.max(60, Math.min(900, Math.round(requestedDuration)))
      : 480;

    const rawLangs: unknown[] = Array.isArray(body?.targetLanguages)
      ? body.targetLanguages
      : Array.isArray(body?.target_languages)
      ? body.target_languages
      : ["tr", "en", "de", "ar"];

    const validLangs: StudioLang[] = ["tr", "en", "de", "ar"];
    const targetLanguages: StudioLang[] = Array.from(
      new Set<StudioLang>([
        "tr",
        ...rawLangs.filter((l): l is StudioLang =>
          validLangs.includes(l as StudioLang)
        ),
      ])
    );

    if (!topic) {
      return NextResponse.json(
        { error: "Lütfen bir bölüm konusu girin." },
        { status: 400 }
      );
    }

    const rawResult = (await runEpisodeOrchestratorAgent({
      theme,
      topic,
      age_group: ageGroup,
      target_duration_sec: targetDurationSec,
      target_languages: targetLanguages,
    })) as Record<string, unknown>;

    const episodeCode = String(
      rawResult.episodeCode || `EP-3D-${Math.floor(100000 + Math.random() * 900000)}`
    );
    const projectObj =
      (rawResult.project as { title_tr?: string; synopsis_tr?: string } | undefined) ||
      {};
    const titleTr = String(
      rawResult.titleTr || projectObj.title_tr || topic
    );
    const synopsisTr = String(
      rawResult.synopsisTr ||
        projectObj.synopsis_tr ||
        `"${theme}" temasında "${topic}" konusunu işleyen 6-9 yaş 3D animasyon bölümü.`
    );
    const finalDurationSec = Number(
      rawResult.totalDurationSec || targetDurationSec
    );
    const scenes = Array.isArray(rawResult.scenes) ? rawResult.scenes : [];

    const youtubeCompliance = (rawResult.youtubeCompliance as {
      madeForKids?: boolean;
      coppaCompliant?: boolean;
      privacyStatus?: string;
    }) || {
      madeForKids: true,
      coppaCompliant: true,
      privacyStatus: "private",
    };

    const agentPipeline = Array.isArray(rawResult.agentPipeline)
      ? rawResult.agentPipeline
      : [
          "ScenarioOrchestratorAgent",
          "UniqueDialogueAgent",
          "Nature3DEnvironmentAgent",
          "CoppaComplianceAgent",
        ];

    // İsteğe bağlı Supabase kaydı (hata verirse akışı kesmez)
    try {
      await supabaseAdmin.from("studio_episodes").upsert(
        {
          episode_code: episodeCode,
          theme,
          topic,
          title_tr: titleTr,
          synopsis_tr: synopsisTr,
          target_duration_sec: finalDurationSec,
          made_for_kids: true,
          coppa_compliant: true,
          privacy_status: "private",
          scenes_json: scenes,
        },
        { onConflict: "episode_code" }
      );
    } catch {
      // Tablo yoksa sessiz geç
    }

    return NextResponse.json({
      episodeCode,
      titleTr,
      synopsisTr,
      totalDurationSec: finalDurationSec,
      youtubeCompliance,
      agentPipeline,
      project: {
        title_tr: titleTr,
        synopsis_tr: synopsisTr,
      },
      scenes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Bölüm senaryosu üretilirken hata oluştu: " + String(err) },
      { status: 500 }
    );
  }
}
