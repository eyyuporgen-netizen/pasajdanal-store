import { NextResponse } from "next/server";
import { fetchLiveBulletinQueue } from "@/lib/news-fetcher-agent";

export async function GET() {
  try {
    const data = await fetchLiveBulletinQueue();
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Canlı haber akışı alınamadı: " + String(err) },
      { status: 500 }
    );
  }
}
