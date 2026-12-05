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
    "placeholder-key"
);

const VALID_THEMES: StudioTheme[] = [
  "Doğa & Hayvanlar",
  "Bilim & Uzay",
  "Tarih & İcatlar",
];

const VALID_LANGS: StudioLang[] = ["tr", "en", "de", "ar"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const rawTheme = String(body?.theme || "Doğa & Hayvanlar").trim();
    const theme: StudioTheme = VALID_THEMES.includes(rawTheme as StudioTheme)
      ? (rawTheme as StudioTheme)
      : "Doğa & Hayvanlar";

    const topic = String(
      body?.topic || "Arılar Neden Çiçeklerden Vazgeçmez?"
    ).trim();
    const ageGroup = String(body?.age_group || "6-9").trim();
    const targetDurationSec = Math.max(
      120,
      Math.min(1200, Number(body?.target_duration_sec) || 480)
    );

    const targetLanguages: StudioLang[] = Array.isArray(body?.target_languages)
      ? body.target_languages.filter((l: string): l is StudioLang =>
          VALID_LANGS.includes(l as StudioLang)
        )
      : ["tr", "en", "de", "ar"];

    const episodeCode = `EP-3D-${Date.now().toString().slice(-6)}`;

    const orchestrated = runEpisodeOrchestratorAgent({
      theme,
      topic,
      targetLanguages:
        targetLanguages.length > 0 ? targetLanguages : ["tr", "en", "de", "ar"],
      targetDurationSec,
    });

    const projectRow = {
      episode_code: episodeCode,
      theme,
      age_group: ageGroup,
      primary_language: "tr",
      target_languages: orchestrated.youtubeCompliance.languages,
      title_tr: orchestrated.titleTr,
      synopsis_tr: orchestrated.synopsisTr,
      target_duration_sec: orchestrated.totalDurationSec,
      visual_style: "3D Pixar-style family animation",
      coppa_made_for_kids: orchestrated.youtubeCompliance.madeForKids,
      status: "DRAFT_READY",
    };

    const sceneRows = orchestrated.scenes.map((sc) => ({
      episode_code: episodeCode,
      scene_number: sc.scene_number,
      act_name: sc.act_name,
      duration_sec: sc.duration_sec,
      speaker: sc.speaker,
      dialogue_tr: sc.dialogue_tr,
      on_screen_concept_tr: sc.on_screen_concept_tr,
      visual_prompt_3d: sc.visual_prompt_3d,
      camera_note: sc.camera_note,
      sfx_note: sc.sfx_note,
      translations: sc.translations,
      approval_status: "PENDING",
    }));

    const [{ error: projError }, { error: sceneError }] = await Promise.all([
      supabaseAdmin.from("animation_projects").insert([projectRow]),
      supabaseAdmin.from("animation_scenes").insert(sceneRows),
    ]);

    return NextResponse.json({
      ok: true,
      episodeCode,
      project: projectRow,
      agentPipeline: orchestrated.agentPipeline,
      youtubeCompliance: orchestrated.youtubeCompliance,
      totalScenes: sceneRows.length,
      totalDurationSec: orchestrated.totalDurationSec,
      scenes: sceneRows,
      dbSaved: !projError && !sceneError,
      dbWarning: projError?.message || sceneError?.message || null,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Studio episode generation error" },
      { status: 500 }
    );
  }
}
