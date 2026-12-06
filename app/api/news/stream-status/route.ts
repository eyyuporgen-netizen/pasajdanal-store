import { NextResponse } from "next/server";
import {
  getActiveStreamBulletins,
  getDefaultStreamConfig,
} from "@/lib/stream-worker";

export async function GET() {
  try {
    const config = getDefaultStreamConfig();
    const feed = await getActiveStreamBulletins();

    return NextResponse.json(
      {
        streamConfigured: Boolean(config.streamKey),
        rtmpUrl: config.rtmpUrl,
        fps: config.fps,
        videoBitrate: config.videoBitrate,
        bulletinCount: feed.bulletins.length,
        activeSources: feed.activeSources,
        fetchedAt: feed.fetchedAt,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: "Yayın durumu alınamadı: " + String(err) },
      { status: 500 }
    );
  }
}
