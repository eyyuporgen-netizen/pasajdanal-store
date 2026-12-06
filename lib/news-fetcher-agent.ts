import {
  AnchorBulletinItem,
  buildBulletinQueue,
  NewsRegion,
  RawNewsItem,
} from "./news-anchor-agent";

export interface NewsSourceConfig {
  id: string;
  name: string;
  region: NewsRegion;
  rssUrl: string;
  isBreakingDefault?: boolean;
}

export const DEFAULT_NEWS_SOURCES: NewsSourceConfig[] = [
  {
    id: "tr-aa-gundem",
    name: "Anadolu Ajansı (Gündem)",
    region: "TR",
    rssUrl: "https://www.aa.com.tr/tr/rss/default?cat=guncel",
    isBreakingDefault: true,
  },
  {
    id: "tr-trt-haber",
    name: "TRT Haber",
    region: "TR",
    rssUrl: "https://www.trthaber.com/son_dakika.rss",
    isBreakingDefault: true,
  },
  {
    id: "world-bbc",
    name: "BBC News World",
    region: "WORLD",
    rssUrl: "https://feeds.bbci.co.uk/news/world/rss.xml",
  },
  {
    id: "world-aljazeera",
    name: "Al Jazeera News",
    region: "WORLD",
    rssUrl: "https://www.aljazeera.com/xml/rss/all.xml",
  },
];

function stripHtmlAndCdata(input: string): string {
  return (input || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const match = block.match(regex);
  return match ? stripHtmlAndCdata(match[1]) : "";
}

export function parseRssToRawItems(
  xmlText: string,
  source: NewsSourceConfig,
  limitPerSource = 8
): RawNewsItem[] {
  if (!xmlText || !xmlText.includes("<item")) return [];

  const itemBlocks = xmlText.match(/<item[\s\S]*?<\/item>/gi) || [];
  const results: RawNewsItem[] = [];

  for (let i = 0; i < Math.min(itemBlocks.length, limitPerSource); i++) {
    const block = itemBlocks[i];
    const title = extractTag(block, "title");
    const description = extractTag(block, "description");
    const link = extractTag(block, "link");
    const pubDate = extractTag(block, "pubDate") || new Date().toISOString();

    if (!title) continue;

    const cleanSummary =
      description && description !== title
        ? description.slice(0, 260)
        : `${title}.`;

    results.push({
      id: `${source.id}-${Buffer.from(link || title).toString("base64").slice(0, 16)}`,
      region: source.region,
      title,
      summary: cleanSummary,
      sourceName: source.name,
      sourceUrl: link,
      publishedAt: pubDate,
      isBreaking: Boolean(source.isBreakingDefault && i < 2),
    });
  }

  return results;
}

export async function fetchLiveBulletinQueue(
  sources: NewsSourceConfig[] = DEFAULT_NEWS_SOURCES
): Promise<{
  bulletins: AnchorBulletinItem[];
  fetchedAt: string;
  activeSources: string[];
  failedSources: string[];
}> {
  const activeSources: string[] = [];
  const failedSources: string[] = [];
  const allRawItems: RawNewsItem[] = [];

  await Promise.all(
    sources.map(async (src) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 8000);

        const res = await fetch(src.rssUrl, {
          signal: controller.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; LiveNewsAnchorBot/1.0)",
          },
          cache: "no-store",
        });

        clearTimeout(timer);

        if (!res.ok) {
          failedSources.push(src.name);
          return;
        }

        const xml = await res.text();
        const parsed = parseRssToRawItems(xml, src);
        if (parsed.length > 0) {
          activeSources.push(src.name);
          allRawItems.push(...parsed);
        } else {
          failedSources.push(src.name);
        }
      } catch {
        failedSources.push(src.name);
      }
    })
  );

  const bulletins = buildBulletinQueue(allRawItems);

  return {
    bulletins,
    fetchedAt: new Date().toISOString(),
    activeSources,
    failedSources,
  };
}
