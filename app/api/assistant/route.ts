import { NextRequest, NextResponse } from "next/server";

export function detectLanguageFromText(
  text: string,
  fallback: "tr" | "en" | "de" | "ar" = "tr"
): "tr" | "en" | "de" | "ar" {
  const clean = (text || "").trim();
  if (!clean) return fallback;

  if (/[\u0600-\u06FF]/.test(clean)) return "ar";
  if (/[çğıöşüÇĞİÖŞÜ]/.test(clean)) return "tr";

  const lower = clean.toLowerCase();
  const trWords = [
    "merhaba",
    "selam",
    "ürün",
    "fiyat",
    "kargo",
    "sipariş",
    "nasıl",
    "yardım",
    "talep",
    "iade",
    "stok",
    "türkçe",
    "sepet",
    "adet",
    "törpü",
    "almak",
    "istiyorum",
  ];
  const deWords = [
    "hallo",
    "guten",
    "produkt",
    "preis",
    "versand",
    "bestellung",
    "hilfe",
    "wie",
    "deutsch",
    "anfrage",
    "warenkorb",
  ];
  const enWords = [
    "hello",
    "hi",
    "product",
    "price",
    "shipping",
    "order",
    "help",
    "how",
    "english",
    "support",
    "ticket",
    "cart",
    "add",
  ];

  if (trWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower))) return "tr";
  if (deWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower))) return "de";
  if (enWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower))) return "en";

  return fallback;
}

