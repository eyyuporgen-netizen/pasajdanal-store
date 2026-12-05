import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { runVoiceAudioAgent, StudioLang } from "@/lib/studio-agents";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "placeholder-key"
);

const VALID_LANGS: StudioLang[] = ["tr", "en", "de", "ar"];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const episodeCode = String(body?.episode_code || "").trim();
    const rawLang = String(body?.language || "tr").trim();
    const language: StudioLang = VALID_LANGS.includes(rawLang as StudioLang)
      ? (rawLang as StudioLang)
      : "tr";

    const incomingScenes = Array.isArray(body?.scenes) ? body.scenes : [];

    let scenesToProcess = incomingScenes;

    if (scenesToProcess.length === 0 && episodeCode) {
      const { data: dbScenes } = await supabaseAdmin
        .from("animation_scenes")
        .select("*")
        .eq("episode_code", episodeCode)
        .order("scene_number", { ascending: true });

      if (Array.isArray(dbScenes)) {
        scenesToProcess = dbScenes;
      }
    }

    if (scenesToProcess.length === 0) {
      return NextResponse.json(
        { error: "Seslendirilecek sahne bulunamadı." },
        { status: 400 }
      );
    }

    const synthesized = await runVoiceAudioAgent({
      scenes: scenesToProcess,
      language,
    });

    if (episodeCode) {
      for (const item of synthesized) {
        const updatePayload: Record<string, any> = {
          audio_url:
            item.audio_url ||
            `studio-audio://${episodeCode}/${language}/scene-${item.scene_number}.mp3`,
        };

        await supabaseAdmin
          .from("animation_scenes")
          .update(updatePayload)
          .eq("episode_code", episodeCode)
          .eq("scene_number", item.scene_number);
      }

      await supabaseAdmin
        .from("animation_projects")
        .update({ status: "AUDIO_READY" })
        .eq("episode_code", episodeCode);
    }

    const totalEstimatedSpeechSec = Number(
      synthesized
        .reduce((acc, s) => acc + s.estimated_speech_sec, 0)
        .toFixed(1)
    );

    return NextResponse.json({
      ok: true,
      episodeCode,
      language,
      totalScenesSynthesized: synthesized.length,
      totalEstimatedSpeechSec,
      audioItems: synthesized,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Audio synthesis error" },
      { status: 500 }
    );
  }
}
