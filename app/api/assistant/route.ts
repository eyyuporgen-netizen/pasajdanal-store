import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { message } = await req.json();
    const question = (message || "").trim();

    if (!question) {
      return NextResponse.json({
        reply: "Merhaba! Size ürünlerimiz, fiyatlar veya siparişinizle ilgili nasıl yardımcı olabilirim?",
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
          reply: `${orderNo} numaralı siparişiniz sistemimizde kayıtlıdır. Toplam tutar ${Number(
            order.total_amount || 0
          ).toFixed(2)} TL olup teslimat adresi ${order.city} olarak görünmektedir. Siparişiniz hazırlanma aşamasındadır ve kargoya verildiğinde SMS ile bilgilendirileceksiniz.`,
        });
      } else {
        return NextResponse.json({
          reply: `${orderNo} numaralı bir sipariş kaydı bulamadım. Sipariş numaranızı kontrol ederek tekrar paylaşabilir misiniz?`,
        });
      }
    }

    // 2. Katalogdan Canlı Ürün Arama
    const { data: products } = await supabase
      .from("master_products")
      .select("product_name, sale_price, category, image_url")
      .not("image_url", "is", null)
      .neq("image_url", "")
      .limit(200);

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

    // Eğer Vercel'de GEMINI_API_KEY tanımlıysa doğal LLM yanıtı üret
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      const catalogContext = (matchedProducts.length > 0
        ? matchedProducts.slice(0, 5)
        : activeProducts.slice(0, 8)
      )
        .map(
          (p: any) =>
            `- ${p.product_name} (${p.category || "Genel"}): ${Number(
              p.sale_price
            ).toFixed(2)} TL`
        )
        .join("\n");

      const prompt = `Sen PASAJDANAL resmi e-ticaret mağazasının güler yüzlü, güven veren ve çözüm odaklı canlı satış danışmanı Kadir'sin.
Müşteriyle hem sesli hem yazılı konuşuyorsun; bu yüzden yanıtların doğal, akıcı Türkçe, kısa ve net olsun (en fazla 2-3 cümle, madde işareti veya markdown kullanma çünkü sesli okunacak).
Mağaza kuralları: 500 TL üzeri ücretsiz kargo, 16:00'a kadar aynı gün kargo, 14 gün koşulsuz iade, kapıda ödeme ve havale/EFT imkanı var.

Mevcut ilgili ürünler:
${catalogContext || "Şu an yeni sezon ürünler vitrine yükleniyor."}

Müşterinin sorusu: "${question}"`;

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
        const aiText =
          aiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (aiText) {
          return NextResponse.json({ reply: aiText });
        }
      }
    }

    // LLM anahtarı yoksa doğrudan akıllı veritabanı yanıtı döndür
    if (matchedProducts.length > 0) {
      const top = matchedProducts[0];
      const extraCount =
        matchedProducts.length > 1
          ? ` Ayrıca bu alanda ${matchedProducts.length - 1} benzer ürünümüz daha bulunuyor.`
          : "";
      return NextResponse.json({
        reply: `${top.product_name} ürünümüz stoklarımızda mevcuttur ve güncel fiyatı ${Number(
          top.sale_price
        ).toFixed(2)} Türk Lirasıdır.${extraCount} Siparişinizi hemen oluşturursanız aynı gün kargoya teslim ediyoruz.`,
      });
    }

    if (qLower.includes("kargo") || qLower.includes("teslimat")) {
      return NextResponse.json({
        reply:
          "500 Türk Lirası ve üzeri tüm alışverişlerinizde kargo ücretsizdir. Saat 16:00'a kadar verilen siparişler aynı gün kargoya teslim edilir.",
      });
    }

    if (qLower.includes("iade") || qLower.includes("garanti") || qLower.includes("değişim")) {
      return NextResponse.json({
        reply:
          "Tüm ürünlerimiz PASAJDANAL resmi satıcı garantisi altındadır. Teslimattan itibaren 14 gün içinde koşulsuz iade ve değişim hakkınız bulunmaktadır.",
      });
    }

    if (qLower.includes("ödeme") || qLower.includes("kapıda") || qLower.includes("havale")) {
      return NextResponse.json({
        reply:
          "Mağazamızda kapıda nakit veya kart ile ödeme yapabilir, dilerseniz Havale ve EFT seçeneğiyle siparişinizi tamamlayabilirsiniz.",
      });
    }

    return NextResponse.json({
      reply:
        activeProducts.length > 0
          ? `Memnuniyetle yardımcı olurum! Mağazamızda şu an ${activeProducts.length} adet seçkin ürünümüz aktif. İlgilendiğiniz ürünün adını söylerseniz fiyat ve stok bilgisini hemen paylaşabilirim.`
          : "Hoş geldiniz! Yeni sezon ürünlerimiz vitrinimize yükleniyor. Kargo, ödeme veya sipariş süreçleriyle ilgili her sorunuzu yanıtlayabilirim.",
    });
  } catch (err) {
    return NextResponse.json({
      reply: "Şu an bağlantıda kısa bir yoğunluk var, lütfen sorunuzu tekrar iletir misiniz?",
    });
  }
}
