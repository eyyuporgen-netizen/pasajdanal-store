export type SupportedLocale = "tr" | "en" | "de" | "ar";

export interface LocaleConfig {
  code: SupportedLocale;
  label: string;
  flag: string;
  dir: "ltr" | "rtl";
  currency: "TRY" | "USD" | "EUR";
  currencySymbol: string;
  rateFromTry: number;
}

export const SITE_URL = "https://pasajdanal.com";
export const COMPANY_LEGAL_NAME = "PASAJDANAL LLC";
export const COMPANY_DISPLAY_NAME = "PASAJDANAL LLC (USA)";

export const LOCALE_CONFIGS: Record<SupportedLocale, LocaleConfig> = {
  tr: {
    code: "tr",
    label: "Türkçe",
    flag: "TR",
    dir: "ltr",
    currency: "TRY",
    currencySymbol: "₺",
    rateFromTry: 1,
  },
  en: {
    code: "en",
    label: "English",
    flag: "US",
    dir: "ltr",
    currency: "USD",
    currencySymbol: "$",
    rateFromTry: 0.029,
  },
  de: {
    code: "de",
    label: "Deutsch",
    flag: "DE",
    dir: "ltr",
    currency: "EUR",
    currencySymbol: "€",
    rateFromTry: 0.027,
  },
  ar: {
    code: "ar",
    label: "العربية",
    flag: "AE",
    dir: "rtl",
    currency: "USD",
    currencySymbol: "$",
    rateFromTry: 0.029,
  },
};

export interface UiTranslationDictionary {
  brandTagline: string;
  companyBadge: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  featureGlobal: string;
  featureAi: string;
  featureVerified: string;
  searchPlaceholder: string;
  allCategories: string;
  generalCategory: string;
  featuredCategory: string;
  inStockLabel: string;
  addToCart: string;
  outOfStock: string;
  loadingCatalog: string;
  noProductsFound: string;
  cartTitle: string;
  cartEmpty: string;
  subtotalLabel: string;
  verifiedBuyer: string;
  writeReview: string;
  reviewsTitle: string;
  orderNumberLabel: string;
  yourNameLabel: string;
  ratingLabel: string;
  commentLabel: string;
  submitReview: string;
  reviewSuccess: string;
  reviewOrderError: string;
  footerLegal: string;
  liveSupportButton: string;
  liveSupportTitle: string;
  liveSupportSubtitle: string;
  liveSupportGreeting: string;
  liveSupportInputPlaceholder: string;
  liveSupportSend: string;
  liveSupportReply: string;
}

export const UI_TRANSLATIONS: Record<
  SupportedLocale,
  UiTranslationDictionary
