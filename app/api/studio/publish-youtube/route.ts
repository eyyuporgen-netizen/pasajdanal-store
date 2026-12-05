import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  runYoutubeCoppaPublishAgent,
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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const episodeCode = String(body?.episode_code || "").trim();
    const rawTheme = String(body?.theme || "Doğa & Hayvanlar").trim();
    const theme: StudioTheme = VALID_THEMES.includes(rawTheme as StudioTheme)
      ? (rawTheme as StudioTheme)
      : "Doğa & Hayvanlar";
    const topic = String(
      body?.topic || "Arılar Neden Çiçeklerden Vazgeçmez?"
    ).trim();
    const titleTr = String(
      body?.title_tr || `${topic} — ${theme} (6–9 Yaş)`
    ).trim();

    let scenesForPublish = Array.isArray(body?.scenes) ? body.scenes : [];

    if (scenesForPublish.length === 0 && episodeCode) {
      const { data: dbScenes } = await supabaseAdmin
        .from("animation_scenes")
        .select("scene_number, act_name, duration_sec")
        .eq("episode_code", episodeCode)
        .order("scene_number", { ascending: true });

      if (Array.isArray(dbScenes)) {
        scenesForPublish = dbScenes;
      }
    }

    const publishResult = await runYoutubeCoppaPublishAgent({
      episodeCode,
      theme,
      topic,
      titleTr,
      scenes: scenesForPublish,
    });

    if (episodeCode) {
      await supabaseAdmin
        .from("animation_projects")
        .update({
          status: "PUBLISHED",
          coppa_made_for_kids: true,
        })
        .eq("episode_code", episodeCode);
    }

    return NextResponse.json({
      ok: true,
      ...publishResult,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "YouTube publish error" },
      { status: 500 }
    );
  }
}
