"use client";

import React, { useEffect, useState, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ShoppingBag,
  Search,
  Sparkles,
  CheckCircle2,
  Truck,
  ShieldCheck,
  X,
  Plus,
  Minus,
  MessageCircle,
  Send,
  Package,
  ArrowRight,
  SlidersHorizontal,
  Eye,
  RotateCcw,
  CreditCard,
  Layers,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Product {
  id: string | number;
  title: string;
  barcode: string;
  price: number;
  image_url: string;
  category: string;
  description: string;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export default function PasajdanalStore() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tümü");
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">(
    "newest"
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Sipariş Formu State
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("kapida_odeme");
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Akıllı Müşteri Asistanı State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<
    { role: "bot" | "user"; text: string }[]
  >([
    {
      role: "bot",
      text: "Hoş geldiniz! Ben PASAJDANAL Dijital Alışveriş Danışmanı. Ürün özellikleri, stok durumu veya teslimat süreci hakkında size nasıl yardımcı olabilirim?",
    },
  ]);

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    const { data, error } = await supabase
      .from("master_products")
      .select("*")
      .not("image_url", "is", null)
      .neq("image_url", "")
      .limit(1000);

    if (!error && data) {
      const normalized: Product[] = data
        .map((row: any, idx: number) => {
          const cleanImage = (
            row.image_url ||
            row.main_image ||
            row.image ||
            ""
          ).trim();
          const cleanPrice = Number(
            row.sale_price ?? row.price ?? row.cost_price ?? 0
          );
          const cleanCat = (row.category || row.category_name || "").trim();

          return {
            id: row.id ?? row.master_sku ?? idx,
            title: (
              row.product_name ||
              row.new_title ||
              "PASAJDANAL Özel Ürün"
            ).trim(),
            barcode: (
              row.barcode ||
              row.generated_barcode ||
              row.master_sku ||
              ""
            ).trim(),
            price: cleanPrice,
            image_url: cleanImage,
            category:
              cleanCat && cleanCat.toUpperCase() !== "NULL"
                ? cleanCat
                : "Öne Çıkanlar",
            description: (row.description || "").trim(),
          };
        })
        // Sadece geçerli görseli (http/https) ve 0'dan büyük fiyatı olan ürünleri göster
        .filter(
          (item) =>
            item.image_url.startsWith("http") &&
            item.price > 0 &&
            item.title.length > 1
        );

      setProducts(normalized);
    } else if (error) {
      console.error("Supabase veri hatası:", error.message);
    }
    setLoading(false);
  }

  // Kategorileri ve her kategorideki ürün sayısını otomatik hesapla
  const categoryStats = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    const list = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    return [{ name: "Tümü", count: products.length }, ...list];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((p) => {
      const matchesCat =
        selectedCategory === "Tümü" || p.category === selectedCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return filtered;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateQty = (productId: string | number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const cartTotal = useMemo(() => {
    return cart.reduce(
      (sum, item) => sum + Number(item.product.price || 0) * item.quantity,
      0
    );
  }, [cart]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const freeShippingThreshold = 500;
  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - cartTotal
  );

  async function handleOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName || !customerPhone || !city || !address || cart.length === 0)
      return;

    setSubmittingOrder(true);
    const orderNumber = `PSJ-${Date.now().toString().slice(-6)}`;

    const { error } = await supabase.from("store_orders").insert([
      {
        order_number: orderNumber,
        customer_name: customerName,
        customer_phone: customerPhone,
        city,
        shipping_address: address,
        payment_method: paymentMethod,
        total_amount: cartTotal,
        items: cart.map((c) => ({
          id: c.product.id,
          title: c.product.title,
          barcode: c.product.barcode,
          price: c.product.price,
          quantity: c.quantity,
        })),
      },
    ]);

    setSubmittingOrder(false);
    if (!error) {
      setOrderSuccess(orderNumber);
      setCart([]);
      setIsCheckoutOpen(false);
    } else {
      alert("Sipariş oluşturulurken bir hata oluştu: " + error.message);
    }
  }

  function handleChatSend(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const question = chatInput.trim();
    setChatMessages((prev) => [...prev, { role: "user", text: question }]);
    setChatInput("");

    const qLower = question.toLowerCase();
    const matched = products.find((p) =>
      p.title
        .toLowerCase()
        .split(" ")
        .some((word) => word.length > 3 && qLower.includes(word))
    );

    let reply = "";
    if (matched) {
      reply = `${matched.title} ürünümüz şu an stoklarımızda mevcuttur. Güncel satış fiyatı ${matched.price.toFixed(
        2
      )} TL'dir ve aynı gün özenle paketlenerek kargoya teslim edilmektedir.`;
    } else if (qLower.includes("kargo")) {
      reply =
        "500 TL ve üzeri tüm alışverişlerinizde kargo tamamen ücretsizdir. Siparişleriniz 24 saat içinde kargoya teslim edilir.";
    } else if (qLower.includes("garanti") || qLower.includes("iade")) {
      reply =
        "Tüm ürünlerimiz %100 orijinal olup PASAJDANAL güvencesi altındadır. 14 gün içinde koşulsuz iade ve değişim hakkınız vardır.";
    } else {
      reply =
        products.length > 0
          ? `Mağazamızda şu an ${products.length} adet seçkin ürün yer alıyor. Aradığınız ürünün adını yazarsanız fiyat ve stok bilgisini hemen paylaşabilirim.`
          : "Yeni sezon ürünlerimiz vitrinimize yükleniyor. Kısa süre içinde tüm koleksiyonumuzu inceleyebilirsiniz.";
    }

    setTimeout(() => {
      setChatMessages((prev) => [...prev, { role: "bot", text: reply }]);
    }, 350);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased selection:bg-[#0057FF] selection:text-white">
      {/* Üst Bilgilendirme Şeridi */}
      <div className="bg-slate-950 text-slate-200 text-[11px] sm:text-xs py-2.5 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium tracking-wide">
            PASAJDANAL RESMİ ONLINE MAĞAZASI • DOĞRUDAN MARKADAN GÜVENLİ ALIŞVERİŞ
          </span>
          <div className="hidden md:flex items-center gap-6 text-slate-400">
            <span>500 ₺ Üzeri Ücretsiz Kargo</span>
            <span>•</span>
            <span>Aynı Gün Hızlı Gönderim</span>
            <span>•</span>
            <span>14 Gün Koşulsuz İade</span>
          </div>
        </div>
      </div>

      {/* Global Marka Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4 sm:gap-8">
          {/* Bitişik Büyük Harfli Kurumsal Logo */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setSelectedCategory("Tümü");
              setSearchQuery("");
            }}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <div className="w-9 h-9 rounded-xl bg-[#0057FF] flex items-center justify-center text-white font-black text-lg shadow-sm group-hover:scale-105 transition">
              P
            </div>
            <span className="text-xl sm:text-2xl font-black tracking-tight uppercase text-slate-950">
              PASAJDANAL
            </span>
          </a>

          {/* Modern Arama Çubuğu */}
          <div className="flex-1 max-w-2xl relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ürün, kategori veya barkod ara..."
              className="w-full bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-slate-900 placeholder-slate-400 rounded-full py-2.5 pl-11 pr-10 text-sm border border-transparent focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sepet Butonu */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2.5 bg-slate-950 hover:bg-[#0057FF] text-white transition-colors px-4 sm:px-5 py-2.5 rounded-full font-semibold text-sm shadow-xs shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Sepetim</span>
            <span className="bg-white text-slate-950 text-xs font-extrabold min-w-[20px] h-5 px-1.5 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          </button>
        </div>

        {/* Dinamik Kategori Navigasyonu */}
        {categoryStats.length > 1 && (
          <nav className="border-t border-slate-100 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 overflow-x-auto py-2.5 no-scrollbar">
              {categoryStats.map((cat) => {
                const active = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                      active
                        ? "bg-[#0057FF] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-950 hover:bg-slate-100"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-200/70 text-slate-600"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Sipariş Başarı Bildirimi */}
      {orderSuccess && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-emerald-950 text-white rounded-2xl p-5 flex items-center justify-between shadow-lg">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <p className="font-bold text-base">
                  Siparişiniz Onaylandı • Takip No: {orderSuccess}
                </p>
                <p className="text-xs sm:text-sm text-emerald-200 mt-0.5">
                  Siparişiniz hazırlık aşamasına alındı. Kargo çıkışı yapıldığında SMS ile bilgilendirileceksiniz.
                </p>
              </div>
            </div>
            <button
              onClick={() => setOrderSuccess(null)}
              className="p-1.5 hover:bg-white/10 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Dünya Markası Hero Banner */}
      {selectedCategory === "Tümü" && !searchQuery && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#051937] to-[#0057FF] text-white p-8 sm:p-12 lg:p-16 shadow-xl">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase mb-5">
                <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                <span>Yeni Sezon Koleksiyonu Yayında</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.1]">
                Seçkin Ürünler, Aracısız Doğrudan{" "}
                <span className="text-blue-300">PASAJDANAL</span> Güvencesiyle.
              </h1>
              <p className="text-slate-300 text-sm sm:text-base mt-4 leading-relaxed max-w-xl">
                Yüksek kalite standartlarında seçilmiş ürünleri üretici ve ana dağıtıcı avantajıyla keşfedin. Aynı gün hızlı kargo ve güvenli ödeme deneyimi.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#vitrin"
                  className="bg-white text-slate-950 hover:bg-blue-50 font-bold px-6 py-3.5 rounded-full text-sm transition inline-flex items-center gap-2 shadow-md"
                >
                  <span>Koleksiyonu Keşfet</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setIsChatOpen(true)}
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-3.5 rounded-full text-sm transition"
                >
                  Ürün Danışmanına Sor
                </button>
              </div>
            </div>

            {/* Dekoratif Arka Plan Işığı */}
            <div className="absolute -right-24 -bottom-24 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute right-16 top-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>
        </section>
      )}

      {/* Hizmet & Marka Standartları */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                Aynı Gün Kargo
              </p>
              <p className="text-[11px] text-slate-500">
                16:00&apos;a kadar siparişlerde
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                %100 Orijinal Ürün
              </p>
              <p className="text-[11px] text-slate-500">
                Resmi faturalı & garantili
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                Kolay İade Hakkı
              </p>
              <p className="text-[11px] text-slate-500">
                14 gün koşulsuz değişim
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                Esnek Ödeme
              </p>
              <p className="text-[11px] text-slate-500">
                Kapıda ödeme veya Havale
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Vitrin Başlığı ve Sıralama Çubuğu */}
      <section
        id="vitrin"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0057FF]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#0057FF]">
                PASAJDANAL KATALOG
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-950 mt-0.5">
              {selectedCategory === "Tümü" ? "Tüm Ürünler" : selectedCategory}{" "}
              <span className="text-sm font-medium text-slate-400">
                ({filteredProducts.length} ürün)
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:border-[#0057FF]"
            >
              <option value="newest">Önerilen Sıralama</option>
              <option value="price-asc">Fiyat: Düşükten Yükseğe</option>
              <option value="price-desc">Fiyat: Yüksekten Düşüğe</option>
            </select>
          </div>
        </div>
      </section>

      {/* Ürün Vitrini */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white rounded-2xl border border-slate-200/70 p-4 animate-pulse"
              >
                <div className="aspect-square bg-slate-100 rounded-xl mb-4" />
                <div className="h-3 bg-slate-100 rounded w-1/3 mb-2" />
                <div className="h-4 bg-slate-100 rounded w-4/5 mb-4" />
                <div className="h-9 bg-slate-100 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 sm:p-16 text-center max-w-xl mx-auto my-6 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#0057FF] flex items-center justify-center mx-auto mb-4">
              <Package className="w-7 h-7" />
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900">
              {products.length === 0
                ? "Yeni Koleksiyon Hazırlanıyor"
                : "Aramanıza Uygun Ürün Bulunamadı"}
            </h3>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              {products.length === 0
                ? "Görselleri tamamlanan ürünler otomatik olarak burada listelenecektir."
                : "Farklı bir anahtar kelime deneyebilir veya tüm kategorilere geri dönebilirsiniz."}
            </p>
            {(searchQuery || selectedCategory !== "Tümü") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("Tümü");
                }}
                className="mt-5 bg-[#0057FF] text-white font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm"
              >
                Tüm Ürünleri Göster
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-blue-200 transition-all duration-300 group"
              >
                <div>
                  {/* Stüdyo Beyaz Arka Planlı Ürün Görseli */}
                  <div className="relative aspect-square bg-white p-4 sm:p-6 flex items-center justify-center overflow-hidden border-b border-slate-100">
                    <img
                      src={product.image_url}
                      alt={product.title}
                      onClick={() => setSelectedProduct(product)}
                      className="w-full h-full object-contain cursor-pointer group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Hızlı İncele Butonu */}
                    <button
                      onClick={() => setSelectedProduct(product)}
                      title="Hızlı İncele"
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-xs border border-slate-200 text-slate-700 hover:bg-[#0057FF] hover:text-white hover:border-[#0057FF] flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-xs"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    {product.price >= freeShippingThreshold && (
                      <span className="absolute bottom-3 left-3 bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        Ücretsiz Kargo
                      </span>
                    )}
                  </div>

                  {/* Ürün Bilgisi */}
                  <div className="p-4 pb-2">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#0057FF] bg-blue-50/80 px-2.5 py-0.5 rounded-md mb-2">
                      {product.category}
                    </span>
                    <h3
                      onClick={() => setSelectedProduct(product)}
                      className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 min-h-[2.5rem] cursor-pointer hover:text-[#0057FF] transition-colors leading-snug"
                    >
                      {product.title}
                    </h3>
                  </div>
                </div>

                {/* Fiyat ve Sepet Aksiyonu */}
                <div className="p-4 pt-2">
                  <div className="flex items-baseline justify-between mb-3">
                    <div>
                      <span className="text-lg sm:text-xl font-black text-slate-950 tracking-tight">
                        {product.price.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{" "}
                        ₺
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Stokta
                    </span>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="w-full bg-slate-950 hover:bg-[#0057FF] text-white font-bold py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Sepete Ekle</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Ürün Detay Penceresi */}
      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0057FF] bg-blue-50 px-3 py-1 rounded-full">
                {selectedProduct.category}
              </span>
              <button
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8">
              <div className="bg-white border border-slate-100 rounded-2xl p-6 flex items-center justify-center aspect-square">
                <img
                  src={selectedProduct.image_url}
                  alt={selectedProduct.title}
                  className="max-h-80 w-full object-contain"
                />
              </div>
              <div className="flex flex-col justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-950 leading-snug">
                    {selectedProduct.title}
                  </h2>
                  {selectedProduct.barcode && (
                    <p className="text-xs text-slate-400 mt-1.5 font-mono">
                      Ürün Kodu: {selectedProduct.barcode}
                    </p>
                  )}
                  <p className="text-sm text-slate-600 mt-4 leading-relaxed">
                    {selectedProduct.description ||
                      `${selectedProduct.title} — PASAJDANAL kalite kontrol standartlarından geçirilmiş olup orijinal ambalajında, adınıza faturalı olarak aynı gün kargoya teslim edilir.`}
                  </p>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#0057FF]" />
                      <span>24 saat içinde hızlı kargo teslimatı</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#0057FF]" />
                      <span>PASAJDANAL Resmi Satıcı Garantisi</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <p className="text-3xl font-black text-slate-950 mb-4">
                    {selectedProduct.price.toLocaleString("tr-TR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ₺
                  </p>
                  <button
                    onClick={() => {
                      addToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                    className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-md"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Sepete Ekle</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Akıllı Sepet Çekmecesi */}
      {isCartOpen && (
        <div
          onClick={() => setIsCartOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#0057FF]" />
                  <h2 className="text-lg font-black">Sepetim ({cartCount})</h2>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Ücretsiz Kargo İlerleme Çubuğu */}
              {cart.length > 0 && (
                <div className="mt-4 bg-blue-50/80 border border-blue-100 rounded-xl p-3">
                  <p className="text-xs font-semibold text-slate-800">
                    {remainingForFreeShipping === 0 ? (
                      <span className="text-emerald-700 font-bold">
                        Tebrikler! Siparişiniz Ücretsiz Kargo kazandınız.
                      </span>
                    ) : (
                      <>
                        Ücretsiz kargo için sepetinize{" "}
                        <span className="text-[#0057FF] font-black">
                          {remainingForFreeShipping.toFixed(2)} ₺
                        </span>{" "}
                        daha ürün ekleyin.
                      </>
                    )}
                  </p>
                  <div className="w-full h-1.5 bg-blue-200/70 rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#0057FF] transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          (cartTotal / freeShippingThreshold) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {cart.length === 0 ? (
                <div className="text-center py-16">
                  <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-600 font-semibold text-sm">
                    Sepetinizde henüz ürün bulunmuyor.
                  </p>
                </div>
              ) : (
                <div className="space-y-3 mt-4 max-h-[55vh] overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-3 border border-slate-200/80 rounded-2xl p-3"
                    >
                      <img
                        src={item.product.image_url}
                        alt={item.product.title}
                        className="w-16 h-16 object-contain bg-white rounded-xl border border-slate-100 p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 line-clamp-2">
                          {item.product.title}
                        </p>
                        <p className="text-sm font-black text-[#0057FF] mt-1">
                          {(item.product.price * item.quantity).toLocaleString(
                            "tr-TR",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }
                          )}{" "}
                          ₺
                        </p>
                      </div>
                      <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                        <button
                          onClick={() => updateQty(item.product.id, -1)}
                          className="p-1 hover:bg-white rounded-lg transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.product.id, 1)}
                          className="p-1 hover:bg-white rounded-lg transition"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-semibold text-slate-600 text-sm">
                    Sipariş Toplamı
                  </span>
                  <span className="text-2xl font-black text-slate-950">
                    {cartTotal.toLocaleString("tr-TR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ₺
                  </span>
                </div>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                  className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-md"
                >
                  Güvenli Siparişi Tamamla
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sipariş Tamamlama Modalı */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-5">
              <h2 className="text-lg font-black text-slate-950">
                Teslimat & Ödeme Bilgileri
              </h2>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleOrderSubmit} className="space-y-3.5">
              <input
                required
                placeholder="Adınız Soyadınız"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#0057FF] outline-none"
              />
              <input
                required
                placeholder="Cep Telefonunuz (05XX...)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#0057FF] outline-none"
              />
              <input
                required
                placeholder="İl / İlçe"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#0057FF] outline-none"
              />
              <textarea
                required
                rows={3}
                placeholder="Açık Teslimat Adresiniz"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#0057FF] outline-none"
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm bg-white focus:border-[#0057FF] outline-none"
              >
                <option value="kapida_odeme">Kapıda Nakit / Kart ile Ödeme</option>
                <option value="havale_eft">Havale / EFT (%5 İndirimli)</option>
              </select>
              <div className="bg-slate-50 border border-slate-200/70 p-4 rounded-2xl flex justify-between items-center font-bold text-sm">
                <span className="text-slate-600">Ödenecek Toplam:</span>
                <span className="text-xl font-black text-[#0057FF]">
                  {cartTotal.toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{" "}
                  ₺
                </span>
              </div>
              <button
                disabled={submittingOrder}
                type="submit"
                className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-md"
              >
                {submittingOrder ? "Siparişiniz Oluşturuluyor..." : "Siparişi Onayla"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Sağ Alt 7/24 Dijital Danışman */}
      <div className="fixed bottom-5 right-5 z-40">
        {isChatOpen ? (
          <div className="bg-white border border-slate-200 shadow-2xl rounded-3xl w-80 sm:w-96 overflow-hidden">
            <div className="bg-slate-950 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold text-sm">PASAJDANAL Danışman</span>
              </div>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-1 hover:bg-white/10 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 h-64 overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#0057FF] text-white ml-auto"
                      : "bg-white border border-slate-200/80 text-slate-800 shadow-2xs"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <form
              onSubmit={handleChatSend}
              className="p-2.5 border-t border-slate-100 bg-white flex gap-2"
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ürün, fiyat veya kargo sorun..."
                className="flex-1 text-xs px-3.5 py-2.5 bg-slate-100 rounded-full focus:bg-white focus:ring-2 focus:ring-[#0057FF]/20 outline-none"
              />
              <button
                type="submit"
                className="bg-[#0057FF] hover:bg-blue-700 text-white p-2.5 rounded-full transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={() => setIsChatOpen(true)}
            className="bg-slate-950 hover:bg-[#0057FF] text-white px-5 py-3.5 rounded-full shadow-xl flex items-center gap-2.5 font-bold text-xs sm:text-sm transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Canlı Destek</span>
          </button>
        )}
      </div>

      {/* Kurumsal Global Footer */}
      <footer className="bg-slate-950 text-slate-400 pt-14 pb-10 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2.5 text-white font-black text-2xl tracking-tight">
                <div className="w-8 h-8 rounded-lg bg-[#0057FF] flex items-center justify-center text-white text-base">
                  P
                </div>
                <span>PASAJDANAL</span>
              </div>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed max-w-sm">
                Doğrudan mağazadan güvenli alışveriş deneyimi. Seçkin ürün portföyümüz, hızlı kargo ağımız ve müşteri odaklı hizmet anlayışımızla yanınızdayız.
              </p>
            </div>

            <div>
              <h4 className="text-white font-bold text-sm mb-3">
                Kategoriler
              </h4>
              <ul className="space-y-2 text-xs">
                {categoryStats.slice(0, 5).map((c) => (
                  <li key={c.name}>
                    <button
                      onClick={() => {
                        setSelectedCategory(c.name);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="hover:text-white transition"
                    >
                      {c.name} ({c.count})
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-white font-bold text-sm mb-3">
                Müşteri Hizmetleri
              </h4>
              <ul className="space-y-2 text-xs">
                <li>Aynı Gün Kargo & Teslimat</li>
                <li>14 Gün Koşulsuz İade Garantisi</li>
                <li>Kapıda Ödeme & Havale/EFT Seçenekleri</li>
                <li>7/24 Dijital Müşteri Danışmanı</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
            <p>© 2026 PASAJDANAL • Tüm Hakları Saklıdır.</p>
            <p>pasajdanal.com Resmi E-Ticaret Altyapısı</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