> = {
  tr: {
    brandTagline:
      "Türkiye'nin Yapay Zeka Destekli Küresel E-Ticaret Platformu",
    companyBadge: "PASAJDANAL LLC (USA) Resmi Küresel Mağazası",
    heroEyebrow: "PASAJDANAL LLC (USA) • YAPAY ZEKA DESTEKLİ KÜRESEL VİTRİN",
    heroTitle: "Seçkin Ürünler, Doğrudan PASAJDANAL Güvencesiyle.",
    heroSubtitle:
      "Yapay zeka destekli katalog altyapımız ve PASAJDANAL LLC (USA) kurumsal güvencemizle seçili ürünleri Türkiye ve tüm dünyaya sunuyoruz.",
    heroPrimaryCta: "Ürünleri Keşfet",
    heroSecondaryCta: "Canlı Destek Aç",
    featureGlobal: "Çok Dilli & Küresel Altyapı",
    featureAi: "Yapay Zeka Destekli Katalog",
    featureVerified: "Doğrulanmış Sipariş & SEO",
    searchPlaceholder: "Ürün, barkod veya kategori ara...",
    allCategories: "Tümü",
    generalCategory: "Genel",
    featuredCategory: "Öne Çıkanlar",
    inStockLabel: "Stokta",
    addToCart: "Sepete Ekle",
    outOfStock: "Tükendi",
    loadingCatalog: "Katalog yükleniyor...",
    noProductsFound: "Aramanıza uygun ürün bulunamadı.",
    cartTitle: "Sepetiniz",
    cartEmpty: "Sepetiniz şu anda boş.",
    subtotalLabel: "Ara Toplam",
    verifiedBuyer: "Doğrulanmış Sipariş",
    writeReview: "Siparişinle Değerlendir",
    reviewsTitle: "Doğrulanmış Müşteri Değerlendirmeleri",
    orderNumberLabel: "Sipariş Numaranız (Örn: PD-2026...)",
    yourNameLabel: "Adınız Soyadınız",
    ratingLabel: "Puanınız",
    commentLabel: "Ürün hakkındaki deneyiminiz",
    submitReview: "Değerlendirmeyi Yayınla",
    reviewSuccess: "Teşekkürler! Doğrulanmış yorumunuz yayınlandı.",
    reviewOrderError:
      "Bu sipariş numarası bulunamadı veya henüz teslim edilmedi.",
    footerLegal:
      "PASAJDANAL®, PASAJDANAL LLC (USA) bünyesinde faaliyet gösteren yapay zeka destekli küresel e-ticaret platformudur.",
    liveSupportButton: "Canlı Destek",
    liveSupportTitle: "PASAJDANAL Canlı Destek",
    liveSupportSubtitle: "PASAJDANAL LLC (USA) Müşteri Hattı",
    liveSupportGreeting:
      "Merhaba! PASAJDANAL canlı desteğe hoş geldiniz. Ürünler, para birimleri veya siparişiniz hakkında nasıl yardımcı olabilirim?",
    liveSupportInputPlaceholder: "Mesajınızı yazın...",
    liveSupportSend: "Gönder",
    liveSupportReply:
      "Mesajınız alındı. PASAJDANAL LLC (USA) destek ekibimiz en kısa sürede dönüş sağlayacaktır; dilerseniz ürün veya sipariş numaranızı da paylaşabilirsiniz.",
  },
  en: {
    brandTagline: "AI-Powered Global E-Commerce Platform",
    companyBadge: "Official Global Store by PASAJDANAL LLC (USA)",
    heroEyebrow: "PASAJDANAL LLC (USA) • AI-POWERED GLOBAL STOREFRONT",
    heroTitle: "Curated Products, Directly by PASAJDANAL.",
    heroSubtitle:
      "Powered by our AI-driven commerce catalog and operated by PASAJDANAL LLC (USA), delivering selected products worldwide.",
    heroPrimaryCta: "Explore Catalog",
    heroSecondaryCta: "Open Live Support",
    featureGlobal: "Multi-Language & Global",
    featureAi: "AI-Powered Catalog",
    featureVerified: "Verified Orders & SEO",
    searchPlaceholder: "Search products, SKU, barcode or category...",
    allCategories: "All",
    generalCategory: "General",
    featuredCategory: "Featured",
    inStockLabel: "In Stock",
    addToCart: "Add to Cart",
    outOfStock: "Out of Stock",
    loadingCatalog: "Loading catalog...",
    noProductsFound: "No matching products found.",
    cartTitle: "Shopping Cart",
    cartEmpty: "Your cart is currently empty.",
    subtotalLabel: "Subtotal",
    verifiedBuyer: "Verified Purchase",
    writeReview: "Review with Order ID",
    reviewsTitle: "Verified Customer Reviews",
    orderNumberLabel: "Order Number (e.g. PD-2026...)",
    yourNameLabel: "Your Name",
    ratingLabel: "Rating",
    commentLabel: "Share your experience with this product",
    submitReview: "Publish Verified Review",
    reviewSuccess: "Thank you! Your verified review has been published.",
    reviewOrderError:
      "Order number not found or order has not been delivered yet.",
    footerLegal:
      "PASAJDANAL® is an AI-powered global e-commerce platform operated by PASAJDANAL LLC (USA).",
    liveSupportButton: "Live Support",
    liveSupportTitle: "PASAJDANAL Live Support",
    liveSupportSubtitle: "PASAJDANAL LLC (USA) Customer Desk",
    liveSupportGreeting:
      "Hello! Welcome to PASAJDANAL Live Support. How can we help you with products, currencies, or your order?",
    liveSupportInputPlaceholder: "Type your message...",
    liveSupportSend: "Send",
    liveSupportReply:
      "We received your message. Our PASAJDANAL LLC (USA) support team will follow up shortly—feel free to share your order ID or question.",
  },
  de: {
    brandTagline: "KI-gestützte globale E-Commerce-Plattform",
    companyBadge: "Offizieller Global-Shop von PASAJDANAL LLC (USA)",
    heroEyebrow: "PASAJDANAL LLC (USA) • KI-GESTÜTZTER GLOBALER SHOP",
    heroTitle: "Ausgewählte Produkte direkt von PASAJDANAL.",
    heroSubtitle:
      "Mit KI-gestützter Katalogtechnologie und betrieben von PASAJDANAL LLC (USA) für Kunden weltweit.",
    heroPrimaryCta: "Sortiment entdecken",
    heroSecondaryCta: "Live-Support öffnen",
    featureGlobal: "Mehrsprachig & Global",
    featureAi: "KI-gestützter Katalog",
    featureVerified: "Verifizierte Bestellungen",
    searchPlaceholder: "Produkte, Barcode oder Kategorie suchen...",
    allCategories: "Alle",
    generalCategory: "Allgemein",
    featuredCategory: "Highlights",
    inStockLabel: "Auf Lager",
    addToCart: "In den Warenkorb",
    outOfStock: "Ausverkauft",
    loadingCatalog: "Katalog wird geladen...",
    noProductsFound: "Keine passenden Produkte gefunden.",
    cartTitle: "Warenkorb",
    cartEmpty: "Ihr Warenkorb ist derzeit leer.",
    subtotalLabel: "Zwischensumme",
    verifiedBuyer: "Verifizierter Kauf",
    writeReview: "Mit Bestellnummer bewerten",
    reviewsTitle: "Verifizierte Kundenbewertungen",
    orderNumberLabel: "Bestellnummer",
    yourNameLabel: "Ihr Name",
    ratingLabel: "Bewertung",
    commentLabel: "Ihre Erfahrung mit dem Produkt",
    submitReview: "Bewertung veröffentlichen",
    reviewSuccess: "Vielen Dank! Ihre verifizierte Bewertung ist online.",
    reviewOrderError:
      "Bestellnummer nicht gefunden oder Bestellung noch nicht zugestellt.",
    footerLegal:
      "PASAJDANAL® ist eine KI-gestützte globale E-Commerce-Plattform der PASAJDANAL LLC (USA).",
    liveSupportButton: "Live-Support",
    liveSupportTitle: "PASAJDANAL Live-Support",
    liveSupportSubtitle: "PASAJDANAL LLC (USA) Kundenservice",
    liveSupportGreeting:
      "Hallo! Willkommen beim PASAJDANAL Live-Support. Wie können wir Ihnen bei Produkten, Währungen oder Ihrer Bestellung helfen?",
    liveSupportInputPlaceholder: "Nachricht eingeben...",
    liveSupportSend: "Senden",
    liveSupportReply:
      "Ihre Nachricht ist eingegangen. Unser Team von PASAJDANAL LLC (USA) meldet sich in Kürze bei Ihnen.",
  },
  ar: {
    brandTagline: "منصة التجارة الإلكترونية العالمية المدعومة بالذكاء الاصطناعي",
    companyBadge: "المتجر العالمي الرسمي لشركة PASAJDANAL LLC (USA)",
    heroEyebrow: "PASAJDANAL LLC (USA) • متجر عالمي مدعوم بالذكاء الاصطناعي",
    heroTitle: "منتجات مختارة مباشرة من PASAJDANAL.",
    heroSubtitle:
      "منصة تجارة إلكترونية مدعومة بالذكاء الاصطناعي وتدار بواسطة PASAJDANAL LLC (USA) لخدمة العملاء حول العالم.",
    heroPrimaryCta: "تصفح المنتجات",
    heroSecondaryCta: "فتح الدعم المباشر",
    featureGlobal: "متعدد اللغات وعالمي",
    featureAi: "كتالوج بالذكاء الاصطناعي",
    featureVerified: "طلبات موثقة وSEO",
    searchPlaceholder: "ابحث عن منتج أو باركود أو فئة...",
    allCategories: "الكل",
    generalCategory: "عام",
    featuredCategory: "مميز",
    inStockLabel: "متوفر",
    addToCart: "أضف إلى السلة",
    outOfStock: "نفدت الكمية",
    loadingCatalog: "جارٍ تحميل الكتالوج...",
    noProductsFound: "لم يتم العثور على منتجات مطابقة.",
    cartTitle: "سلة التسوق",
    cartEmpty: "سلة التسوق فارغة حالياً.",
    subtotalLabel: "المجموع الفرعي",
    verifiedBuyer: "شراء موثق",
    writeReview: "قيّم برقم الطلب",
    reviewsTitle: "تقييمات العملاء الموثقة",
    orderNumberLabel: "رقم الطلب",
    yourNameLabel: "الاسم الكامل",
    ratingLabel: "التقييم",
    commentLabel: "شارك تجربتك مع المنتج",
    submitReview: "نشر التقييم",
    reviewSuccess: "شكراً لك! تم نشر تقييمك الموثق بنجاح.",
    reviewOrderError: "رقم الطلب غير موجود أو لم يتم تسليمه بعد.",
    footerLegal:
      "PASAJDANAL® منصة تجارة إلكترونية عالمية مدعومة بالذكاء الاصطناعي تدار بواسطة PASAJDANAL LLC (USA).",
    liveSupportButton: "الدعم المباشر",
    liveSupportTitle: "الدعم المباشر - PASAJDANAL",
    liveSupportSubtitle: "خدمة عملاء PASAJDANAL LLC (USA)",
    liveSupportGreeting:
      "مرحباً بك في الدعم المباشر لدى PASAJDANAL. كيف يمكننا مساعدتك بخصوص المنتجات أو العملات أو طلبك؟",
    liveSupportInputPlaceholder: "اكتب رسالتك هنا...",
    liveSupportSend: "إرسال",
    liveSupportReply:
      "تم استلام رسالتك. سيتواصل معك فريق الدعم التابع لشركة PASAJDANAL LLC (USA) في أقرب وقت ممكن.",
  },
};

