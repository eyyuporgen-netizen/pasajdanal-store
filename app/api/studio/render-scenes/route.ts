import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { runSceneRenderAgent } from "@/lib/studio-agents";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "placeholder-key"
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const episodeCode = String(body?.episode_code || "").trim();
    const targetSceneNumber =
      typeof body?.scene_number === "number" ? body.scene_number : null;

    let scenesToRender = Array.isArray(body?.scenes) ? body.scenes : [];

    if (scenesToRender.length === 0 && episodeCode) {
      const { data: dbScenes } = await supabaseAdmin
        .from("animation_scenes")
        .select("*")
        .eq("episode_code", episodeCode)
        .order("scene_number", { ascending: true });

      if (Array.isArray(dbScenes)) {
        scenesToRender = dbScenes;
      }
    }

    if (targetSceneNumber !== null) {
      scenesToRender = scenesToRender.filter(
        (s: any) => Number(s.scene_number) === targetSceneNumber
      );
    }

    if (scenesToRender.length === 0) {
      return NextResponse.json(
        { error: "Render edilecek sahne bulunamadı." },
        { status: 400 }
      );
    }

    const rendered = await runSceneRenderAgent({
      episodeCode,
      scenes: scenesToRender,
    });

    if (episodeCode) {
      for (const item of rendered) {
        await supabaseAdmin
          .from("animation_scenes")
          .update({
            video_url: item.video_url,
            approval_status: "RENDER_READY",
          })
          .eq("episode_code", episodeCode)
          .eq("scene_number", item.scene_number);
      }

      if (targetSceneNumber === null) {
        await supabaseAdmin
          .from("animation_projects")
          .update({ status: "RENDERING" })
          .eq("episode_code", episodeCode);
      }
    }

    return NextResponse.json({
      ok: true,
      episodeCode,
      sceneNumber: targetSceneNumber,
      totalScenesRendered: rendered.length,
      renderedItems: rendered,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Scene render error" },
      { status: 500 }
    );
  }
}
