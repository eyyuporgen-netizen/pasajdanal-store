export type NewsRegion = "TR" | "WORLD";

export interface RawNewsItem {
  id: string;
  region: NewsRegion;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  isBreaking?: boolean;
}

export interface AnchorBulletinItem {
  id: string;
  region: NewsRegion;
  isBreaking: boolean;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  headline: string;
  tickerText: string;
  anchorScript: string;
  estimatedReadSec: number;
}

export function buildAnchorBulletin(raw: RawNewsItem): AnchorBulletinItem | null {
  const title = (raw.title || "").trim();
  const summary = (raw.summary || "").trim();
  const sourceName = (raw.sourceName || "").trim();
  const sourceUrl = (raw.sourceUrl || "").trim();

  // Kaynağı eksik olan haberi bültene alma
  if (!title || !sourceName) {
    return null;
  }

  const regionLabel = raw.region === "TR" ? "Türkiye" : "Dünya";
  const prefix = raw.isBreaking
    ? `Son dakika, ${regionLabel} gündeminden bir gelişme.`
    : `${regionLabel} gündeminden öne çıkan gelişme.`;

  const bodyText = summary || title;
  const anchorScript = `${prefix} ${bodyText} Kaynak: ${sourceName}.`;

  const wordCount = anchorScript.split(/\s+/).filter(Boolean).length;
  const estimatedReadSec = Math.max(5, Math.round(wordCount * 0.45));

  const tickerText = `${raw.isBreaking ? "SON DAKİKA • " : ""}${
    raw.region === "TR" ? "TÜRKİYE" : "DÜNYA"
  }: ${title} [${sourceName}]`;

  return {
    id: raw.id,
    region: raw.region,
    isBreaking: Boolean(raw.isBreaking),
    sourceName,
    sourceUrl,
    publishedAt: raw.publishedAt,
    headline: title,
    tickerText,
    anchorScript,
    estimatedReadSec,
  };
}

export function buildBulletinQueue(items: RawNewsItem[]): AnchorBulletinItem[] {
  const seenIds = new Set<string>();
  const queue: AnchorBulletinItem[] = [];

  for (const item of items) {
    if (!item?.id || seenIds.has(item.id)) continue;
    const bulletin = buildAnchorBulletin(item);
    if (bulletin) {
      seenIds.add(item.id);
      queue.push(bulletin);
    }
  }

  // Son dakika haberleri öne al
  return queue.sort((a, b) => Number(b.isBreaking) - Number(a.isBreaking));
}
