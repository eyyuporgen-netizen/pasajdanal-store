"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Search,
  Globe,
  ShoppingBag,
  Star,
  ShieldCheck,
  Sparkles,
  X,
  Plus,
  Minus,
  Camera,
  Send,
  ArrowRight,
  Mic,
  Video,
  Volume2,
  VolumeX,
  Box,
  RotateCw,
  ZoomIn,
  ZoomOut,
  ImagePlus,
  LifeBuoy,
  CheckCircle2,
  Home,
  Repeat,
} from "lucide-react";
import {
  SupportedLocale,
  LOCALE_CONFIGS,
  UI_TRANSLATIONS,
  COMPANY_DISPLAY_NAME,
  formatLocalizedPrice,
  translateCategoryLabel,
  buildStoreJsonLd,
  SeoCatalogProduct,
} from "@/lib/i18n-seo";
import VerifiedProductReviews, {
  ProductReviewItem,
} from "@/components/VerifiedProductReviews";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key"
);

interface StoreProductItem {
  id: string;
  sku: string;
  title: string;
  barcode: string;
  category: string;
  price: number;
  stock: number;
  image_url: string;
}

interface KadirMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  imagePreview?: string;
}

const PRODUCT_PHRASE_MAP: Array<{
  pattern: RegExp;
  en: string;
  de: string;
  ar: string;
}> = [
  {
    pattern: /tırnak\s*törpüleme\s*aleti/gi,
    en: "Nail Filing Tool",
    de: "Nagelfeil-Werkzeug",
    ar: "أداة برد الأظافر",
  },
  {
    pattern: /tırnak\s*törpüsü/gi,
    en: "Nail File",
    de: "Nagelfeile",
    ar: "مبرد أظافر",
  },
  {
    pattern: /tırnak/gi,
    en: "Nail",
    de: "Nagel",
    ar: "أظافر",
  },
  {
    pattern: /törpüleme|törpü/gi,
    en: "Filing",
    de: "Feilen",
    ar: "برد",
  },
  {
    pattern: /aleti|alet/gi,
    en: "Tool",
    de: "Werkzeug",
    ar: "أداة",
  },
  {
    pattern: /büyük/gi,
    en: "Large",
    de: "Groß",
    ar: "كبير",
  },
  {
    pattern: /küçük/gi,
    en: "Compact",
    de: "Kompakt",
    ar: "صغير",
  },
  {
    pattern: /ledli|led/gi,
    en: "LED",
    de: "LED",
    ar: "LED",
  },
  {
    pattern: /saat\s*yanan/gi,
    en: "Hour Burn",
    de: "Stunden Brenndauer",
    ar: "ساعة إضاءة",
  },
  {
    pattern: /saat/gi,
    en: "Hour",
    de: "Stunde",
    ar: "ساعة",
  },
  {
    pattern: /yanan/gi,
    en: "Glowing",
    de: "Leuchtend",
    ar: "مضيء",
  },
  {
    pattern: /parfüm/gi,
    en: "Perfume",
    de: "Parfüm",
    ar: "عطر",
  },
  {
    pattern: /bay/gi,
    en: "Men",
    de: "Herren",
    ar: "رجالي",
  },
  {
    pattern: /bayan|kadın/gi,
    en: "Women",
    de: "Damen",
    ar: "نسائي",
  },
  {
    pattern: /cam/gi,
    en: "Glass",
    de: "Glas",
    ar: "زجاج",
  },
  {
    pattern: /parlatma/gi,
    en: "Polishing",
    de: "Polieren",
    ar: "تلميع",
  },
  {
    pattern: /manikür\s*&\s*pedikür/gi,
    en: "Manicure & Pedicure",
    de: "Maniküre & Pediküre",
    ar: "مانيكير وباديكير",
  },
  {
    pattern: /terazi|kantar/gi,
    en: "Digital Scale",
    de: "Digitale Waage",
    ar: "ميزان رقمي",
  },
  {
    pattern: /serum/gi,
    en: "Serum",
    de: "Serum",
    ar: "سيروم",
  },
  {
    pattern: /sabun/gi,
    en: "Soap",
    de: "Seife",
    ar: "صابون",
  },
  {
    pattern: /krem/gi,
    en: "Cream",
    de: "Creme",
    ar: "كريم",
  },
  {
    pattern: /şampuan/gi,
    en: "Shampoo",
    de: "Shampoo",
    ar: "شامبو",
  },
  {
    pattern: /seti|set/gi,
    en: "Set",
    de: "Set",
    ar: "طقم",
  },
  {
    pattern: /gülenyüz/gi,
    en: "Smile",
    de: "Smile",
    ar: "سمايل",
  },
  {
    pattern: /hassas/gi,
    en: "Precision",
    de: "Präzision",
    ar: "دقيق",
  },
];

function translateProductTitle(
  rawTitle: string,
  locale: SupportedLocale
): string {
  const cleanTitle = (rawTitle || "").trim();
  if (!cleanTitle || locale === "tr") return cleanTitle;

  const brandToken = "__PASAJDANAL_BRAND__";
  let working = cleanTitle.replace(/pasajdanal/gi, brandToken);

  for (const entry of PRODUCT_PHRASE_MAP) {
    const replacement =
      locale === "en" ? entry.en : locale === "de" ? entry.de : entry.ar;
    working = working.replace(entry.pattern, replacement);
  }

  return working.replace(new RegExp(brandToken, "g"), "PASAJDANAL").trim();
}

function inferTextLocale(
  input: string,
  fallback: SupportedLocale
): SupportedLocale {
  const clean = (input || "").trim();
  if (!clean) return fallback;
  if (/[\u0600-\u06FF]/.test(clean)) return "ar";
  if (/[çğıöşüÇĞİÖŞÜ]/.test(clean)) return "tr";
  const lower = clean.toLowerCase();
  if (
    /\b(hello|hi|product|price|order|help|shipping|support|how are you|cart|add|remove)\b/i.test(
      lower
    )
  )
    return "en";
  if (
    /\b(hallo|produkt|preis|bestellung|hilfe|versand|entfernen)\b/i.test(
      lower
    )
  )
    return "de";
  return fallback;
}

const NUMBER_WORDS: Record<string, number> = {
  bir: 1,
  iki: 2,
  üç: 3,
  dört: 4,
  beş: 5,
  altı: 6,
  yedi: 7,
  sekiz: 8,
  dokuz: 9,
  on: 10,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  eins: 1,
  zwei: 2,
  drei: 3,
  vier: 4,
  fünf: 5,
  واحد: 1,
  اثنين: 2,
  ثلاثة: 3,
  أربعة: 4,
  خمسة: 5,
};

