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
    "ara",
    "dönüş",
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
  ];

  if (trWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower))) return "tr";
  if (deWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower))) return "de";
  if (enWords.some((w) => new RegExp(`\\b${w}\\b`, "i").test(lower))) return "en";

  return fallback;
}

function buildSiteKnowledgeContext(body: any, replyLang: "tr" | "en" | "de" | "ar") {
  const catalog = Array.isArray(body?.catalogSample) ? body.catalogSample : [];
  const catalogSummary = catalog
    .slice(0, 20)
    .map(
      (p: any) =>
        `- ${p.title} | ${p.category} | ${p.price} | Stock: ${p.stock}`
    )
    .join("\n");

  return [
    `You are Kadir, the active AI shopping and customer support agent for PASAJDANAL (pasajdanal.com), operated by PASAJDANAL LLC (USA).`,
    `CRITICAL LANGUAGE RULE: Always reply in ${replyLang.toUpperCase()} matching the user's language.`,
    `Site capabilities you must explain naturally like a knowledgeable assistant:`,
    `1. Multi-language & multi-currency storefront: TR (₺), US ($), DE (€), AE ($).`,
    `2. Interactive 3D product inspection: Clicking any product opens 360-degree drag rotation, zoom, and auto-spin.`,
    `3. Visual search & chat image attachment: Users can search by photo or attach images directly to chat with Kadir.`,
    `4. Voice interaction: Users can speak via microphone and hear Kadir's voice responses.`,
    `5. Verified customer reviews: Only delivered orders (Teslim Edildi) can post verified reviews.`,
    `6. Escalation / callback request: If the user needs human follow-up or a support ticket, guide them to open/submit a callback request right in Kadir's panel.`,
    `Live catalog sample:\n${catalogSummary || "Catalog loaded dynamically from store."}`,
  ].join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = String(body?.message || "").trim();
    const fallbackLocale = (["tr", "en", "de", "ar"].includes(body?.locale)
      ? body.locale
      : "tr") as "tr" | "en" | "de" | "ar";

    const replyLang = detectLanguageFromText(message, fallbackLocale);
    const systemPrompt = buildSiteKnowledgeContext(body, replyLang);

    // 1. Varsa Gemini API ile yanıt üret
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: message }] }],
          }),
        }
      );

      if (geminiRes.ok) {
        const gData = await geminiRes.json();
        const aiText =
          gData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (aiText) {
          return NextResponse.json({ reply: aiText, detectedLocale: replyLang });
        }
      }
    }

    // 2. Varsa OpenAI API ile yanıt üret
    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      const oRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: message },
          ],
        }),
      });

      if (oRes.ok) {
        const oData = await oRes.json();
        const aiText = oData?.choices?.[0]?.message?.content?.trim();
        if (aiText) {
          return NextResponse.json({ reply: aiText, detectedLocale: replyLang });
        }
      }
    }

    // 3. API anahtarı yoksa katalog + site rehberi üzerinden akıllı yanıt üret
    const catalog = Array.isArray(body?.catalogSample) ? body.catalogSample : [];
    const lower = message.toLowerCase();
    const matched = catalog.filter((p: any) =>
      String(p.title || "")
        .toLowerCase()
        .includes(lower.replace(/[^\p{L}\p{N}\s]/gu, "").trim())
    );

    let reply = "";
    if (matched.length > 0) {
      const lines = matched
        .slice(0, 4)
        .map((p: any) => `• ${p.title} — ${p.price} (${p.category})`);
      reply =
        replyLang === "en"
          ? `Here are the matching products in our catalog:\n${lines.join("\n")}\nClick any product card to inspect it in 3D or add it to your cart.`
          : replyLang === "de"
          ? `Hier sind passende Produkte aus unserem Katalog:\n${lines.join("\n")}\nKlicken Sie auf ein Produkt für die 3D-Ansicht oder den Warenkorb.`
          : replyLang === "ar"
          ? `إليك المنتجات المطابقة في الكتالوج:\n${lines.join("\n")}\nانقر على أي منتج لعرضه ثلاثي الأبعاد 3D أو إضافته للسلة.`
          : `Katalogda bulduğum ilgili ürünler şunlar:\n${lines.join("\n")}\nÜrüne tıklayarak 3D görünümünü inceleyebilir veya sepete ekleyebilirsin.`;
    } else if (
      lower.includes("talep") ||
      lower.includes("destek") ||
      lower.includes("dönüş") ||
      lower.includes("ticket") ||
      lower.includes("support") ||
      lower.includes("callback")
    ) {
      reply =
        replyLang === "en"
          ? "Of course—I can open a callback/support ticket for you right away. Please use the 'Create Callback Request' button in my panel with your name, phone/email, and details."
          : replyLang === "de"
          ? "Gerne erstelle ich eine Rückruf-/Supportanfrage für Sie. Nutzen Sie dazu den Button 'Rückrufanfrage erstellen' in meinem Panel."
          : replyLang === "ar"
          ? "بكل تأكيد، يمكنني فتح طلب متابعة لك. استخدم زر إنشاء طلب المتابعة في نافذتي وأدخل اسمك وبيانات التواصل."
          : "Tabii, senin için hemen geri dönüş / destek talebi oluşturabilirim. Paneldeki 'Geri Dönüş Talebi Oluştur' butonuna tıklayıp adın, telefon/e-posta bilgin ve notunu bırakman yeterli.";
    } else {
      reply =
        replyLang === "en"
          ? "I'm Kadir, your AI assistant at PASAJDANAL (PASAJDANAL LLC USA). You can search products, inspect items in 3D, switch languages/currencies (TR ₺, US $, DE €, AE $), attach photos, speak by voice, or open a callback request anytime."
          : replyLang === "de"
          ? "Ich bin Kadir, Ihr KI-Assistent bei PASAJDANAL (PASAJDANAL LLC USA). Sie können Produkte suchen, in 3D ansehen, Sprache/Währung wechseln, Fotos senden oder eine Rückrufanfrage erstellen."
          : replyLang === "ar"
          ? "أنا قادر، مساعدك الذكي في PASAJDANAL (PASAJDANAL LLC USA). يمكنك البحث عن المنتجات، عرضها ثلاثية الأبعاد 3D، تغيير اللغة والعملة، إرفاق الصور، أو فتح طلب متابعة."
          : "Ben Kadir; PASAJDANAL (PASAJDANAL LLC USA) yapay zeka asistanıyım. Ürün arayabilir, 3D inceleyebilir, dili/para birimini (TR ₺, US $, DE €, AE $) değiştirebilir, görsel ekleyebilir veya destek talebi açabilirsin. Hangi konuda yardımcı olayım?";
    }

    return NextResponse.json({ reply, detectedLocale: replyLang });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Assistant error" },
      { status: 500 }
    );
  }
}
