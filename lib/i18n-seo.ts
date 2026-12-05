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
    label: "English (Global)",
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
  searchPlaceholder: string;
  allCategories: string;
  addToCart: string;
  outOfStock: string;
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
}

export const UI_TRANSLATIONS: Record<
  SupportedLocale,
  UiTranslationDictionary
> = {
  tr: {
    brandTagline:
      "Türkiye'nin Yapay Zeka Destekli Küresel E-Ticaret Platformu",
    companyBadge: "PASAJDANAL LLC (USA) Resmi Küresel Mağazası",
    searchPlaceholder: "Ürün, barkod veya kategori ara...",
    allCategories: "Tümü",
    addToCart: "Sepete Ekle",
    outOfStock: "Tükendi",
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
  },
  en: {
    brandTagline: "AI-Powered Global E-Commerce Platform",
    companyBadge: "Operated by PASAJDANAL LLC (USA)",
    searchPlaceholder: "Search products, SKU, barcode or category...",
    allCategories: "All",
    addToCart: "Add to Cart",
    outOfStock: "Out of Stock",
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
  },
  de: {
    brandTagline: "KI-gestützte globale E-Commerce-Plattform",
    companyBadge: "Betrieben von PASAJDANAL LLC (USA)",
    searchPlaceholder: "Produkte, Barcode oder Kategorie suchen...",
    allCategories: "Alle",
    addToCart: "In den Warenkorb",
    outOfStock: "Ausverkauft",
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
  },
  ar: {
    brandTagline: "منصة التجارة الإلكترونية العالمية المدعومة بالذكاء الاصطناعي",
    companyBadge: "تدار بواسطة PASAJDANAL LLC (USA)",
    searchPlaceholder: "ابحث عن منتج أو باركود أو فئة...",
    allCategories: "الكل",
    addToCart: "أضف إلى السلة",
    outOfStock: "نفدت الكمية",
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
  },
};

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
    category: product.category || "General",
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
          category: p.category || "General",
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