function extractNumber(lower: string): number | null {
  const numMatch = lower.match(/\b([1-9]|[1-9][0-9])\b/);
  if (numMatch) {
    const parsed = parseInt(numMatch[1], 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    if (new RegExp(`\\b${word}\\b`, "i").test(lower)) return val;
  }
  return null;
}

function parseRemoveQuantityFromCommand(text: string): number | null {
  const lower = (text || "").toLowerCase();
  const isRemoveIntent =
    /sepetten\s*(çıkar|sil|kaldır|azalt)|çıkar|kaldır|sil|remove|delete|from\s*cart|entfernen|löschen|احذف|إزالة/i.test(
      lower
    );
  if (!isRemoveIntent) return null;

  return extractNumber(lower) ?? 1;
}

function parseAddQuantityFromCommand(text: string): number | null {
  if (parseRemoveQuantityFromCommand(text) !== null) return null;

  const lower = (text || "").toLowerCase();
  const isAddIntent =
    /sepete\s*(ekle|at)|ekle|add\s*to\s*cart|in\s*den\s*warenkorb|أضف\s*إلى\s*السلة|\b\d+\s*(adet|tane|piece|stück)\b/i.test(
      lower
    );
  if (!isAddIntent) return null;

  return extractNumber(lower) ?? 1;
}

function isProductInfoQuestion(text: string): boolean {
  return /hakkında|bilgi|nedir|ne\s*işe\s*yarar|nasıl\s*kullan|temizlen|muhafaza|saklan|özellik|detay|about|how\s*to\s*use|clean|store|info|details/i.test(
    text || ""
  );
}

function buildComprehensiveProductDetails(
  prod: StoreProductItem,
  lang: SupportedLocale
): string {
  const title = translateProductTitle(prod.title, lang);
  const priceText = formatLocalizedPrice(prod.price, lang);
  const catText = translateCategoryLabel(prod.category, lang);
  const isNailFile = /tırnak|törpü|nail|file|nagel/i.test(
    `${prod.title} ${title}`
  );

  if (lang === "en") {
    if (isNailFile) {
      return [
        `• **${title}** (${priceText}, Stock: ${prod.stock}, Category: ${catText})`,
        `• **What it is:** A precision nail filing/polishing tool designed to shape nail edges smoothly and refine nail surfaces without harsh tearing.`,
        `• **How to use:** Lightly file in one direction from outer edge toward the center of the nail; avoid aggressive back-and-forth sawing on thin nails.`,
        `• **Cleaning & hygiene:** Brush off nail dust after each use, wash gently with mild soap and lukewarm water (or wipe with an alcohol-free/suitable surface wipe), and dry completely.`,
        `• **Storage:** Store dry in its protective case or clean pouch away from moisture, direct heat, and sharp metal pressure.`,
      ].join("\n");
    }
    return [
      `• **${title}** (${priceText}, Stock: ${prod.stock}, Category: ${catText})`,
      `• **What it is:** A retail product listed in ${catText} on PASAJDANAL (SKU: ${prod.sku}).`,
      `• **How to use:** Follow the product's intended daily application/usage guidelines and inspect dimensions/specifications before use.`,
      `• **Cleaning & care:** Clean gently with a soft cloth appropriate to its material; avoid harsh chemicals or abrasive pads unless specified.`,
      `• **Storage:** Keep in a cool, dry place away from direct sunlight, humidity, and heavy impacts.`,
    ].join("\n");
  }

  if (isNailFile) {
    return [
      `• **${title}** — ${priceText} (Stok: ${prod.stock}, Kategori: ${catText})`,
      `• **Ne işe yarar / Nedir:** Tırnak kenarlarını pürüzsüz şekilde şekillendirmeye ve tırnak yüzeyini nazikçe düzeltip parlatmaya yardımcı bakım ürünüdür.`,
      `• **Nasıl kullanılır:** Tırnaklar kuru veya hafif nemliyken kenardan ortaya doğru tek yönde, nazik hareketlerle törpüleyin; tırnak katmanlarını yormamak için sert ileri-geri sürtmeden kaçının.`,
      `• **Nasıl temizlenir:** Her kullanım sonrası tırnak tozunu yumuşak bir fırçayla temizleyin; ılık su ve hafif sabunla nazikçe yıkayıp (cam/uygun yüzeyse malzeme sınırlarına dikkat ederek) tamamen kurulayın.`,
      `• **Nasıl muhafaza edilir:** Nemden, doğrudan güneş ışığından ve darbeden uzak, kuru bir kılıf veya kutu içinde saklayın.`,
    ].join("\n");
  }

  return [
    `• **${title}** — ${priceText} (Stok: ${prod.stock}, Kategori: ${catText})`,
    `• **Ne işe yarar / Nedir:** PASAJDANAL'da ${catText} kategorisinde sunulan ${title} ürünüdür (SKU: ${prod.sku}).`,
    `• **Nasıl kullanılır:** Ürünü kullanım amacına uygun şekilde, aşırı baskı uygulamadan ve talimatlarına göre kullanın.`,
    `• **Nasıl temizlenir:** Kullanım sonrası malzeme yapısına uygun yumuşak, hafif nemli veya kuru bir bezle nazikçe temizleyin; aşındırıcı kimyasallardan kaçının.`,
    `• **Nasıl muhafaza edilir:** Oda sıcaklığında, nem ve doğrudan güneş ışığından uzak, temiz ve kuru bir alanda muhafaza edin.`,
  ].join("\n");
}

export default function PasajdanalStorePage() {
  const [locale, setLocale] = useState<SupportedLocale>("tr");
  const [products, setProducts] = useState<StoreProductItem[]>([]);
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedProduct, setSelectedProduct] =
    useState<StoreProductItem | null>(null);
  const [activeProductForVoice, setActiveProductForVoice] =
    useState<StoreProductItem | null>(null);
  const [cart, setCart] = useState<
    Array<{ product: StoreProductItem; qty: number }>
  >([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [selectedSubPlan, setSelectedSubPlan] = useState<"30" | "60">("30");

  // Hologram + 3D Ürün İnceleme Sahnesi
  const [view3DEnabled, setView3DEnabled] = useState(true);
  const [hologramMode, setHologramMode] = useState(true);
  const [rotate3D, setRotate3D] = useState({ x: 12, y: -20 });
  const [zoom3D, setZoom3D] = useState(1);
  const [autoSpin3D, setAutoSpin3D] = useState(true);
  const [kadirAvatarBroken, setKadirAvatarBroken] = useState(false);

  // Kadir Yapay Zeka Canlı Destek + Tüm Dillerde Erkek Ses + Görsel + Talep Formu
  const [isKadirOpen, setIsKadirOpen] = useState(false);
  const [kadirInput, setKadirInput] = useState("");
  const [kadirThinking, setKadirThinking] = useState(false);
  const [kadirMessages, setKadirMessages] = useState<KadirMessage[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [videoPreviewActive, setVideoPreviewActive] = useState(false);
  const [attachedKadirImage, setAttachedKadirImage] = useState<{
    name: string;
    dataUrl: string;
  } | null>(null);

  // Geri Dönüş / Destek Talebi Formu
  const [isTicketFormOpen, setIsTicketFormOpen] = useState(false);
  const [ticketName, setTicketName] = useState("");
  const [ticketContact, setTicketContact] = useState("");
  const [ticketTopic, setTicketTopic] = useState("Genel Destek / Sipariş");
  const [ticketNote, setTicketNote] = useState("");
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [createdTicketCode, setCreatedTicketCode] = useState<string | null>(
    null
  );

  const pageTopRef = useRef<HTMLDivElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const kadirImageInputRef = useRef<HTMLInputElement | null>(null);
  const drag3DRef = useRef<{ active: boolean; startX: number; startY: number }>({
    active: false,
    startX: 0,
    startY: 0,
  });

  const localeConfig = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.tr;
  const t = UI_TRANSLATIONS[locale] || UI_TRANSLATIONS.tr;

  const getKadirGreeting = (loc: SupportedLocale) => {
    switch (loc) {
      case "en":
        return "Hi, I'm Kadir — PASAJDANAL's AI shopping & support assistant. Ask me about any product's usage, care & storage, 3D hologram view, photo search, or cart commands.";
      case "de":
        return "Hallo, ich bin Kadir — der KI-Assistent von PASAJDANAL. Fragen Sie mich nach Anwendung, Pflege & Aufbewahrung, 3D-Hologramm, Fotosuche oder Warenkorb-Befehlen.";
      case "ar":
        return "مرحباً، أنا قادر — مساعد الذكاء الاصطناعي لمتجر PASAJDANAL. اسألني عن أي منتج وطريقة استخدامه وتنظيفه وحفظه أو العرض ثلاثي الأبعاد أو السلة.";
      default:
        return "Merhaba, ben Kadir — PASAJDANAL yapay zeka asistanıyım. Ürünlerin ne olduğu, nasıl kullanıldığı, temizliği ve saklanması, 3D hologram inceleme veya sepet komutları hakkında sorabilirsin.";
    }
  };

  const pickMaleVoiceForLocale = (
    targetLocale: SupportedLocale
  ): SpeechSynthesisVoice | null => {
    if (typeof window === "undefined" || !("speechSynthesis" in window))
      return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return null;

    const langPrefixMap: Record<SupportedLocale, string[]> = {
      tr: ["tr"],
      en: ["en"],
      de: ["de"],
      ar: ["ar"],
    };
    const prefixes = langPrefixMap[targetLocale] || ["tr"];

    const langVoices = voices.filter((v) =>
      prefixes.some((p) => (v.lang || "").toLowerCase().startsWith(p))
    );
    const pool = langVoices.length > 0 ? langVoices : voices;

    const maleHints = [
      "male",
      "man",
      "erkek",
      "david",
      "mark",
      "daniel",
      "arthur",
      "james",
      "george",
      "stefan",
      "martin",
      "lukas",
      "ahmet",
      "emre",
      "yusuf",
      "kerem",
      "hamed",
      "tarik",
      "naayef",
      "zeki",
    ];
    const femaleHints = [
      "female",
      "woman",
      "kadın",
      "zira",
      "samantha",
      "victoria",
      "hazel",
      "susan",
      "hedda",
      "katja",
      "yelda",
      "salma",
      "laila",
    ];

    const scored = pool.map((v) => {
      const nameLower = `${v.name} ${v.voiceURI}`.toLowerCase();
      let score = 0;
      if (maleHints.some((h) => nameLower.includes(h))) score += 10;
      if (femaleHints.some((h) => nameLower.includes(h))) score -= 10;
      if (!v.localService) score += 1;
      return { voice: v, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.voice || pool[0] || null;
  };

  const speakKadirText = (
    text: string,
    targetLocale: SupportedLocale,
    forceSpeak = false
  ) => {
    if ((!voiceEnabled && !forceSpeak) || typeof window === "undefined") return;
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = text.replace(/[•*#]/g, " ").trim();
      if (!cleanText) return;
      const utter = new SpeechSynthesisUtterance(cleanText);
      const langMap: Record<SupportedLocale, string> = {
        tr: "tr-TR",
        en: "en-US",
        de: "de-DE",
        ar: "ar-SA",
      };
      utter.lang = langMap[targetLocale] || "tr-TR";
      const chosenMaleVoice = pickMaleVoiceForLocale(targetLocale);
      if (chosenMaleVoice) {
        utter.voice = chosenMaleVoice;
      }
      utter.pitch = 0.86;
      utter.rate = 1.0;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    } catch {
      setIsSpeaking(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    const saved = window.localStorage.getItem(
      "pasajdanal_locale"
    ) as SupportedLocale | null;
    const initial = saved && LOCALE_CONFIGS[saved] ? saved : "tr";
    setLocale(initial);
    setKadirMessages([
      {
        id: "kadir-init",
        role: "assistant",
        content: getKadirGreeting(initial),
      },
    ]);
    loadCatalogAndReviews();
  }, []);

  useEffect(() => {
    if (!selectedProduct || !view3DEnabled || !autoSpin3D) return;
    const interval = setInterval(() => {
      setRotate3D((prev) => ({
        x: prev.x,
        y: prev.y >= 180 ? -180 : prev.y + 2.5,
      }));
    }, 55);
    return () => clearInterval(interval);
  }, [selectedProduct, view3DEnabled, autoSpin3D]);

  const handleLocaleChange = (next: SupportedLocale) => {
    setLocale(next);
    window.localStorage.setItem("pasajdanal_locale", next);
    setKadirMessages((prev) =>
      prev.length <= 1
        ? [
            {
              id: "kadir-init",
              role: "assistant",
              content: getKadirGreeting(next),
            },
          ]
        : prev
    );
  };

  const handleGoHome = () => {
    setSelectedCategory("ALL");
    setSearchQuery("");
    setSelectedProduct(null);
    setIsCartOpen(false);
    setIsSubscriptionModalOpen(false);
    pageTopRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  async function loadCatalogAndReviews() {
    setLoading(true);
    try {
      const [{ data: prodRows }, { data: revRows }] = await Promise.all([
        supabase.from("master_products").select("*").limit(1000),
        supabase
          .from("store_reviews")
          .select("*")
          .eq("is_approved", true)
          .order("created_at", { ascending: false })
          .limit(500),
      ]);

      if (prodRows) {
        const mapped: StoreProductItem[] = prodRows
          .map((row: any, idx: number) => {
            const sku = String(
              row.master_sku || row.barcode || `ITEM-${idx}`
            ).trim();
            const rawPrice = Number(row.sale_price ?? row.price ?? 0);
            const rawStock = Number(
              row.stock_quantity ?? row.stock ?? row.quantity ?? 0
            );
            const rawCat = String(row.category || "Genel").trim();

            return {
              id: sku || String(idx),
              sku,
              title: String(
                row.product_name || row.title || "PASAJDANAL Ürün"
              ).trim(),
              barcode: String(row.barcode || "").trim(),
              category:
                rawCat && rawCat.toUpperCase() !== "NULL" ? rawCat : "Genel",
              price: isNaN(rawPrice) ? 0 : rawPrice,
              stock: isNaN(rawStock) ? 0 : rawStock,
              image_url: String(row.image_url || "").trim(),
            };
          })
          .filter((item) => item.stock > 0);

        setProducts(mapped);
      }

      if (revRows) {
        setReviews(revRows as ProductReviewItem[]);
      }
    } finally {
      setLoading(false);
    }
  }

  const reviewStatsBySku = useMemo(() => {
    const map: Record<string, { avg: number; count: number }> = {};
    const grouped: Record<string, number[]> = {};
    reviews.forEach((r) => {
      if (!grouped[r.product_sku]) grouped[r.product_sku] = [];
      grouped[r.product_sku].push(Number(r.rating || 5));
    });
    Object.entries(grouped).forEach(([sku, list]) => {
      map[sku] = {
        avg: Number((list.reduce((a, b) => a + b, 0) / list.length).toFixed(1)),
        count: list.length,
      };
    });
    return map;
  }, [reviews]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ["ALL", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const catOk =
        selectedCategory === "ALL" || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const displayTitle = translateProductTitle(p.title, locale).toLowerCase();
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        displayTitle.includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        translateCategoryLabel(p.category, locale).toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, selectedCategory, searchQuery, locale]);

  const jsonLdPayload = useMemo(() => {
    const seoList: SeoCatalogProduct[] = filteredProducts.map((p) => ({
      title: translateProductTitle(p.title, locale),
      sku: p.sku,
      barcode: p.barcode,
      price: p.price,
      stock: p.stock,
      image_url: p.image_url,
      category: p.category,
      avgRating: reviewStatsBySku[p.sku]?.avg,
      reviewCount: reviewStatsBySku[p.sku]?.count,
    }));
    return buildStoreJsonLd(seoList, locale);
  }, [filteredProducts, reviewStatsBySku, locale]);

  const addToCart = (product: StoreProductItem, quantity = 1) => {
    if (!product || product.stock <= 0) return;
    const safeQty = Math.max(1, Math.min(product.stock, quantity));
    setCart((prev) => {
      const found = prev.find((item) => item.product.sku === product.sku);
      if (found) {
        return prev.map((item) =>
          item.product.sku === product.sku
            ? {
                ...item,
                qty: Math.min(product.stock, item.qty + safeQty),
              }
            : item
        );
      }
      return [...prev, { product, qty: safeQty }];
    });
  };

  const removeFromCart = (product: StoreProductItem, quantity = 1) => {
    if (!product) return;
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.sku === product.sku
            ? { ...item, qty: Math.max(0, item.qty - quantity) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const updateCartQty = (sku: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.sku === sku
            ? { ...item, qty: Math.max(0, item.qty + delta) }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handleOpenProductModal = (prod: StoreProductItem) => {
    setSelectedProduct(prod);
    setActiveProductForVoice(prod);
    setView3DEnabled(true);
    setHologramMode(true);
    setZoom3D(1.04);
    setRotate3D({ x: 12, y: -20 });
    setAutoSpin3D(true);
  };

  const findProductByMention = (queryText: string): StoreProductItem | null => {
    const q = (queryText || "").toLowerCase();
    const keywords = q
      .replace(
        /hakkında|bilgi|alabilir|miyim|nedir|nasıl|kullanılır|temizlenir|muhafaza|edilir|sepete|sepetten|çıkar|ekle|adet|tane/gi,
        " "
      )
      .split(/\s+/)
      .filter((w) => w.length >= 2);

    if (keywords.length > 0) {
      const scored = products
        .map((p) => {
          const hay = `${p.title} ${translateProductTitle(
            p.title,
            locale
          )} ${p.category}`.toLowerCase();
          let score = 0;
          for (const kw of keywords) {
            if (hay.includes(kw)) score += 2;
          }
          return { p, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);

      if (scored.length > 0) return scored[0].p;
    }

    return selectedProduct || activeProductForVoice || null;
  };

  const processKadirQuery = async (
    rawQuery: string,
    targetLang: SupportedLocale,
    imgPayload?: { name: string; dataUrl: string } | null
  ) => {
    const cleanText =
      rawQuery ||
      (targetLang === "en"
        ? `Attached image: ${imgPayload?.name}`
        : `Görsel eklendi: ${imgPayload?.name}`);

    const userMsg: KadirMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: cleanText,
      imagePreview: imgPayload?.dataUrl,
    };

    const nextHistory = [...kadirMessages, userMsg];
    setKadirMessages(nextHistory);
    setKadirThinking(true);

    const mentionedProduct = findProductByMention(cleanText);
    if (mentionedProduct) {
      setActiveProductForVoice(mentionedProduct);
    }

    // 1. Önce "sepetten çıkar / sil / kaldır" komutunu kontrol et
    const removeQty = parseRemoveQuantityFromCommand(cleanText);
    if (removeQty) {
      const targetProd =
        mentionedProduct ||
        cart[cart.length - 1]?.product ||
        selectedProduct ||
        activeProductForVoice ||
        null;

      if (targetProd) {
        removeFromCart(targetProd, removeQty);
        const prodName = translateProductTitle(targetProd.title, targetLang);
        const remMsg =
          targetLang === "en"
            ? `Removed ${removeQty} x "${prodName}" from your cart.`
            : `"${prodName}" ürününden ${removeQty} adet sepetten çıkarıldı.`;

        setKadirMessages((prev) => [
          ...prev,
          { id: `a-${Date.now() + 1}`, role: "assistant", content: remMsg },
        ]);
        speakKadirText(remMsg, targetLang);
        setKadirThinking(false);
        return;
      }
    }

    // 2. Sonra "sepete ekle" komutunu kontrol et
    const addQty = parseAddQuantityFromCommand(cleanText);
    if (addQty) {
      const targetProd =
        mentionedProduct ||
        selectedProduct ||
        activeProductForVoice ||
        null;

      if (targetProd) {
        addToCart(targetProd, addQty);
        const prodName = translateProductTitle(targetProd.title, targetLang);
        const cartMsg =
          targetLang === "en"
            ? `Added ${addQty} x "${prodName}" to your cart.`
            : `"${prodName}" ürününden ${addQty} adet sepete eklendi.`;

        setKadirMessages((prev) => [
          ...prev,
          { id: `a-${Date.now() + 1}`, role: "assistant", content: cartMsg },
        ]);
        speakKadirText(cartMsg, targetLang);
        setKadirThinking(false);
        return;
      }
    }

    // 3. Ürün hakkında detaylı bilgi sorusuysa (ne olduğu, kullanımı, temizliği, muhafazası)
    if (isProductInfoQuestion(cleanText) && mentionedProduct && !imgPayload) {
      const detailReply = buildComprehensiveProductDetails(
        mentionedProduct,
        targetLang
      );
      setKadirMessages((prev) => [
        ...prev,
        { id: `a-${Date.now() + 1}`, role: "assistant", content: detailReply },
      ]);
      speakKadirText(detailReply, targetLang);
      setKadirThinking(false);
      return;
    }

    // 4. Katalog + Gemini / Site Ajanı API çağrısı
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: cleanText,
          locale: targetLang,
          currency: LOCALE_CONFIGS[targetLang].currency,
          imageDataUrl: imgPayload?.dataUrl || "",
          selectedProduct: mentionedProduct
            ? {
                title: translateProductTitle(mentionedProduct.title, targetLang),
                sku: mentionedProduct.sku,
                price: formatLocalizedPrice(mentionedProduct.price, targetLang),
                stock: mentionedProduct.stock,
              }
            : null,
          messages: nextHistory.slice(-8),
          catalog: products.slice(0, 100).map((p) => ({
            title: translateProductTitle(p.title, targetLang),
            sku: p.sku,
            barcode: p.barcode,
            price: formatLocalizedPrice(p.price, targetLang),
            category: translateCategoryLabel(p.category, targetLang),
            stock: p.stock,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const responseLang: SupportedLocale =
          data?.detectedLocale &&
          LOCALE_CONFIGS[data.detectedLocale as SupportedLocale]
            ? (data.detectedLocale as SupportedLocale)
            : targetLang;
        let replyText = String(
          data?.reply || data?.message || data?.answer || ""
        ).trim();

        if (replyText && mentionedProduct && isProductInfoQuestion(cleanText)) {
          replyText = `${replyText}\n\n${buildComprehensiveProductDetails(
            mentionedProduct,
            responseLang
          )}`;
        }

        if (replyText) {
          setKadirMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now() + 1}`,
              role: "assistant",
              content: replyText,
            },
          ]);
          speakKadirText(replyText, responseLang);
          setKadirThinking(false);
          return;
        }
      }
    } catch {
      // Yerel akıllı yanıta düş
    }

    const fallbackReply = mentionedProduct
      ? buildComprehensiveProductDetails(mentionedProduct, targetLang)
      : targetLang === "en"
      ? "Ask me about any product's usage, cleaning, or storage, or say e.g. 'add 2 to cart' or 'remove 1 from cart'."
      : "Herhangi bir ürünün ne olduğunu, nasıl kullanıldığını, temizliğini ve saklanmasını sorabilir ya da 'sepete 2 adet ekle' / 'sepetten 1 adet çıkar' diyebilirsin.";

    setKadirMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        content: fallbackReply,
      },
    ]);
    speakKadirText(fallbackReply, targetLang);
    setKadirThinking(false);
  };

  const handlePhotoSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const baseName = file.name
      .replace(/\.[^/.]+$/, "")
      .replace(/[-_]+/g, " ");
    setSearchQuery(baseName);
    setIsKadirOpen(true);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl =
        typeof reader.result === "string" ? reader.result : undefined;
      void processKadirQuery(
        locale === "tr"
          ? `Bu görseli sitede tara ve ürün özelliklerini, kullanımını, temizliğini ve muhafazasını anlat: ${baseName}`
          : `Scan this image on the site and explain product features, usage, cleaning, and storage: ${baseName}`,
        locale,
        dataUrl ? { name: file.name, dataUrl } : null
      );
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleKadirAttachImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAttachedKadirImage({
          name: file.name,
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleStartVoiceInput = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRec) {
      speakKadirText(
        locale === "tr"
          ? "Tarayıcınız sesle dikteyi desteklemiyor; yanıtları erkek ses tonuyla okumaya devam ediyorum."
          : "Voice recognition is not supported in this browser; text-to-speech remains active.",
        locale,
        true
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      const langMap: Record<SupportedLocale, string> = {
        tr: "tr-TR",
        en: "en-US",
        de: "de-DE",
        ar: "ar-SA",
      };
      recognition.lang = langMap[locale] || "tr-TR";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = String(
          event.results?.[0]?.[0]?.transcript || ""
        ).trim();
        if (transcript) {
          const detected = inferTextLocale(transcript, locale);
          if (detected !== locale) {
            handleLocaleChange(detected);
          }
          setIsKadirOpen(true);
          void processKadirQuery(transcript, detected, attachedKadirImage);
          setAttachedKadirImage(null);
        }
      };
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleKadirSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = kadirInput.trim();
    const imgToSend = attachedKadirImage;
    if ((!text && !imgToSend) || kadirThinking) return;

    const detectedLang = inferTextLocale(text, locale);
    if (detectedLang !== locale) {
      handleLocaleChange(detectedLang);
    }

    setKadirInput("");
    setAttachedKadirImage(null);
    await processKadirQuery(text, detectedLang, imgToSend);
  };

  async function handleCreateSupportTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!ticketName.trim() || !ticketContact.trim() || !ticketNote.trim())
      return;

    setTicketSubmitting(true);
    const code = `PD-TKT-${Date.now().toString().slice(-6)}`;
    try {
      const { error } = await supabase.from("store_support_requests").insert([
        {
          ticket_code: code,
          customer_name: ticketName.trim(),
          contact_info: ticketContact.trim(),
          topic: ticketTopic,
          message: ticketNote.trim(),
          detected_locale: locale,
          status: "Açık",
        },
      ]);

      const confirmationText =
        locale === "en"
          ? `Callback request created (${code}). Our PASAJDANAL support team will reach out to you soon.`
          : `Geri dönüş talebin oluşturuldu (${code}). PASAJDANAL destek ekibimiz en kısa sürede seninle iletişime geçecek.`;

      setCreatedTicketCode(code);
      setTicketName("");
      setTicketContact("");
      setTicketNote("");
      setIsTicketFormOpen(false);
      setKadirMessages((prev) => [
        ...prev,
        {
          id: `tkt-${Date.now()}`,
          role: "assistant",
          content: error
            ? `${confirmationText} (Not: ${error.message})`
            : confirmationText,
        },
      ]);
      speakKadirText(confirmationText, locale);
    } finally {
      setTicketSubmitting(false);
    }
  }

  useEffect(() => {
    if (!kadirThinking) return;
    const timer = setTimeout(() => setKadirThinking(false), 14000);
    return () => clearTimeout(timer);
  }, [kadirThinking]);

  const totalCartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.qty, 0),
    [cart]
  );

  const totalCartTry = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price * item.qty, 0),
    [cart]
  );

  const homeButtonLabel: Record<SupportedLocale, string> = {
    tr: "Ana Sayfa",
    en: "Home",
    de: "Startseite",
    ar: "الرئيسية",
  };

  const heroTitleByLocale: Record<SupportedLocale, string> = {
    tr: "Seçkin Ürünler, Aracısız Doğrudan PASAJDANAL Güvencesiyle.",
    en: "Curated Products, Directly by PASAJDANAL.",
    de: "Ausgewählte Produkte direkt von PASAJDANAL.",
    ar: "منتجات مختارة مباشرة من PASAJDANAL.",
  };

  const heroSubByLocale: Record<SupportedLocale, string> = {
    tr: "Ürünleri yapay zeka destekli 3D hologram vitrinimizde inceleyin, ihtiyacınıza en uygun ürünü kolayca bulun veya düzenli gönderim avantajlarından yararlanın.",
    en: "Explore products in our AI-powered 3D hologram storefront, find what fits best, and enjoy direct PASAJDANAL service.",
    de: "Entdecken Sie Produkte in unserem KI-gestützten 3D-Hologramm-Shop und finden Sie das passende Produkt.",
    ar: "استكشف المنتجات في متجرنا الهولوغرافي ثلاثي الأبعاد المدعوم بالذكاء الاصطناعي.",
  };

  const cartButtonLabel: Record<SupportedLocale, string> = {
    tr: "Sepetim",
    en: "Cart",
    de: "Warenkorb",
    ar: "السلة",
  };

  const quickActionLabels: Record<
    SupportedLocale,
    {
      explore: string;
      askKadir: string;
      photoFind: string;
      subscriptionBtn: string;
      kadirSub: string;
      view3dLabel: string;
      holoLabel: string;
      drag3dHint: string;
      ticketBtn: string;
      speakNowBtn: string;
    }
  > = {
    tr: {
      explore: "Koleksiyonu Keşfet",
      askKadir: "Kadir'e Danış",
      photoFind: "Fotoğrafla Bul",
      subscriptionBtn: "Abonelik Sistemi",
      kadirSub: "Yapay Zeka Ajanı • Sesli & Görüntülü",
      view3dLabel: "3D Görünüm",
      holoLabel: "Hologram",
      drag3dHint: "Sürükleyerek 360° döndürün",
      ticketBtn: "Geri Dönüş Talebi Oluştur",
      speakNowBtn: "Sesli Oku",
    },
    en: {
      explore: "Explore Collection",
      askKadir: "Ask Kadir AI",
      photoFind: "Find by Photo",
      subscriptionBtn: "Subscription System",
      kadirSub: "AI Agent • Voice & Video",
      view3dLabel: "3D View",
      holoLabel: "Hologram",
      drag3dHint: "Drag to rotate 360°",
      ticketBtn: "Create Callback Request",
      speakNowBtn: "Speak Aloud",
    },
    de: {
      explore: "Kollektion entdecken",
      askKadir: "Kadir KI fragen",
      photoFind: "Per Foto finden",
      subscriptionBtn: "Abo-System",
      kadirSub: "KI-Agent • Sprache & Video",
      view3dLabel: "3D-Ansicht",
      holoLabel: "Hologramm",
      drag3dHint: "Ziehen zum 360°-Drehen",
      ticketBtn: "Rückrufanfrage erstellen",
      speakNowBtn: "Vorlesen",
    },
    ar: {
      explore: "استكشف المجموعة",
      askKadir: "اسأل قادر بالذكاء الاصطناعي",
      photoFind: "ابحث بالصورة",
      subscriptionBtn: "نظام الاشتراك",
      kadirSub: "مساعد ذكي • صوت وفيديو",
      view3dLabel: "عرض 3D",
      holoLabel: "هولوغرام",
      drag3dHint: "اسحب للدوران 360°",
      ticketBtn: "إنشاء طلب متابعة",
      speakNowBtn: "قراءة صوتية",
    },
  };

  const qLabels = quickActionLabels[locale] || quickActionLabels.tr;

  const renderKadirAvatar = (sizeClass = "w-9 h-9", textClass = "text-sm") => {
    if (!kadirAvatarBroken) {
      return (
        <img
          src="/kadir.png"
          alt="Kadir"
          onError={() => setKadirAvatarBroken(true)}
          className={`${sizeClass} rounded-full object-cover border border-sky-400/50 shrink-0 bg-slate-800`}
        />
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-full bg-[#0057FF] flex items-center justify-center font-black ${textClass} text-white shrink-0`}
      >
        K
      </div>
    );
  };

  return (
    <div
      ref={pageTopRef}
      dir={localeConfig.dir}
      className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdPayload) }}
      />

      {/* Üst Kurumsal & Dil/Para Birimi Barı */}
      <div className="bg-slate-950 text-white text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="font-semibold">{t.companyBadge}</span>
            <span className="hidden lg:inline text-slate-500">•</span>
            <span className="hidden lg:inline text-slate-300">
              {t.brandTagline}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 rounded-xl p-1">
            <Globe className="w-3.5 h-3.5 text-sky-300 ml-1" />
            {(Object.keys(LOCALE_CONFIGS) as SupportedLocale[]).map((loc) => {
              const cfg = LOCALE_CONFIGS[loc];
              const active = locale === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleLocaleChange(loc)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition flex items-center gap-1 ${
                    active
                      ? "bg-[#0057FF] text-white shadow-xs"
                      : "text-slate-300 hover:text-white hover:bg-white/10"
                  }`}
                >
                  <span>{cfg.flag}</span>
                  <span className="opacity-85">({cfg.currencySymbol})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Marka Başlığı, Ana Sayfa Butonu, Arama & Sepetim */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0057FF] text-white flex items-center justify-center font-black text-lg shadow-xs">
                P
              </div>
              <div>
                <span className="block text-lg font-black tracking-tight text-slate-950 leading-none">
                  PASAJDANAL
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {COMPANY_DISPLAY_NAME} • {localeConfig.currency}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-[#0057FF] font-bold text-xs px-3 py-2 rounded-xl border border-slate-200/80 transition"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{homeButtonLabel[locale]}</span>
            </button>
          </div>

          <div className="relative flex-1 max-w-2xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-slate-100 focus:bg-white border border-transparent focus:border-[#0057FF] rounded-xl pl-10 pr-11 py-2.5 text-sm outline-none transition"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              title={qLabels.photoFind}
              className="p-1.5 rounded-lg text-slate-500 hover:text-[#0057FF] hover:bg-blue-50 absolute right-2 top-1/2 -translate-y-1/2 transition"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSearchChange}
              className="hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center justify-center gap-2 bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{cartButtonLabel[locale]}</span>
            <span className="bg-[#0057FF] text-white text-xs font-black px-2 py-0.5 rounded-full">
              {totalCartCount}
            </span>
          </button>
        </div>

        {/* Kategori Çubuğu */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-3 flex items-center gap-2 overflow-x-auto">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            const label =
              cat === "ALL"
                ? t.allCategories
                : translateCategoryLabel(cat, locale);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? "bg-slate-950 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Ana Sayfa Hero Alanı */}
      <section className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="rounded-3xl bg-gradient-to-br from-[#0057FF] via-[#073B9E] to-slate-950 text-white p-6 sm:p-10 shadow-xl border border-white/10">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-sky-200 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            {t.heroEyebrow}
          </span>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mt-4 max-w-3xl leading-tight">
            {heroTitleByLocale[locale]}
          </h1>

          <p className="text-xs sm:text-sm text-blue-100/90 mt-3 max-w-2xl leading-relaxed">
            {heroSubByLocale[locale]}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                catalogRef.current?.scrollIntoView({ behavior: "smooth" })
              }
              className="inline-flex items-center gap-2 bg-white text-slate-950 hover:bg-blue-50 font-extrabold text-xs sm:text-sm px-5 py-3 rounded-xl transition shadow-sm"
            >
              <span>{qLabels.explore}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsKadirOpen(true)}
              className="inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-3 rounded-xl transition shadow-sm"
            >
              {renderKadirAvatar("w-5 h-5", "text-[10px]")}
              <span>{qLabels.askKadir}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSubscriptionModalOpen(true)}
              className="inline-flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs sm:text-sm px-4 py-3 rounded-xl transition shadow-sm"
            >
              <Repeat className="w-4 h-4" />
              <span>{qLabels.subscriptionBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-xl border border-white/20 transition"
            >
              <Camera className="w-4 h-4" />
              <span>{qLabels.photoFind}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Ürün Katalog Alanı (Yalnızca Stokta Olan Ürünler) */}
      <main
        ref={catalogRef}
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8"
      >
        {loading ? (
          <div className="text-center py-16 text-sm text-slate-500">
            {t.loadingCatalog}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 text-sm text-slate-500">
            {t.noProductsFound}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredProducts.map((prod) => {
              const rStat = reviewStatsBySku[prod.sku];
              const localizedCat = translateCategoryLabel(prod.category, locale);
              const localizedTitle = translateProductTitle(prod.title, locale);
              const isVoiceSelected = activeProductForVoice?.sku === prod.sku;
              return (
                <article
                  key={prod.sku}
                  onClick={() => setActiveProductForVoice(prod)}
                  className={`bg-white border rounded-2xl p-3.5 flex flex-col justify-between transition ${
                    isVoiceSelected
                      ? "border-[#0057FF] ring-2 ring-[#0057FF]/20"
                      : "border-slate-200/80 hover:border-[#0057FF]/50"
                  }`}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenProductModal(prod);
                    }}
                    className="cursor-pointer space-y-2.5"
                  >
                    <div className="aspect-square rounded-xl bg-slate-50 border border-slate-100 p-3 flex items-center justify-center overflow-hidden relative">
                      <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-slate-900/85 text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                        <Box className="w-3 h-3 text-cyan-300" />
                        3D
                      </span>
                      {prod.image_url ? (
                        <img
                          src={prod.image_url}
                          alt={`${localizedTitle} - PASAJDANAL (${
                            prod.barcode || prod.sku
                          })`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <span className="text-xs font-bold text-slate-400">
                          PASAJDANAL
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold bg-blue-50 text-[#0057FF] px-2 py-0.5 rounded-md truncate">
                        {localizedCat}
                      </span>
                      {rStat ? (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-600 shrink-0">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          {rStat.avg} ({rStat.count})
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-emerald-600 shrink-0">
                          {t.inStockLabel}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                      {localizedTitle}
                    </h2>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-sm sm:text-base font-black text-slate-950">
                      {formatLocalizedPrice(prod.price, locale)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveProductForVoice(prod);
                        addToCart(prod, 1);
                      }}
                      className="bg-[#0057FF] hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition"
                    >
                      {t.addToCart}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Alt Kurumsal Bilgi */}
      <footer className="bg-slate-950 text-slate-300 text-xs border-t border-white/10 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{t.footerLegal}</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            pasajdanal.com • {COMPANY_DISPLAY_NAME}
          </span>
        </div>
      </footer>

      {/* Abonelik Sistemi Modalı */}
      {isSubscriptionModalOpen && (
        <div
          onClick={() => setIsSubscriptionModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Repeat className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-950">
                    {qLabels.subscriptionBtn}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Düzenli gönderimde %12 abonelik avantajı
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSubscriptionModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedSubPlan("30")}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  selectedSubPlan === "30"
                    ? "border-[#0057FF] bg-blue-50/70"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-black text-slate-950">
                  Her 30 Günde Bir
                </p>
                <p className="text-[11px] text-emerald-700 font-bold mt-1">
                  %12 Abonelik İndirimi
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSelectedSubPlan("60")}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  selectedSubPlan === "60"
                    ? "border-[#0057FF] bg-blue-50/70"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <p className="text-xs font-black text-slate-950">
                  Her 60 Günde Bir
                </p>
                <p className="text-[11px] text-emerald-700 font-bold mt-1">
                  %12 Abonelik İndirimi
                </p>
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsSubscriptionModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={() => {
                  const target =
                    selectedProduct ||
                    activeProductForVoice ||
                    products[0] ||
                    null;
                  if (target) addToCart(target, 1);
                  setIsSubscriptionModalOpen(false);
                  setIsCartOpen(true);
                }}
                className="bg-[#0057FF] hover:bg-blue-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl"
              >
                Aboneliği Sepete Uygula ({selectedSubPlan} Gün)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sağ Alt: Kadir Yapay Zeka Ajanı */}
      <div className="fixed bottom-5 right-5 z-40">
        {isKadirOpen ? (
          <div
            dir={localeConfig.dir}
            className="w-80 sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="bg-slate-950 text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {renderKadirAvatar("w-9 h-9", "text-xs")}
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">
                    Kadir • {t.liveSupportButton}
                  </p>
                  <p className="text-[10px] text-sky-300 truncate">
                    {qLabels.kadirSub} {isSpeaking ? "• 🔊" : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const nextVoice = !voiceEnabled;
                    setVoiceEnabled(nextVoice);
                    if (!nextVoice && typeof window !== "undefined") {
                      window.speechSynthesis?.cancel();
                      setIsSpeaking(false);
                    } else if (nextVoice) {
                      const lastBot = [...kadirMessages]
                        .reverse()
                        .find((m) => m.role === "assistant");
                      if (lastBot)
                        speakKadirText(lastBot.content, locale, true);
                    }
                  }}
                  title={qLabels.speakNowBtn}
                  className={`p-1.5 rounded-lg transition ${
                    voiceEnabled
                      ? "bg-emerald-500/25 text-emerald-300"
                      : "bg-white/10 text-slate-400"
                  }`}
                >
                  {voiceEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStartVoiceInput}
                  title="Mikrofonla Konuş"
                  className={`p-1.5 rounded-lg transition ${
                    isListening
                      ? "bg-rose-500 text-white animate-pulse"
                      : "bg-white/10 text-sky-200 hover:bg-white/20"
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setVideoPreviewActive((v) => !v)}
                  title="Görüntülü Mod"
                  className={`p-1.5 rounded-lg transition ${
                    videoPreviewActive
                      ? "bg-[#0057FF] text-white"
                      : "bg-white/10 text-sky-200 hover:bg-white/20"
                  }`}
                >
                  <Video className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsKadirOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {videoPreviewActive && (
              <div className="bg-slate-900 text-white px-3.5 py-2.5 flex items-center gap-3 border-b border-white/10">
                {renderKadirAvatar("w-11 h-11", "text-sm")}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-sky-300">
                    Kadir Görüntülü & Sesli Asistan
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    {isSpeaking
                      ? "Kadir sesli yanıt veriyor..."
                      : "Hazır • Sesli veya yazılı sorabilirsin"}
                  </p>
                </div>
              </div>
            )}

            {/* Hızlı Ajan Araç Barı */}
            <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  const lastBot = [...kadirMessages]
                    .reverse()
                    .find((m) => m.role === "assistant");
                  if (lastBot) speakKadirText(lastBot.content, locale, true);
                }}
                className="inline-flex items-center gap-1 font-bold text-slate-700 hover:text-[#0057FF]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{qLabels.speakNowBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsTicketFormOpen((v) => !v);
                  setCreatedTicketCode(null);
                }}
                className="inline-flex items-center gap-1 font-extrabold text-[#0057FF] hover:underline"
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                <span>{qLabels.ticketBtn}</span>
              </button>
            </div>

            {(activeProductForVoice || selectedProduct) && (
              <div className="px-3 py-1.5 bg-blue-50/80 border-b border-blue-100 text-[11px] text-slate-700 flex items-center justify-between gap-2">
                <span className="truncate font-semibold">
                  Seçili Ürün:{" "}
                  <strong className="text-[#0057FF]">
                    {translateProductTitle(
                      (selectedProduct || activeProductForVoice)!.title,
                      locale
                    )}
                  </strong>
                </span>
                <span className="text-[10px] text-slate-500 shrink-0">
                  &quot;2 ekle&quot; / &quot;1 çıkar&quot;
                </span>
              </div>
            )}

            {createdTicketCode && (
              <div className="mx-3 mt-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Talep Kodu: {createdTicketCode}</span>
              </div>
            )}

            {isTicketFormOpen ? (
              <form
                onSubmit={handleCreateSupportTicket}
                className="p-3.5 space-y-2.5 bg-slate-50 text-xs"
              >
                <p className="font-black text-slate-900">{qLabels.ticketBtn}</p>
                <input
                  required
                  value={ticketName}
                  onChange={(e) => setTicketName(e.target.value)}
                  placeholder={t.yourNameLabel}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  value={ticketContact}
                  onChange={(e) => setTicketContact(e.target.value)}
                  placeholder="Telefon veya E-posta"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#0057FF]"
                />
                <select
                  value={ticketTopic}
                  onChange={(e) => setTicketTopic(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#0057FF]"
                >
                  <option value="Genel Destek / Sipariş">
                    Genel Destek / Sipariş
                  </option>
                  <option value="Ürün & Stok Bilgisi">
                    Ürün & Stok Bilgisi
                  </option>
                  <option value="Uluslararası Gönderim / Kurumsal">
                    Uluslararası Gönderim / Kurumsal
                  </option>
                </select>
                <textarea
                  required
                  rows={2}
                  value={ticketNote}
                  onChange={(e) => setTicketNote(e.target.value)}
                  placeholder="Talebinizi veya dönüş için notunuzu yazın..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#0057FF]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsTicketFormOpen(false)}
                    className="px-3 py-1.5 rounded-xl text-slate-600 hover:bg-slate-200 font-bold"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={ticketSubmitting}
                    className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-xl"
                  >
                    {ticketSubmitting ? "..." : "Talebi Kaydet"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="p-3.5 space-y-2.5 max-h-72 overflow-y-auto bg-slate-50">
                  {kadirMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line max-w-[85%] space-y-1.5 ${
                        msg.role === "user"
                          ? "bg-[#0057FF] text-white ml-auto"
                          : "bg-white border border-slate-200 text-slate-800"
                      }`}
                    >
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Eklenen görsel"
                          className="w-full max-h-32 object-contain rounded-lg bg-slate-100 p-1"
                        />
                      )}
                      <p>{msg.content}</p>
                    </div>
                  ))}
                  {kadirThinking && (
                    <div className="text-[11px] text-slate-500 italic px-1">
                      Kadir...
                    </div>
                  )}
                </div>

                {attachedKadirImage && (
                  <div className="px-3 py-1.5 bg-blue-50 border-t border-blue-100 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#0057FF] truncate">
                      Görsel: {attachedKadirImage.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedKadirImage(null)}
                      className="text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <form
                  onSubmit={handleKadirSubmit}
                  className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={() => kadirImageInputRef.current?.click()}
                    title="Görsel Ekle"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-[#0057FF] transition shrink-0"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <input
                    ref={kadirImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleKadirAttachImage}
                    className="hidden"
                  />

                  <input
                    value={kadirInput}
                    onChange={(e) => setKadirInput(e.target.value)}
                    placeholder={t.liveSupportInputPlaceholder}
                    className="flex-1 bg-slate-100 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:ring-1 focus:ring-[#0057FF]"
                  />
                  <button
                    type="submit"
                    disabled={kadirThinking}
                    className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white p-2 rounded-xl transition shrink-0"
                    title={t.liveSupportSend}
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setIsKadirOpen(true);
              const firstMsg = kadirMessages[0]?.content;
              if (firstMsg) speakKadirText(firstMsg, locale);
            }}
            className="bg-slate-950 hover:bg-slate-900 text-white border border-white/15 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 transition"
          >
            {renderKadirAvatar("w-9 h-9", "text-sm")}
            <div className="text-left">
              <p className="text-xs font-black leading-tight">
                {t.liveSupportButton}
              </p>
              <p className="text-[10px] text-sky-300 leading-tight mt-0.5">
                {qLabels.kadirSub}
              </p>
            </div>
          </button>
        )}
      </div>

      {/* Ürün Detay + Hologram 3D Sahnesi + Doğrulanmış Müşteri Yorumları Modalı */}
      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#0057FF]">
                  {translateCategoryLabel(selectedProduct.category, locale)}
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-950 mt-0.5">
                  {translateProductTitle(selectedProduct.title, locale)}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {COMPANY_DISPLAY_NAME} • SKU: {selectedProduct.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Hologram & 3D Görünüm Kontrolleri */}
            <div className="mt-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setView3DEnabled((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      view3DEnabled
                        ? "bg-[#0057FF] text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>{qLabels.view3dLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHologramMode((h) => !h)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      hologramMode
                        ? "bg-cyan-500/15 text-cyan-700 border border-cyan-400/50"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{qLabels.holoLabel}</span>
                  </button>

                  <span className="text-[11px] text-slate-500">
                    {view3DEnabled ? qLabels.drag3dHint : ""}
                  </span>
                </div>

                {view3DEnabled && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom3D((z) =>
                          Math.max(0.7, Number((z - 0.15).toFixed(2)))
                        )
                      }
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                      title="Uzaklaştır"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom3D((z) =>
                          Math.min(1.6, Number((z + 0.15).toFixed(2)))
                        )
                      }
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                      title="Yakınlaştır"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoSpin3D((s) => !s)}
                      className={`p-1.5 rounded-lg text-xs ${
                        autoSpin3D
                          ? "bg-blue-100 text-[#0057FF]"
                          : "bg-slate-100 text-slate-600"
                      }`}
                      title="Otomatik 3D Dönüş"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div
                onMouseDown={(e) => {
                  if (!view3DEnabled) return;
                  setAutoSpin3D(false);
                  drag3DRef.current = {
                    active: true,
                    startX: e.clientX,
                    startY: e.clientY,
                  };
                }}
                onMouseMove={(e) => {
                  if (!drag3DRef.current.active || !view3DEnabled) return;
                  const dx = e.clientX - drag3DRef.current.startX;
                  const dy = e.clientY - drag3DRef.current.startY;
                  drag3DRef.current.startX = e.clientX;
                  drag3DRef.current.startY = e.clientY;
                  setRotate3D((prev) => ({
                    x: Math.max(-35, Math.min(35, prev.x - dy * 0.4)),
                    y: prev.y + dx * 0.6,
                  }));
                }}
                onMouseUp={() => {
                  drag3DRef.current.active = false;
                }}
                onMouseLeave={() => {
                  drag3DRef.current.active = false;
                }}
                className={`relative h-64 rounded-2xl flex items-center justify-center overflow-hidden select-none cursor-grab active:cursor-grabbing border ${
                  hologramMode
                    ? "bg-gradient-to-b from-slate-950 via-[#061A3A] to-cyan-950/90 border-cyan-400/40 shadow-[inset_0_0_45px_rgba(34,211,238,0.22)]"
                    : "bg-gradient-to-b from-slate-100 to-slate-200/70 border-slate-200"
                }`}
                style={{ perspective: "950px" }}
              >
                {hologramMode && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 opacity-30"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(to bottom, rgba(34,211,238,0.22) 0px, rgba(34,211,238,0.22) 1px, transparent 1px, transparent 5px)",
                      }}
                    />
                    <div className="pointer-events-none absolute bottom-3 w-52 h-10 rounded-full border border-cyan-300/60 bg-cyan-400/15 blur-[1px] shadow-[0_0_28px_rgba(34,211,238,0.65)]" />
                  </>
                )}

                <div
                  className={`relative z-10 w-44 h-44 rounded-2xl p-3 flex items-center justify-center transition-transform duration-75 ${
                    hologramMode
                      ? "bg-cyan-400/15 backdrop-blur-xs border border-cyan-300/60 shadow-[0_0_32px_rgba(34,211,238,0.45)]"
                      : "bg-white shadow-xl border border-slate-200/90"
                  }`}
                  style={
                    view3DEnabled
                      ? {
                          transform: `scale(${zoom3D}) rotateX(${rotate3D.x}deg) rotateY(${rotate3D.y}deg)`,
                          transformStyle: "preserve-3d",
                        }
                      : { transform: `scale(${zoom3D})` }
                  }
                >
                  {selectedProduct.image_url ? (
                    <img
                      src={selectedProduct.image_url}
                      alt={translateProductTitle(selectedProduct.title, locale)}
                      className={`w-full h-full object-contain pointer-events-none ${
                        hologramMode
                          ? "drop-shadow-[0_0_14px_rgba(103,232,249,0.85)]"
                          : ""
                      }`}
                    />
                  ) : (
                    <span
                      className={`text-xs font-black ${
                        hologramMode ? "text-cyan-200" : "text-slate-400"
                      }`}
                    >
                      PASAJDANAL 3D HOLO
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-lg font-black text-slate-950">
                {formatLocalizedPrice(selectedProduct.price, locale)}
              </span>
              <button
                type="button"
                onClick={() => {
                  addToCart(selectedProduct, 1);
                  setSelectedProduct(null);
                }}
                className="bg-[#0057FF] hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
              >
                {t.addToCart}
              </button>
            </div>

            <VerifiedProductReviews
              productSku={selectedProduct.sku}
              locale={locale}
              reviews={reviews.filter(
                (r) => r.product_sku === selectedProduct.sku
              )}
              onReviewAdded={(newRev) => setReviews((prev) => [newRev, ...prev])}
            />
          </div>
        </div>
      )}

      {/* Sepet Çekmecesi */}
      {isCartOpen && (
        <div
          onClick={() => setIsCartOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md h-full p-5 flex flex-col justify-between shadow-2xl"
          >
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-black text-slate-950">
                  {t.cartTitle} ({totalCartCount})
                </h3>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  {t.cartEmpty}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {cart.map((item) => (
                    <div
                      key={item.product.sku}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {translateProductTitle(item.product.title, locale)}
                        </p>
                        <p className="text-[11px] font-semibold text-[#0057FF]">
                          {formatLocalizedPrice(
                            item.product.price * item.qty,
                            locale
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.sku, -1)}
                          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold w-5 text-center">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product.sku, 1)}
                          className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-2">
              <div className="flex items-center justify-between text-sm font-black">
                <span>{t.subtotalLabel}</span>
                <span>{formatLocalizedPrice(totalCartTry, locale)}</span>
              </div>
              <p className="text-[11px] text-slate-500">{t.companyBadge}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