export function translateCategoryLabel(
  rawCategory: string,
  locale: SupportedLocale = "tr"
): string {
  const t = UI_TRANSLATIONS[locale] || UI_TRANSLATIONS.tr;
  const clean = (rawCategory || "").trim();
  const lower = clean.toLowerCase();

  if (lower === "genel" || lower === "general" || lower === "allgemein") {
    return t.generalCategory;
  }
  if (
    lower === "öne çıkanlar" ||
    lower === "one cikanlar" ||
    lower === "featured"
  ) {
    return t.featuredCategory;
  }
  return clean || t.generalCategory;
}

export function formatLocalizedPrice(
  priceInTry: number,
  locale: SupportedLocale = "tr"
): string {
  const cfg = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.tr;
  const converted = (Number(priceInTry) || 0) * cfg.rateFromTry;
  const formatted = converted.toLocaleString(
    locale === "tr" ? "tr-TR" : locale === "de" ? "de-DE" : "en-US",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );
  return `${formatted} ${cfg.currencySymbol}`;
}

export function slugifyProduct(title: string, sku?: string): string {
  const trMap: Record<string, string> = {
    ç: "c",
    ğ: "g",
    ı: "i",
    İ: "i",
    ö: "o",
    ş: "s",
    ü: "u",
  };

  const normalized = title
    .split("")
    .map((ch) => trMap[ch] || ch)
    .join("")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const cleanSku = (sku || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleanSku ? `${normalized}-${cleanSku}` : normalized || "urun";
}

export interface SeoCatalogProduct {
  title: string;
  sku: string;
  barcode?: string;
  price: number;
  stock: number;
  image_url?: string;
  category?: string;
  description?: string;
  avgRating?: number;
  reviewCount?: number;
}

export function buildOrganizationJsonLd(locale: SupportedLocale = "tr") {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PASAJDANAL",
    legalName: COMPANY_LEGAL_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/favicon.ico`,
    foundingLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressCountry: "US",
      },
    },
    description: UI_TRANSLATIONS[locale].brandTagline,
    brand: {
      "@type": "Brand",
      name: "PASAJDANAL",
    },
  };
}

export function buildSingleProductJsonLd(
  product: SeoCatalogProduct,
  locale: SupportedLocale = "tr"
) {
  const cfg = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.tr;
  const productUrl = `${SITE_URL}/product/${slugifyProduct(
    product.title,
    product.sku
  )}`;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.title} | PASAJDANAL`,
    sku: product.sku,
    gtin: product.barcode || undefined,
    image: product.image_url ? [product.image_url] : undefined,
    description:
      product.description ||
      `${product.title} - ${UI_TRANSLATIONS[locale].brandTagline} (${COMPANY_DISPLAY_NAME}).`,
    category: translateCategoryLabel(product.category || "Genel", locale),
    brand: {
      "@type": "Brand",
      name: "PASAJDANAL",
    },
    ...(product.reviewCount && product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(product.avgRating || 5).toFixed(1),
            reviewCount: product.reviewCount,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: cfg.currency,
      price: (Number(product.price || 0) * cfg.rateFromTry).toFixed(2),
      availability:
        (product.stock ?? 0) > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: COMPANY_DISPLAY_NAME,
      },
    },
  };
}

export function buildStoreJsonLd(
  products: SeoCatalogProduct[],
  locale: SupportedLocale = "tr"
) {
  const cfg = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.tr;

  return [
    buildOrganizationJsonLd(locale),
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `PASAJDANAL (${COMPANY_DISPLAY_NAME}) Global Product Catalog`,
      itemListElement: products.slice(0, 50).map((p, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: p.title,
          sku: p.sku,
          gtin: p.barcode || undefined,
          image: p.image_url ? [p.image_url] : undefined,
          category: translateCategoryLabel(p.category || "Genel", locale),
          brand: {
            "@type": "Brand",
            name: "PASAJDANAL",
          },
          ...(p.reviewCount && p.reviewCount > 0
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: Number(p.avgRating || 5).toFixed(1),
                  reviewCount: p.reviewCount,
                },
              }
            : {}),
          offers: {
            "@type": "Offer",
            priceCurrency: cfg.currency,
            price: (Number(p.price || 0) * cfg.rateFromTry).toFixed(2),
            availability:
              (p.stock ?? 0) > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
            seller: {
              "@type": "Organization",
              name: COMPANY_DISPLAY_NAME,
            },
          },
        },
      })),
    },
  ];
}
