import { NextResponse } from "next/server";
import { fetchLiveBulletinQueue } from "@/lib/news-fetcher-agent";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await fetchLiveBulletinQueue();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: "Canlı haber akışı alınamadı: " + String(err) },
      { status: 500 }
    );
  }
}
