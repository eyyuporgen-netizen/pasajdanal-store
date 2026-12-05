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
  Bot,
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
  const [cart, setCart] = useState<
    Array<{ product: StoreProductItem; qty: number }>
  >([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Kadir Yapay Zeka Canlı Destek Durumu
  const [isKadirOpen, setIsKadirOpen] = useState(false);
  const [kadirInput, setKadirInput] = useState("");
  const [kadirThinking, setKadirThinking] = useState(false);
  const [kadirMessages, setKadirMessages] = useState<KadirMessage[]>([]);

  const catalogRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const localeConfig = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.tr;
  const t = UI_TRANSLATIONS[locale] || UI_TRANSLATIONS.tr;

  const getKadirGreeting = (loc: SupportedLocale) => {
    switch (loc) {
      case "en":
        return "Hi, I'm Kadir — PASAJDANAL's AI shopping & support agent (PASAJDANAL LLC USA). Ask me about products, currencies, or your order.";
      case "de":
        return "Hallo, ich bin Kadir — der KI-Assistent von PASAJDANAL (PASAJDANAL LLC USA). Fragen Sie mich nach Produkten, Währungen oder Ihrer Bestellung.";
      case "ar":
        return "مرحباً، أنا قادر — مساعد الذكاء الاصطناعي لمتجر PASAJDANAL (PASAJDANAL LLC USA). اسألني عن المنتجات أو العملات أو طلبك.";
      default:
        return "Merhaba, ben Kadir — PASAJDANAL yapay zeka alışveriş ve destek asistanıyım (PASAJDANAL LLC USA). Ürünler, kampanyalar veya siparişin hakkında bana sorabilirsin.";
    }
  };

  useEffect(() => {
    const saved = window.localStorage.getItem(
      "pasajdanal_locale"
    ) as SupportedLocale | null;
    const initial = saved && LOCALE_CONFIGS[saved] ? saved : "tr";
    setLocale(initial);
    setKadirMessages([{ id: "kadir-init", role: "assistant", content: getKadirGreeting(initial) }]);
    loadCatalogAndReviews();
  }, []);

  const handleLocaleChange = (next: SupportedLocale) => {
    setLocale(next);
    window.localStorage.setItem("pasajdanal_locale", next);
    setKadirMessages((prev) =>
      prev.length <= 1
        ? [{ id: "kadir-init", role: "assistant", content: getKadirGreeting(next) }]
        : prev
    );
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
        const mapped: StoreProductItem[] = prodRows.map((row: any, idx: number) => {
          const sku = String(row.master_sku || row.barcode || `ITEM-${idx}`).trim();
          const rawPrice = Number(row.sale_price ?? row.price ?? 0);
          const rawStock = Number(row.stock_quantity ?? row.stock ?? row.quantity ?? 0);
          const rawCat = String(row.category || "Genel").trim();

          return {
            id: sku || String(idx),
            sku,
            title: String(row.product_name || row.title || "PASAJDANAL Ürün").trim(),
            barcode: String(row.barcode || "").trim(),
            category: rawCat && rawCat.toUpperCase() !== "NULL" ? rawCat : "Genel",
            price: isNaN(rawPrice) ? 0 : rawPrice,
            stock: isNaN(rawStock) ? 0 : rawStock,
            image_url: String(row.image_url || "").trim(),
          };
        });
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
      const catOk = selectedCategory === "ALL" || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        translateCategoryLabel(p.category, locale).toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, selectedCategory, searchQuery, locale]);

  const jsonLdPayload = useMemo(() => {
    const seoList: SeoCatalogProduct[] = filteredProducts.map((p) => ({
      title: p.title,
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

  const addToCart = (product: StoreProductItem) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const found = prev.find((item) => item.product.sku === product.sku);
      if (found) {
        return prev.map((item) =>
          item.product.sku === product.sku ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateCartQty = (sku: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.sku === sku ? { ...item, qty: Math.max(0, item.qty + delta) } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const handlePhotoSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const baseName = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
    setSearchQuery(baseName);
    setIsKadirOpen(true);
    setKadirMessages((prev) => [
      ...prev,
      {
        id: `photo-${Date.now()}`,
        role: "assistant",
        content:
          locale === "tr"
            ? `"${file.name}" görseline göre katalogda "${baseName}" araması yaptım. İstersen aradığın ürünün özelliklerini yazabilirsin.`
            : `Searched the catalog for "${baseName}" based on "${file.name}". Feel free to share more details.`,
      },
    ]);
    e.target.value = "";
  };

  const handleKadirSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = kadirInput.trim();
    if (!text || kadirThinking) return;

    const userMsg: KadirMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextHistory = [...kadirMessages, userMsg];
    setKadirMessages(nextHistory);
    setKadirInput("");
    setKadirThinking(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          locale,
          currency: localeConfig.currency,
          messages: nextHistory.slice(-8),
          catalogSample: products.slice(0, 15).map((p) => ({
            title: p.title,
            price: formatLocalizedPrice(p.price, locale),
            category: translateCategoryLabel(p.category, locale),
            stock: p.stock,
          })),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const replyText =
          data?.reply || data?.message || data?.answer || t.liveSupportReply;
        setKadirMessages((prev) => [
          ...prev,
          { id: `a-${Date.now() + 1}`, role: "assistant", content: String(replyText) },
        ]);
        return;
      }
    } catch {
      // /api/assistant yanıt vermezse katalog odaklı akıllı yanıt üret
    }

    const matched = products.filter((p) =>
      p.title.toLowerCase().includes(text.toLowerCase())
    );
    const fallbackReply =
      matched.length > 0
        ? matched
            .slice(0, 3)
            .map(
              (m) =>
                `• ${m.title} — ${formatLocalizedPrice(m.price, locale)} (${
                  m.stock > 0 ? t.inStockLabel : t.outOfStock
                })`
            )
            .join("\n")
        : t.liveSupportReply;

    setKadirMessages((prev) => [
      ...prev,
      { id: `a-${Date.now() + 1}`, role: "assistant", content: fallbackReply },
    ]);
    setKadirThinking(false);
  };

  useEffect(() => {
    if (!kadirThinking) return;
    const timer = setTimeout(() => setKadirThinking(false), 12000);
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

  const heroTitleByLocale: Record<SupportedLocale, string> = {
    tr: "Seçkin Ürünler, Aracısız Doğrudan PASAJDANAL Güvencesiyle.",
    en: "Curated Products, Directly by PASAJDANAL.",
    de: "Ausgewählte Produkte direkt von PASAJDANAL.",
    ar: "منتجات مختارة مباشرة من PASAJDANAL.",
  };

  const heroSubByLocale: Record<SupportedLocale, string> = {
    tr: "Ürünleri yapay zeka destekli vitrinimizde inceleyin, ihtiyacınıza en uygun ürünü kolayca bulun veya düzenli gönderim avantajlarından yararlanın (PASAJDANAL LLC USA).",
    en: "Explore products in our AI-powered global storefront, find what fits best, and shop with PASAJDANAL LLC (USA) assurance.",
    de: "Entdecken Sie Produkte in unserem KI-gestützten Global-Shop mit der Sicherheit von PASAJDANAL LLC (USA).",
    ar: "استكشف المنتجات في متجرنا العالمي المدعوم بالذكاء الاصطناعي بإدارة PASAJDANAL LLC (USA).",
  };

  const cartButtonLabel: Record<SupportedLocale, string> = {
    tr: "Sepetim",
    en: "Cart",
    de: "Warenkorb",
    ar: "السلة",
  };

  const quickActionLabels: Record<
    SupportedLocale,
    { explore: string; askKadir: string; photoFind: string; kadirSub: string }
  > = {
    tr: {
      explore: "Koleksiyonu Keşfet",
      askKadir: "Kadir'e Danış",
      photoFind: "Fotoğrafla Bul",
      kadirSub: "Yapay Zeka • Sesli & Görüntülü",
    },
    en: {
      explore: "Explore Collection",
      askKadir: "Ask Kadir AI",
      photoFind: "Find by Photo",
      kadirSub: "AI Agent • Voice & Video",
    },
    de: {
      explore: "Kollektion entdecken",
      askKadir: "Kadir KI fragen",
      photoFind: "Per Foto finden",
      kadirSub: "KI-Agent • Sprache & Video",
    },
    ar: {
      explore: "استكشف المجموعة",
      askKadir: "اسأل قادر بالذكاء الاصطناعي",
      photoFind: "ابحث بالصورة",
      kadirSub: "مساعد ذكي • صوت وفيديو",
    },
  };

  const qLabels = quickActionLabels[locale] || quickActionLabels.tr;

  return (
    <div dir={localeConfig.dir} className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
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
            <span className="hidden lg:inline text-slate-300">{t.brandTagline}</span>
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

      {/* Marka Başlığı, Arama & Sepetim */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center justify-between">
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
              cat === "ALL" ? t.allCategories : translateCategoryLabel(cat, locale);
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
              <Bot className="w-4 h-4" />
              <span>{qLabels.askKadir}</span>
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

      {/* Ürün Katalog Alanı */}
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
              return (
                <article
                  key={prod.sku}
                  className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex flex-col justify-between hover:border-[#0057FF]/50 transition"
                >
                  <div
                    onClick={() => setSelectedProduct(prod)}
                    className="cursor-pointer space-y-2.5"
                  >
                    <div className="aspect-square rounded-xl bg-slate-50 border border-slate-100 p-3 flex items-center justify-center overflow-hidden">
                      {prod.image_url ? (
                        <img
                          src={prod.image_url}
                          alt={`${prod.title} - PASAJDANAL (${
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
                          {prod.stock > 0 ? t.inStockLabel : t.outOfStock}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2">
                      {prod.title}
                    </h2>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-sm sm:text-base font-black text-slate-950">
                      {formatLocalizedPrice(prod.price, locale)}
                    </span>

                    <button
                      type="button"
                      disabled={prod.stock <= 0}
                      onClick={() => addToCart(prod)}
                      className="bg-[#0057FF] hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-bold px-3 py-2 rounded-xl transition"
                    >
                      {prod.stock > 0 ? t.addToCart : t.outOfStock}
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

      {/* Sağ Alt: Kadir Yapay Zeka Canlı Destek Widget'ı */}
      <div className="fixed bottom-5 right-5 z-40">
        {isKadirOpen ? (
          <div
            dir={localeConfig.dir}
            className="w-80 sm:w-96 bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="bg-slate-950 text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#0057FF] flex items-center justify-center font-black text-xs shrink-0">
                  K
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">
                    Kadir • {t.liveSupportButton}
                  </p>
                  <p className="text-[10px] text-sky-300 truncate">
                    {qLabels.kadirSub}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span
                  title="Voice"
                  className="p-1.5 rounded-lg bg-white/10 text-sky-200"
                >
                  <Mic className="w-3.5 h-3.5" />
                </span>
                <span
                  title="Video"
                  className="p-1.5 rounded-lg bg-white/10 text-sky-200"
                >
                  <Video className="w-3.5 h-3.5" />
                </span>
                <button
                  type="button"
                  onClick={() => setIsKadirOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3.5 space-y-2.5 max-h-72 overflow-y-auto bg-slate-50">
              {kadirMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line max-w-[85%] ${
                    msg.role === "user"
                      ? "bg-[#0057FF] text-white ml-auto"
                      : "bg-white border border-slate-200 text-slate-800"
                  }`}
                >
                  {msg.content}
                </div>
              ))}
              {kadirThinking && (
                <div className="text-[11px] text-slate-500 italic px-1">
                  Kadir...
                </div>
              )}
            </div>

            <form
              onSubmit={handleKadirSubmit}
              className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <input
                value={kadirInput}
                onChange={(e) => setKadirInput(e.target.value)}
                placeholder={t.liveSupportInputPlaceholder}
                className="flex-1 bg-slate-100 rounded-xl px-3 py-2 text-xs outline-none focus:bg-white focus:ring-1 focus:ring-[#0057FF]"
              />
              <button
                type="submit"
                disabled={kadirThinking}
                className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white p-2 rounded-xl transition"
                title={t.liveSupportSend}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsKadirOpen(true)}
            className="bg-slate-950 hover:bg-slate-900 text-white border border-white/15 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 transition"
          >
            <div className="w-9 h-9 rounded-full bg-[#0057FF] flex items-center justify-center font-black text-sm shrink-0">
              K
            </div>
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

      {/* Ürün Detay & Doğrulanmış Müşteri Yorumları Modalı */}
      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#0057FF]">
                  {translateCategoryLabel(selectedProduct.category, locale)}
                </span>
                <h3 className="text-base font-black text-slate-950 mt-0.5">
                  {selectedProduct.title}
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

            <div className="mt-4 flex items-center justify-between">
              <span className="text-lg font-black text-slate-950">
                {formatLocalizedPrice(selectedProduct.price, locale)}
              </span>
              <button
                type="button"
                disabled={selectedProduct.stock <= 0}
                onClick={() => {
                  addToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
                className="bg-[#0057FF] hover:bg-blue-700 disabled:bg-slate-200 text-white text-xs font-bold px-4 py-2 rounded-xl"
              >
                {selectedProduct.stock > 0 ? t.addToCart : t.outOfStock}
              </button>
            </div>

            <VerifiedProductReviews
              productSku={selectedProduct.sku}
              locale={locale}
              reviews={reviews.filter((r) => r.product_sku === selectedProduct.sku)}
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
                          {item.product.title}
                        </p>
                        <p className="text-[11px] font-semibold text-[#0057FF]">
                          {formatLocalizedPrice(item.product.price * item.qty, locale)}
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
