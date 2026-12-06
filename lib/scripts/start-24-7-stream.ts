import { spawn } from "child_process";
import {
  buildFfmpegRtmpArgs,
  getActiveStreamBulletins,
  getDefaultStreamConfig,
} from "../lib/stream-worker";

const config = getDefaultStreamConfig();
const fallbackClipPath =
  process.env.STREAM_FALLBACK_VIDEO || "./public/loop-news-stage.mp4";

let isShuttingDown = false;
let currentChild: ReturnType<typeof spawn> | null = null;

async function syncNewsLoop() {
  while (!isShuttingDown) {
    try {
      const data = await getActiveStreamBulletins();
      console.log(
        `[NEWS-SYNC] ${new Date().toISOString()} | Aktif bülten: ${
          data.bulletins.length
        } | Kaynaklar: ${data.activeSources.join(", ") || "Yedek"}`
      );
    } catch (err) {
      console.error("[NEWS-SYNC] Güncelleme hatası:", err);
    }
    await new Promise((r) => setTimeout(r, 180_000));
  }
}

function startFfmpegStream() {
  if (isShuttingDown) return;

  if (!config.streamKey) {
    console.warn(
      "[RTMP-WORKER] YOUTUBE_STREAM_KEY tanımlı değil. Lütfen ortam değişkenini ayarlayın."
    );
    setTimeout(startFfmpegStream, 10_000);
    return;
  }

  const args = buildFfmpegRtmpArgs({
    inputSource: fallbackClipPath,
    inputIsPipe: false,
    config,
  });

  console.log("[RTMP-WORKER] YouTube Live RTMP yayını başlatılıyor...");
  currentChild = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });

  currentChild.stderr?.on("data", (chunk) => {
    const line = String(chunk).trim();
    if (line.includes("frame=") || line.toLowerCase().includes("error")) {
      console.log("[FFMPEG]", line.slice(0, 180));
    }
  });

  currentChild.on("exit", (code, signal) => {
    currentChild = null;
    if (isShuttingDown) return;
    console.warn(
      `[RTMP-WORKER] Yayın sonlandı (code=${code}, signal=${signal}). ${config.reconnectDelayMs}ms sonra yeniden bağlanacak...`
    );
    setTimeout(startFfmpegStream, config.reconnectDelayMs);
  });
}

process.on("SIGINT", () => {
  isShuttingDown = true;
  currentChild?.kill("SIGTERM");
  process.exit(0);
});

process.on("SIGTERM", () => {
  isShuttingDown = true;
  currentChild?.kill("SIGTERM");
  process.exit(0);
});

syncNewsLoop();
startFfmpegStream();
