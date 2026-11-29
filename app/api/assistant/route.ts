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
      .select("product_name, sale_price, category, image_url, description")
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
        : activeProducts.slice(0, 12)
      )
        .map(
          (p: any) =>
            `- Ürün: ${p.product_name} | Kategori: ${p.category || "Genel"} | Fiyat: ${Number(
              p.sale_price
            ).toFixed(2)} TL | Açıklama: ${p.description || "Katalogda detay yok, Google aramasından teknik özelliklerini tamamla"}`
        )
        .join("\n");

      const prompt = `Sen PASAJDANAL online mağazasının gerçek, kendine güvenen, deneyimli ve çözüm odaklı kıdemli satış danışmanı Kadir'sin. Yapay zekâ gibi robotik konuşma; gerçek bir mağaza müdürü/danışmanı gibi oturaklı, samimi ve akıcı Türkçe konuş.

KİŞİLİK, BİLGİ VE SATIŞ KURALLARI:
1. Hal hatır ("nasılsın", "iyi misin", "selam", "kolay gelsin", "kimsin") gibi gündelik sorulara gerçek bir insan gibi içtenlikle karşılık ver, halini hatırını sor ve bunaltmadan konuyu ihtiyacına bağla.
2. ÜRÜN BİLGİSİ TAMAMLAMA (GOOGLE ARAMA): Katalogdaki ürün açıklaması eksik veya boş olsa bile, Google Search aracını kullanarak o ürünün gerçek teknik özelliklerini, kullanım alanlarını, ne işe yaradığını ve avantajlarını araştırıp müşteriye net, güven veren yanıtlar ver. Asla "açıklaması yazmıyor" deme.
3. SİPARİŞ REHBERLİĞİ: Müşteri nasıl sipariş vereceğini sorarsa veya kararsız kalırsa tüm adımlarda rehberlik et:
   - Önce ürün kartındaki "Sepete Ekle" butonuna basmasını,
   - Sağda açılan sepet ekranından "Güvenli Siparişi Tamamla" butonuna tıklamasını,
   - Ad Soyad, Cep Telefonu, İl/İlçe, Açık Adres bilgilerini girip Kapıda Nakit/Kart veya Havale/EFT (%5 indirimli) seçeneklerinden birini seçerek siparişini saniyeler içinde onaylayabileceğini adım adım anlat.
   - Ayrıca 500 TL üzeri ücretsiz kargo, saat 16:00'a kadar aynı gün kargo ve 14 gün koşulsuz iade güvencesini doğal biçimde hatırlat.
4. Sıkıcı uzun paragraflar kurma; yanıtların 2-4 cümle arasında net, akıcı ve satışa yönlendirici olsun. Sesli okunacağı için markdown, yıldız (*), tire veya madde işareti kullanma.
5. Müşterinin mesajına göre ses tonunu ("mood") belirle:
   - "energetic": Selamlaşma, hal hatır, ürün önerisi ve kampanya konuşmalarında sıcak ve özgüvenli ton.
   - "calm": Kargo, iade, teknik detay, tereddüt veya sipariş takibi sorularında güven veren, sakin ve profesyonel ton.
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
            tools: [{ google_search: {} }],
          }),
        }
      );

      if (aiRes.ok) {
        const aiData = await aiRes.json();
        const rawText =
          aiData?.candidates?.[0]?.content?.parts
            ?.map((part: any) => part.text || "")
            .join("")
            .trim() || "";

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

    // Yedek Akıllı Kural Motoru
    if (
      qLower.includes("nasılsın") ||
      qLower.includes("naber") ||
      qLower.includes("iyi misin") ||
      qLower.includes("merhaba") ||
      qLower.includes("selam")
    ) {
      return NextResponse.json({
        reply:
          "Çok teşekkür ederim, gayet iyiyim! Sizin gününüz nasıl geçiyor? Bugün incelemek istediğiniz özel bir ürün varsa özellikleriyle birlikte memnuniyetle anlatayım.",
        mood: "energetic",
      });
    }

    if (
      qLower.includes("sipariş") ||
      qLower.includes("nasıl alırım") ||
      qLower.includes("satın al")
    ) {
      return NextResponse.json({
        reply:
          "Sipariş vermek çok pratik: Beğendiğiniz ürünün altındaki Sepete Ekle butonuna basın, ardından sağda açılan sepetten Güvenli Siparişi Tamamla seçeneğine tıklayın. Adres ve telefon bilgilerinizi girip kapıda ödeme veya havale seçeneğiyle siparişinizi hemen onaylayabilirsiniz.",
        mood: "calm",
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

    return NextResponse.json({
      reply:
        "Memnuniyetle yardımcı olurum! İlgilendiğiniz ürünün adını söylerseniz tüm teknik özelliklerini ve fiyat bilgisini paylaşabilir, sipariş adımında size eşlik edebilirim.",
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
