import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { StudioLang } from "@/lib/studio-agents";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "placeholder-key"
);

const VALID_LANGS: StudioLang[] = ["tr", "en", "de", "ar"];

function formatSrtTime(totalSec: number): string {
  const safeSec = Math.max(0, totalSec);
  const hours = Math.floor(safeSec / 3600);
  const minutes = Math.floor((safeSec % 3600) / 60);
  const seconds = Math.floor(safeSec % 60);
  const millis = Math.floor((safeSec - Math.floor(safeSec)) * 1000);

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const pad3 = (n: number) => String(n).padStart(3, "0");

  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)},${pad3(millis)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const episodeCode = String(body?.episode_code || "").trim();
    const rawLang = String(body?.language || "tr").trim();
    const language: StudioLang = VALID_LANGS.includes(rawLang as StudioLang)
      ? (rawLang as StudioLang)
      : "tr";

    const titleTr = String(body?.title_tr || episodeCode || "3D Bölüm").trim();
    const scenes = Array.isArray(body?.scenes) ? body.scenes : [];
    const audioByScene =
      body?.audioByScene && typeof body.audioByScene === "object"
        ? body.audioByScene
        : {};
    const renderByScene =
      body?.renderByScene && typeof body.renderByScene === "object"
        ? body.renderByScene
        : {};

    if (!episodeCode || scenes.length === 0) {
      return NextResponse.json(
        { error: "Birleştirilecek bölüm veya sahne bulunamadı." },
        { status: 400 }
      );
    }

    let cursorSec = 0;
    const srtBlocks: string[] = [];
    const timeline = scenes.map((sc: any) => {
      const duration = Number(sc.duration_sec || 10);
      const startSec = cursorSec;
      const endSec = cursorSec + duration;
      cursorSec = endSec;

      const text =
        language === "tr"
          ? sc.dialogue_tr
          : sc.translations?.[language]?.dialogue || sc.dialogue_tr;

      const concept =
        language === "tr"
          ? sc.on_screen_concept_tr
          : sc.translations?.[language]?.concept || sc.on_screen_concept_tr;

      srtBlocks.push(
        `${sc.scene_number}\n${formatSrtTime(startSec)} --> ${formatSrtTime(
          endSec
        )}\n[${sc.speaker}] ${text}`
      );

      return {
        scene_number: sc.scene_number,
        act_name: sc.act_name,
        speaker: sc.speaker,
        start_sec: startSec,
        end_sec: endSec,
        duration_sec: duration,
        concept,
        dialogue: text,
        visual_prompt_3d: sc.visual_prompt_3d,
        camera_note: sc.camera_note,
        audio_url: audioByScene[sc.scene_number]?.audio_url || null,
        preview_image_url:
          renderByScene[sc.scene_number]?.preview_image_url || null,
      };
    });

    if (episodeCode) {
      await supabaseAdmin
        .from("animation_projects")
        .update({ status: "EXPORT_READY" })
        .eq("episode_code", episodeCode);
    }

    return NextResponse.json({
      ok: true,
      episodeCode,
      titleTr,
      language,
      resolution: "1280x720",
      fps: 30,
      totalDurationSec: cursorSec,
      srtContent: srtBlocks.join("\n\n"),
      timeline,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Video export manifest error" },
      { status: 500 }
    );
  }
}
