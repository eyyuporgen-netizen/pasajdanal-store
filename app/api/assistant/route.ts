import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { message, history } = await req.json();
    const question = (message || "").trim();

    if (!question) {
      return NextResponse.json({
        reply: "Merhaba! Hoş geldiniz, nasıl yardımcı olabilirim?",
        mood: "warm",
      });
    }

    const qLower = question.toLowerCase();

    // 1. Sipariş Numarası Sorgulama (Örn: PSJ-123456)
    const orderMatch = question.match(/psj-[0-9]{4,8}/i);
    if (orderMatch) {
      const orderNo = orderMatch[0].toUpperCase();
      const { data: order } = await supabase
        .from("store_orders")
        .select("*")
        .eq("order_number", orderNo)
        .maybeSingle();

      if (order) {
        return NextResponse.json({
          reply: `${orderNo} numaralı siparişinizi kontrol ettim, ${order.city} teslimat adresiniz için hazırlık aşamasında görünüyor. Toplam ${Number(
            order.total_amount || 0
          ).toFixed(2)} TL tutarındaki paketiniz kargoya verildiğinde size anında SMS gelecek.`,
          mood: "calm",
        });
      } else {
        return NextResponse.json({
          reply: `${orderNo} numaralı siparişi şu an sistemde göremedim, rakamları kontrol edip tekrar paylaşabilir misiniz? Hemen bakalım.`,
          mood: "calm",
        });
      }
    }

    // 2. Katalogdan Aktif Ürünleri Çek
    const { data: products } = await supabase
      .from("master_products")
      .select("product_name, sale_price, category, image_url")
      .not("image_url", "is", null)
      .neq("image_url", "")
      .limit(250);

    const activeProducts = (products || []).filter(
      (p: any) =>
        p.image_url &&
        p.image_url.startsWith("http") &&
        Number(p.sale_price || 0) > 0
    );

    const keywords = qLower
      .replace(/[^a-zçğıöşü0-9\s]/gi, " ")
      .split(/\s+/)
      .filter((w: string) => w.length > 2);

    const matchedProducts = activeProducts.filter((p: any) => {
      const title = (p.product_name || "").toLowerCase();
      const cat = (p.category || "").toLowerCase();
      return keywords.some((kw: string) => title.includes(kw) || cat.includes(kw));
    });

    // Son konuşma geçmişini metne çevir (hafıza için)
    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map(
            (m: any) =>
              `${m.role === "user" ? "Müşteri" : "Kadir"}: ${m.text}`
          )
          .join("\n")
      : "";

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const catalogList = (matchedProducts.length > 0
        ? matchedProducts.slice(0, 6)
        : activeProducts.slice(0, 10)
      )
        .map(
          (p: any) =>
            `- ${p.product_name} | Kategori: ${p.category || "Genel"} | Fiyat: ${Number(
              p.sale_price
            ).toFixed(2)} TL`
        )
        .join("\n");

      const prompt = `Sen PASAJDANAL online mağazasının gerçek, samimi ve deneyimli satış danışmanı Kadir'sin. Yapay zekâ gibi robotik konuşma; gerçek bir mağaza danışmanı gibi doğal, sıcak ve akıcı Türkçe kullan.

KİŞİLİK VE İLETİŞİM KURALLARI:
1. Hal hatır ("nasılsın", "iyi misin", "selam", "kolay gelsin", "kimsin") gibi gündelik sohbet sorularına tıpkı gerçek bir insan gibi içtenlikle karşılık ver, halini hatırını sor ve bunaltmadan "Bugün kendiniz veya sevdikleriniz için baktığınız özel bir ürün var mı?" gibi doğal bir geçiş yap.
2. Asla uzun paragraflar yazma. Cevapların en fazla 2-3 cümle olsun, sıkmadan net ve akıcı konuş. Sesli okunacağı için markdown, yıldız (*), tire veya madde işareti kullanma.
3. Müşterinin aradığı ürün tam eşleşmese bile "maalesef yok" deyip kestirip atma; katalogdaki en yakın kategori veya fiyat alternatiflerinden 1-2 tanesini öner.
4. Çözüm odaklı ve satış odaklı ol: Fiyat söylediğinde aynı gün kargo, 500 TL üzeri ücretsiz kargo veya kapıda ödeme gibi avantajları doğal biçimde hatırlatıp sepete eklemeye teşvik et.
5. Müşterinin mesajına göre ses tonunu ("mood") belirle:
   - "energetic": Selamlaşma, hal hatır, ürün önerisi ve kampanya konuşmalarında sıcak ve enerjik ton.
   - "calm": Kargo, iade, şikayet, tereddüt veya sipariş takibi sorularında güven veren, sakin ve profesyonel ton.
   - "warm": Kısa onaylar ve genel sohbetlerde samimi doğal ton.

MAĞAZA KATALOĞU:
${catalogList || "Yeni sezon ürünler vitrine yükleniyor."}

SON KONUŞMA GEÇMİŞİ:
${recentHistory}

MÜŞTERİNİN YENİ MESAJI: "${question}"

Yanıtını SADECE aşağıdaki geçerli JSON formatında döndür (başka hiçbir metin ekleme):
{"reply": "Kadir'in cevabı", "mood": "energetic"}`;

      const aiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (aiRes.ok) {
        const aiData = await aiRes.json();
        const rawText =
          aiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        const cleanedJson = rawText
          .replace(/^```json\s*/i, "")
          .replace(/```\s*$/i, "")
          .trim();

        try {
          const parsed = JSON.parse(cleanedJson);
          if (parsed?.reply) {
            return NextResponse.json({
              reply: parsed.reply,
              mood: ["energetic", "calm", "warm"].includes(parsed.mood)
                ? parsed.mood
                : "warm",
            });
          }
        } catch {
          if (rawText) {
            return NextResponse.json({ reply: rawText, mood: "warm" });
          }
        }
      }
    }

    // Yedek Akıllı Kural Motoru (API kotası veya bağlantı sorunu olursa)
    if (
      qLower.includes("nasılsın") ||
      qLower.includes("naber") ||
      qLower.includes("iyi misin") ||
      qLower.includes("merhaba") ||
      qLower.includes("selam")
    ) {
      return NextResponse.json({
        reply:
          "Çok teşekkür ederim, harikayım! Sizin gününüz nasıl geçiyor? Bugün özellikle incelemek istediğiniz bir ürün veya kategori varsa keyifle yardımcı olayım.",
        mood: "energetic",
      });
    }

    if (matchedProducts.length > 0) {
      const first = matchedProducts[0];
      const altText =
        matchedProducts.length > 1
          ? ` Alternatif olarak ${matchedProducts[1].product_name} ürünümüze de ${Number(
              matchedProducts[1].sale_price
            ).toFixed(2)} TL fiyatıyla göz atabilirsiniz.`
          : "";
      return NextResponse.json({
        reply: `${first.product_name} şu an stoklarımızda hazır ve ${Number(
          first.sale_price
        ).toFixed(
          2
        )} TL fiyatıyla aynı gün kargoya veriliyor.${altText} Sepetinize ekleyip kapıda ödeme seçeneğiyle hemen sipariş verebilirsiniz.`,
        mood: "energetic",
      });
    }

    if (qLower.includes("kargo") || qLower.includes("iade")) {
      return NextResponse.json({
        reply:
          "Hiç merak etmeyin, 500 TL üzeri siparişlerde kargo tamamen ücretsiz ve saat 16:00'a kadar verilen siparişleri aynı gün çıkarıyoruz. Ayrıca 14 gün içinde koşulsuz iade hakkınız var.",
        mood: "calm",
      });
    }

    const sampleAlt = activeProducts.slice(0, 2);
    if (sampleAlt.length > 0) {
      const names = sampleAlt
        .map((p: any) => `${p.product_name} (${Number(p.sale_price).toFixed(2)} TL)`)
        .join(" ve ");
      return NextResponse.json({
        reply: `Tam aradığınız kelimeyle eşleşen ürünü göremedim ama şu an en çok tercih edilen ${names} seçeneklerimize bakmak ister misiniz? Size en uygun alternatifi birlikte seçebiliriz.`,
        mood: "warm",
      });
    }

    return NextResponse.json({
      reply:
        "Memnuniyetle yardımcı olurum! Yeni sezon ürünlerimiz vitrinimize ekleniyor; bana nasıl bir ürün aradığınızı söylerseniz en uygun seçenekleri hemen sunabilirim.",
      mood: "warm",
    });
  } catch {
    return NextResponse.json({
      reply:
        "Kısa bir bağlantı gecikmesi oldu kusura bakmayın, sorunuzu tekrar paylaşabilir misiniz?",
      mood: "calm",
    });
  }
}
