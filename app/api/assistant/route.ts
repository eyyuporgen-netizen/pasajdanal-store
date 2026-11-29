import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseKey);

export async function POST(req: Request) {
  try {
    const { message, history, activeProduct, imageBase64, imageMimeType } =
      await req.json();
    const question = (message || "").trim();

    if (!question && !imageBase64) {
      return NextResponse.json({
        reply: "Merhaba! Hoş geldiniz, nasıl yardımcı olabilirim?",
        mood: "warm",
        action: null,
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
          action: null,
        });
      } else {
        return NextResponse.json({
          reply: `${orderNo} numaralı siparişi şu an sistemde göremedim, rakamları kontrol edip tekrar paylaşabilir misiniz? Hemen bakalım.`,
          mood: "calm",
          action: null,
        });
      }
    }

    // 2. Katalogdan Aktif Ürünleri Çek
    const { data: products } = await supabase
      .from("master_products")
      .select(
        "id, master_sku, barcode, product_name, sale_price, category, image_url, description"
      )
      .not("image_url", "is", null)
      .neq("image_url", "")
      .limit(250);

    const activeProducts = (products || [])
      .filter(
        (p: any) =>
          p.image_url &&
          p.image_url.startsWith("http") &&
          Number(p.sale_price || 0) > 0
      )
      .map((p: any, idx: number) => ({
        id: String(p.id ?? p.master_sku ?? idx),
        barcode: (p.barcode || p.master_sku || "").trim(),
        title: (p.product_name || "PASAJDANAL Özel Ürün").trim(),
        price: Number(p.sale_price || 0),
        category: (p.category || "Öne Çıkanlar").trim(),
        image_url: p.image_url.trim(),
        description: (p.description || "").trim(),
      }));

    const keywords = qLower
      .replace(/[^a-zçğıöşü0-9\s]/gi, " ")
      .split(/\s+/)
      .filter((w: string) => w.length > 2);

    const matchedProducts = activeProducts.filter((p) => {
      const title = p.title.toLowerCase();
      const cat = p.category.toLowerCase();
      return keywords.some(
        (kw: string) => title.includes(kw) || cat.includes(kw)
      );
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
      const catalogList = (
        imageBase64
          ? activeProducts.slice(0, 40)
          : matchedProducts.length > 0
          ? matchedProducts.slice(0, 10)
          : activeProducts.slice(0, 20)
      )
        .map(
          (p) =>
            `- ID:${p.id} | Ürün: ${p.title} | Kategori: ${p.category} | Fiyat: ${p.price.toFixed(
              2
            )} TL | Açıklama: ${
              p.description || "Google aramasından teknik özelliklerini tamamla"
            }`
        )
        .join("\n");

      const viewingInfo = activeProduct
        ? `MÜŞTERİNİN ŞU AN EKRANDA İNCELEDİĞİ ÜRÜN: ID:${activeProduct.id} | ${activeProduct.title} (${activeProduct.price} TL)`
        : "";

      const prompt = `Sen PASAJDANAL online mağazasının gerçek, kendine güvenen, deneyimli ve çözüm odaklı kıdemli satış danışmanı Kadir'sin. Yapay zekâ gibi robotik konuşma; gerçek bir mağaza müdürü/danışmanı gibi oturaklı, samimi ve akıcı Türkçe konuş.

MAĞAZA AVANTAJLARI & ABONELİK SİSTEMİ:
- Mağazamızda müşteriler düzenli kullandıkları ürünleri 15 günde bir, ayda bir veya 2 ayda bir otomatik gönderim aboneliğine alabilirler.
- Abonelik seçeneğinde her gönderimde sabit yüzde 12 indirim ve ücretsiz kargo avantajı vardır; müşteri istediği zaman dondurabilir veya iptal edebilir.

EYLEM (SEPET, SİPARİŞ, PAZARLIK VE GÖRSEL EŞLEŞTİRME) YETKİLERİN:
Müşterinin isteğine göre konuşmanın yanında "action" alanını döndürerek mağazayı yönetebilirsin:
1. GÖRSEL VEYA İHTİYAÇ TARİFİNDEN ÜRÜN EŞLEŞTİRME: Müşteri bir fotoğraf gönderdiyse veya "bana ... tarzı ürün bul", "hediye öner", "cildim için şunu arıyorum" gibi bir tarif verdiyse katalogdaki en uygun 1 ile 4 ürünün ID'sini bul ve vitrinde filtrele:
   "action": {"type": "FILTER_PRODUCTS", "productIds": ["urun_id_1", "urun_id_2"], "label": "Sizin İçin Seçtiklerim"}
2. ABONELİKLE SEPETE EKLEME: Müşteri "abone olarak ekle", "her ay gelsin", "düzenli gönderim yap" derse uygun ürünün ID'sini bul:
   "action": {"type": "ADD_SUBSCRIPTION", "productIds": ["urun_id_1"], "intervalDays": 30}
3. TEK SEFERLİK SEPETE EKLEME: Müşteri "sepete ekle", "bunu alayım", "sepete at" derse uygun ürünün ID'sini bul:
   "action": {"type": "ADD_TO_CART", "productIds": ["urun_id_1"]}
4. SEPETİ AÇMA: Müşteri "sepetimi aç", "sepetimde ne var" derse:
   "action": {"type": "OPEN_CART"}
5. ÖDEME EKRANI: Müşteri "siparişi tamamla", "ödeme ekranını aç" derse:
   "action": {"type": "OPEN_CHECKOUT"}
6. CANLI PAZARLIK & ÖZEL İNDİRİM: Müşteri "indirim yap", "ikramın olur mu", "pazarlık", "kupon kodu var mı" derse:
   "action": {"type": "APPLY_DISCOUNT", "code": "KADIR7", "percent": 7}
7. Normal sohbet ve bilgi sorularında:
   "action": null

DİĞER KURALLAR:
1. Düzenli kullanılan ürünleri soran müşterilere abonelik sistemimizle yüzde 12 indirim ve ücretsiz kargo alabileceklerini hatırlat.
2. Müşteri fotoğraf gönderdiyse önce fotoğraftaki ürünü/ihtiyacı kısaca tanıdığını belli et, ardından mağaza kataloğumuzdaki en yakın eşleşmeleri öner ve vitrine getirdiğini söyle.
3. Katalogdaki ürün açıklaması eksik olsa bile Google Search aracını kullanarak ürünün gerçek teknik özelliklerini araştırıp müşteriye güvenle anlat.
4. Cevapların 2-4 cümle arasında net, akıcı ve satışa yönlendirici olsun. Sesli okunacağı için markdown, yıldız (*), tire veya madde işareti kullanma.
5. Ses tonu ("mood"): "energetic" (selamlaşma, abonelik avantajı, indirim teklifi, sepete ekleme), "calm" (kargo, iade, sipariş takibi, teknik bilgi), "warm" (genel sohbet).

${viewingInfo}

MAĞAZA KATALOĞU:
${catalogList || "Yeni sezon ürünler vitrine yükleniyor."}

SON KONUŞMA GEÇMİŞİ:
${recentHistory}

MÜŞTERİNİN YENİ MESAJI: "${
        question || "Bu görseldeki ürüne benzer mağazanızda neler var?"
      }"

Yanıtını SADECE aşağıdaki geçerli JSON formatında döndür (başka hiçbir metin ekleme):
{"reply": "Kadir'in cevabı", "mood": "energetic", "action": null}`;

      const parts: any[] = [{ text: prompt }];
      if (imageBase64) {
        parts.push({
          inline_data: {
            mime_type: imageMimeType || "image/jpeg",
            data: imageBase64,
          },
        });
      }

      const aiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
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
              action: parsed.action || null,
            });
          }
        } catch {
          if (rawText) {
            return NextResponse.json({
              reply: rawText,
              mood: "warm",
              action: null,
            });
          }
        }
      }
    }

    // Yedek Akıllı Kural Motoru
    if (
      qLower.includes("abone") ||
      qLower.includes("düzenli") ||
      qLower.includes("her ay")
    ) {
      const target = activeProduct || matchedProducts[0] || activeProducts[0];
      if (target) {
        return NextResponse.json({
          reply: `Harika fikir! ${target.title} ürününü aylık otomatik gönderim aboneliğiyle sepetinize ekledim. Her gönderimde yüzde 12 indirim ve ücretsiz kargo avantajınız aktif, istediğiniz zaman tek tıkla durdurabilirsiniz.`,
          mood: "energetic",
          action: {
            type: "ADD_SUBSCRIPTION",
            productIds: [target.id],
            intervalDays: 30,
          },
        });
      }
    }

    if (
      qLower.includes("indirim") ||
      qLower.includes("pazarlık") ||
      qLower.includes("ikram") ||
      qLower.includes("kupon")
    ) {
      return NextResponse.json({
        reply:
          "Sizi mi kıracağım! Şu anki alışverişinize özel yüzde 7 Kadir Fırsat İndirimini sepetinize tanımladım. İndirimli fiyat üzerinden siparişinizi hemen oluşturabilirsiniz.",
        mood: "energetic",
        action: { type: "APPLY_DISCOUNT", code: "KADIR7", percent: 7 },
      });
    }

    const wantsAddToCart =
      qLower.includes("sepete ekle") ||
      qLower.includes("sepete at") ||
      qLower.includes("bunu al") ||
      qLower.includes("ekler misin");

    if (wantsAddToCart) {
      const target = activeProduct || matchedProducts[0] || activeProducts[0];
      if (target) {
        return NextResponse.json({
          reply: `Harika seçim! ${target.title} ürününü hemen sepetinize ekledim. İsterseniz başka ürün ekleyebilir veya sepetinizden siparişi tamamlayabilirsiniz.`,
          mood: "energetic",
          action: { type: "ADD_TO_CART", productIds: [target.id] },
        });
      }
    }

    return NextResponse.json({
      reply:
        "Memnuniyetle yardımcı olurum! Düzenli kullandığınız ürünleri aylık aboneliğe alarak her gönderimde yüzde 12 indirim kazanabilirsiniz. Hangi ürünü incelemek istersiniz?",
      mood: "warm",
      action: null,
    });
  } catch {
    return NextResponse.json({
      reply:
        "Kısa bir bağlantı gecikmesi oldu kusura bakmayın, sorunuzu tekrar paylaşabilir misiniz?",
      mood: "calm",
      action: null,
    });
  }
}
