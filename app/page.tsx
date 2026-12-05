"use client";

import React, { useEffect, useState, useMemo } from "react";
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
} from "lucide-react";
import {
  SupportedLocale,
  LOCALE_CONFIGS,
  UI_TRANSLATIONS,
  COMPANY_DISPLAY_NAME,
  formatLocalizedPrice,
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

  const localeConfig = LOCALE_CONFIGS[locale] || LOCALE_CONFIGS.tr;
  const t = UI_TRANSLATIONS[locale] || UI_TRANSLATIONS.tr;

  useEffect(() => {
    const savedLocale = window.localStorage.getItem(
      "pasajdanal_locale"
    ) as SupportedLocale | null;
    if (savedLocale && LOCALE_CONFIGS[savedLocale]) {
      setLocale(savedLocale);
    }
    loadCatalogAndReviews();
  }, []);

  const handleLocaleChange = (nextLocale: SupportedLocale) => {
    setLocale(nextLocale);
    window.localStorage.setItem("pasajdanal_locale", nextLocale);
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
        const mapped: StoreProductItem[] = prodRows.map(
          (row: any, idx: number) => {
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
          }
        );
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

    Object.entries(grouped).forEach(([sku, ratings]) => {
      const sum = ratings.reduce((a, b) => a + b, 0);
      map[sku] = {
        avg: Number((sum / ratings.length).toFixed(1)),
        count: ratings.length,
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
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, selectedCategory, searchQuery]);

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
          item.product.sku === product.sku
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }
      return [...prev, { product, qty: 1 }];
    });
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

  const totalCartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.qty, 0),
    [cart]
  );

  const totalCartTry = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.price * item.qty, 0),
    [cart]
  );

  return (
    <div dir={localeConfig.dir} className="min-h-screen flex flex-col">
      {/* Arama Motorları İçin Otomatik JSON-LD Şeması */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdPayload) }}
      />

      {/* Üst Kurumsal & Çok Dilli Bar (Yönetim linki tamamen kaldırıldı) */}
      <div className="bg-slate-950 text-white text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="font-semibold">{t.companyBadge}</span>
            <span className="hidden md:inline text-slate-400">•</span>
            <span className="hidden md:inline text-slate-300">
              {t.brandTagline}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-white/10 rounded-lg px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-sky-300" />
              {(Object.keys(LOCALE_CONFIGS) as SupportedLocale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleLocaleChange(loc)}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase transition ${
                    locale === loc
                      ? "bg-[#0057FF] text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {LOCALE_CONFIGS[loc].flag}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#0057FF] hover:bg-blue-600 text-white font-bold px-3 py-1 rounded-lg transition"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{totalCartCount}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Marka Başlığı & Arama */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0057FF] text-white flex items-center justify-center font-black text-lg shadow-xs">
              P
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-950">
                PASAJDANAL
              </h1>
              <p className="text-[11px] font-semibold text-slate-500">
                {COMPANY_DISPLAY_NAME}
              </p>
            </div>
          </div>

          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-slate-100 focus:bg-white border border-transparent focus:border-[#0057FF] rounded-xl pl-10 pr-4 py-2.5 text-sm outline-none transition"
            />
          </div>
        </div>

        {/* Kategori Filtreleri */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-3 flex items-center gap-2 overflow-x-auto">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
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
                {cat === "ALL" ? t.allCategories : cat}
              </button>
            );
          })}
        </div>
      </header>

      {/* Ürün Vitrini */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7">
        {loading ? (
          <div className="text-center py-16 text-sm text-slate-500">
            {locale === "tr" ? "Katalog yükleniyor..." : "Loading catalog..."}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {filteredProducts.map((prod) => {
              const rStat = reviewStatsBySku[prod.sku];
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
                        {prod.category}
                      </span>
                      {rStat && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-amber-600 shrink-0">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          {rStat.avg} ({rStat.count})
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

      {/* Alt Kurumsal Bilgi (Yönetim linki yok — sadece PASAJDANAL LLC USA) */}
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
                  {selectedProduct.category}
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
                  {locale === "tr" ? "Sepetiniz" : "Shopping Cart"} (
                  {totalCartCount})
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
                  {locale === "tr" ? "Sepetiniz boş." : "Your cart is empty."}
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
                <span>{locale === "tr" ? "Ara Toplam" : "Subtotal"}</span>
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