function searchCatalogItems(catalog: any[], query: string) {
  const cleanQ = (query || "")
    .toLowerCase()
    .replace(/almak|istiyorum|var mı|nedir|kaç para|sepete|ekle|adet/gi, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim();

  const tokens = cleanQ
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);

  if (tokens.length === 0) return [];

  return catalog
    .map((item) => {
      const hay =
        `${item.title || ""} ${item.category || ""} ${item.sku || ""} ${item.barcode || ""}`.toLowerCase();
      let score = 0;
      if (cleanQ && hay.includes(cleanQ)) score += 10;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 3;
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}

function parseDataUrl(dataUrl?: string) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = String(body?.message || "").trim();
    const imageDataUrl = typeof body?.imageDataUrl === "string" ? body.imageDataUrl : "";
    const catalog = Array.isArray(body?.catalog) ? body.catalog : [];
    const fallbackLocale = (["tr", "en", "de", "ar"].includes(body?.locale)
      ? body.locale
      : "tr") as "tr" | "en" | "de" | "ar";

    const replyLang = detectLanguageFromText(message, fallbackLocale);
    const matchedProducts = searchCatalogItems(catalog, message);
    const selectedProduct = body?.selectedProduct || null;

    const catalogLines = catalog
      .slice(0, 80)
      .map(
        (p: any) =>
          `- ${p.title} | SKU:${p.sku || "-"} | Cat:${p.category || "-"} | Price:${p.price} | Stock:${p.stock}`
      )
      .join("\n");

    const siteMatchesText =
      matchedProducts.length > 0
        ? matchedProducts
            .slice(0, 6)
            .map(
              (p: any) =>
                `• ${p.title} — ${p.price} (Stok: ${p.stock}, Kategori: ${p.category})`
            )
            .join("\n")
        : "";

    const systemPrompt = [
      `You are Kadir, the live AI shopping & support assistant for PASAJDANAL (pasajdanal.com).`,
      `Never include "(PASAJDANAL LLC USA)" in your greetings or brand intro.`,
      `Always reply in ${replyLang.toUpperCase()} matching the user's language.`,
      `Act like a knowledgeable, helpful human assistant with full awareness of the site's products and tools:`,
      `- Full catalog search (products, categories, prices, stock).`,
      `- Interactive 3D hologram viewer on product modal (360° drag rotation, zoom, auto-spin).`,
      `- Photo search & image attachment in chat (first check store catalog, then analyze product features in detail).`,
      `- Voice commands: customers can ask Kadir to add a selected product to cart with a specific quantity (e.g. "sepete 3 adet ekle").`,
      `- Callback / support ticket creation when requested.`,
      selectedProduct
        ? `Currently selected product on screen: ${selectedProduct.title} (${selectedProduct.price}, SKU: ${selectedProduct.sku})`
        : "",
      matchedProducts.length > 0
        ? `Matching store products found for this query:\n${siteMatchesText}`
        : "",
      `Store catalog index:\n${catalogLines || "No products loaded."}`,
    ]
      .filter(Boolean)
      .join("\n");

    const parsedImg = parseDataUrl(imageDataUrl);
    const geminiKey = process.env.GEMINI_API_KEY;

    if (geminiKey) {
      const parts: any[] = [];
      if (parsedImg) {
        parts.push({
          inlineData: {
            mimeType: parsedImg.mimeType,
            data: parsedImg.data,
          },
        });
      }
      parts.push({
        text:
          message ||
          (replyLang === "en"
            ? "Analyze this image, check if similar products exist in the store catalog, and describe its product features."
            : "Bu görseli analiz et, sitede benzer ürün var mı kontrol et ve ürün özelliklerini detaylı anlat."),
      });

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts }],
          }),
        }
      );

      if (geminiRes.ok) {
        const gData = await geminiRes.json();
        const aiText = gData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (aiText) {
          return NextResponse.json({
            reply: aiText,
            detectedLocale: replyLang,
            matchedSkus: matchedProducts.slice(0, 5).map((m: any) => m.sku),
          });
        }
      }
    }

    // API anahtarı tanımlı değilse bile katalog arama + site rehberi üzerinden dinamik yanıt üret
    let dynamicReply = "";

    if (parsedImg) {
      const storePart =
        matchedProducts.length > 0
          ? replyLang === "en"
            ? `Store scan matches:\n${siteMatchesText}`
            : `Sitede taradığım eşleşen ürünler:\n${siteMatchesText}`
          : replyLang === "en"
          ? "Store scan: no direct title match found in current catalog, showing closest available items."
          : "Sitede taradım: doğrudan birebir eşleşen kayıt görünmüyor; en yakın ürünlerimizi inceleyebilirsin.";

      const featurePart =
        replyLang === "en"
          ? "Product feature analysis: This item appears to be a retail/consumer product. For exact material, dimensions, or usage details, ask me any specific question or open a callback request."
          : "Ürün özellikleri analizi: Görseldeki ürünün malzeme, kullanım alanı, boyut ve bakım detayları hakkında merak ettiğin her soruyu yanıtlayabilirim; istersen ürün kartına tıklayıp 3D hologram görünümünü de inceleyebilirsin.";

      dynamicReply = `${storePart}\n\n${featurePart}`;
    } else if (matchedProducts.length > 0) {
      dynamicReply =
        replyLang === "en"
          ? `Here is what I found in PASAJDANAL for "${message}":\n${siteMatchesText}\nClick a product to open 3D view, or tell me how many to add to your cart.`
          : replyLang === "de"
          ? `Das habe ich bei PASAJDANAL für "${message}" gefunden:\n${siteMatchesText}\nKlicken Sie auf ein Produkt für die 3D-Ansicht oder nennen Sie die gewünschte Menge für den Warenkorb.`
          : replyLang === "ar"
          ? `إليك ما وجدته في PASAJDANAL لـ "${message}":\n${siteMatchesText}\nانقر على المنتج لعرضه ثلاثي الأبعاد أو أخبرني بالكمية لإضافته إلى السلة.`
          : `PASAJDANAL kataloğunda "${message}" için bulduğum ürünler:\n${siteMatchesText}\nÜrüne tıklayarak 3D hologram inceleyebilir veya "sepete 2 adet ekle" diyerek sepete ekleyebilirsin.`;
    } else if (/3d|hologram/i.test(message)) {
      dynamicReply =
        replyLang === "en"
          ? "Any product card opens our 3D Hologram viewer where you can drag 360°, zoom in/out, toggle hologram scanlines, and add items to your cart."
          : "Herhangi bir ürün kartına tıkladığında 3D Hologram sahnesi açılır; ürünü 360° döndürebilir, yakınlaştırabilir, hologram modunu açıp kapatabilir ve sepete ekleyebilirsin.";
    } else if (/sepet|adet|ekle|cart|add/i.test(message)) {
      dynamicReply =
        replyLang === "en"
          ? "Select a product first (or click it to open its card), then say or type e.g. 'add 3 to cart' to add that quantity automatically."
          : "Önce siteden bir ürün seç (veya ürünü aç), ardından sesli ya da yazılı olarak 'sepete 3 adet ekle' dersen belirttiğin adeti doğrudan sepete eklerim.";
    } else if (/talep|destek|dönüş|ticket|support|callback/i.test(message)) {
      dynamicReply =
        replyLang === "en"
          ? "I can register a callback request right away. Click 'Create Callback Request' in my panel and enter your name, contact info, and note."
          : "Hemen geri dönüş / destek talebi kaydı açabilirim. Paneldeki 'Geri Dönüş Talebi Oluştur' butonuna tıklayıp adın, iletişim bilgin ve notunu bırakman yeterli.";
    } else {
      dynamicReply =
        replyLang === "en"
          ? `I can help with anything on PASAJDANAL — searching products (${catalog.length} in stock), 3D hologram view, language/currency switching (TR ₺, US $, DE €, AE $), photo search, voice cart commands, or callback tickets. What are you looking for?`
          : replyLang === "de"
          ? `Ich helfe Ihnen bei allem auf PASAJDANAL — Produktsuche (${catalog.length} auf Lager), 3D-Hologramm, Sprache/Währung (TR ₺, US $, DE €, AE $), Fotosuche, Sprachbefehle für den Warenkorb oder Rückrufanfragen. Was suchen Sie?`
          : replyLang === "ar"
          ? `يمكنني مساعدتك في كل ما يخص PASAJDANAL — البحث عن المنتجات (${catalog.length} متوفر)، العرض الهولوغرافي ثلاثي الأبعاد، اللغة والعملة، البحث بالصورة، أو طلبات المتابعة. بماذا يمكنني مساعدتك؟`
          : `PASAJDANAL'daki her konuda yardımcı olabilirim — stoktaki ${catalog.length} ürün arasında arama, 3D hologram inceleme, dil/para birimi (TR ₺, US $, DE €, AE $), fotoğrafla arama, sesli komutla sepete adet ekleme veya destek talebi. Ne arıyorsun veya ne sormak istersin?`;
    }

    return NextResponse.json({
      reply: dynamicReply,
      detectedLocale: replyLang,
      matchedSkus: matchedProducts.slice(0, 5).map((m: any) => m.sku),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Assistant error" },
      { status: 500 }
    );
  }
}
