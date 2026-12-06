import { fetchLiveBulletinQueue } from "./news-fetcher-agent";
import { AnchorBulletinItem } from "./news-anchor-agent";

export interface StreamConfig {
  rtmpUrl: string;
  streamKey: string;
  fps: number;
  videoBitrate: string;
  audioBitrate: string;
  reconnectDelayMs: number;
}

export function getDefaultStreamConfig(): StreamConfig {
  return {
    rtmpUrl:
      process.env.YOUTUBE_RTMP_URL || "rtmps://a.rtmp.youtube.com/live2",
    streamKey: process.env.YOUTUBE_STREAM_KEY || "",
    fps: Number(process.env.STREAM_FPS || 30),
    videoBitrate: process.env.STREAM_VIDEO_BITRATE || "2500k",
    audioBitrate: process.env.STREAM_AUDIO_BITRATE || "128k",
    reconnectDelayMs: Number(process.env.STREAM_RECONNECT_DELAY_MS || 3000),
  };
}

export function buildFfmpegRtmpArgs(params: {
  inputSource: string;
  inputIsPipe?: boolean;
  config: StreamConfig;
}): string[] {
  const { inputSource, inputIsPipe = false, config } = params;
  const targetUrl = `${config.rtmpUrl.replace(/\/+$/, "")}/${config.streamKey}`;

  const inputArgs = inputIsPipe
    ? ["-f", "image2pipe", "-framerate", String(config.fps), "-i", "-"]
    : ["-re", "-stream_loop", "-1", "-i", inputSource];

  return [
    ...inputArgs,
    "-f",
    "lavfi",
    "-i",
    "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-tune",
    "zerolatency",
    "-pix_fmt",
    "yuv420p",
    "-r",
    String(config.fps),
    "-b:v",
    config.videoBitrate,
    "-maxrate",
    config.videoBitrate,
    "-bufsize",
    "5000k",
    "-g",
    String(config.fps * 2),
    "-c:a",
    "aac",
    "-b:a",
    config.audioBitrate,
    "-ar",
    "44100",
    "-shortest",
    "-f",
    "flv",
    targetUrl,
  ];
}

export async function getActiveStreamBulletins(): Promise<{
  bulletins: AnchorBulletinItem[];
  fetchedAt: string;
  activeSources: string[];
}> {
  const feed = await fetchLiveBulletinQueue();
  return {
    bulletins: feed.bulletins,
    fetchedAt: feed.fetchedAt,
    activeSources: feed.activeSources,
  };
}
