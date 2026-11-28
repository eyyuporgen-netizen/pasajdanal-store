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
      text: "Merhaba! Ben PASAJDANAL Akıllı Satış Asistanı. Ürünlerimiz, fiyatlar veya kargo hakkında bana her şeyi sorabilirsiniz.",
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
      .limit(500);

    if (!error && data) {
      const normalized: Product[] = data.map((row: any, idx: number) => ({
        id: row.id ?? row.master_sku ?? idx,
        title: row.product_name || row.new_title || "İsimsiz Ürün",
        barcode: row.barcode || row.generated_barcode || row.master_sku || "",
        price: Number(row.sale_price ?? row.price ?? row.cost_price ?? 0),
        image_url: row.image_url || row.main_image || row.image || "",
        category: row.category || row.category_name || "Genel",
        description: row.description || "",
      }));
      setProducts(normalized);
    } else if (error) {
      console.error("Supabase ürün çekme hatası:", error.message);
    }
    setLoading(false);
  }

  const categories = useMemo(() => {
    const cats = new Set<string>(["Tümü"]);
    products.forEach((p) => {
      if (p.category && p.category !== "NULL") cats.add(p.category);
    });
    return Array.from(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === "Tümü" || p.category === selectedCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        p.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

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
        ?.toLowerCase()
        .split(" ")
        .some((word) => word.length > 3 && qLower.includes(word))
    );

    let reply = "";
    if (matched) {
      reply = `${matched.title} ürünümüz stoklarımızda mevcuttur. Güncel satış fiyatı ${Number(
        matched.price
      ).toFixed(2)} TL'dir ve aynı gün kargoya teslim edilmektedir.`;
    } else if (qLower.includes("kargo")) {
      reply =
        "Tüm siparişleriniz PASAJDANAL güvencesiyle 24 saat içinde özenle paketlenerek kargoya teslim edilir.";
    } else if (qLower.includes("garanti") || qLower.includes("iade")) {
      reply =
        "Tüm ürünlerimiz PASAJDANAL garantisi altındadır. 14 gün içinde koşulsuz iade ve değişim hakkınız bulunmaktadır.";
    } else {
      reply = `Şu an mağazamızda ${products.length} adet aktif ürün bulunuyor. Ürün adını yazarsanız fiyat ve stok bilgisini hemen paylaşabilirim!`;
    }

    setTimeout(() => {
      setChatMessages((prev) => [...prev, { role: "bot", text: reply }]);
    }, 350);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Üst Duyuru Bandı */}
      <div className="bg-slate-950 text-white text-xs py-2 px-4 text-center tracking-wide">
        ✨ PASAJDANAL Resmi Online Mağazası • Hızlı Kargo & Güvenli Alışveriş
      </div>

      {/* Kurumsal Mavi Header */}
      <header className="sticky top-0 z-40 bg-[#0057FF] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <a
            href="/"
            className="text-2xl sm:text-3xl font-black tracking-tight uppercase select-none text-white"
          >
            PASAJDANAL
          </a>

          <div className="flex-1 max-w-xl relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ürün adı veya barkod ara..."
              className="w-full bg-white text-slate-900 placeholder-slate-400 rounded-xl py-2.5 pl-4 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
            <Search className="w-5 h-5 text-[#0057FF] absolute right-3.5 top-2.5" />
          </div>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 bg-white/15 hover:bg-white/25 transition px-4 py-2.5 rounded-xl font-semibold text-sm"
          >
            <ShoppingBag className="w-5 h-5" />
            <span className="hidden sm:inline">Sepetim</span>
            {cartCount > 0 && (
              <span className="bg-white text-[#0057FF] text-xs font-extrabold px-2 py-0.5 rounded-full">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Sipariş Başarı Bildirimi */}
      {orderSuccess && (
        <div className="max-w-7xl mx-auto px-4 pt-6">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">
                  Siparişiniz Başarıyla Alındı! Sipariş No: {orderSuccess}
                </p>
                <p className="text-sm text-emerald-700">
                  Müşteri temsilcimiz en kısa sürede onay için sizinle iletişime geçecektir.
                </p>
              </div>
            </div>
            <button onClick={() => setOrderSuccess(null)}>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Güven Rozetleri */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3">
            <Truck className="w-6 h-6 text-[#0057FF]" />
            <div>
              <p className="text-sm font-bold">Aynı Gün Hızlı Kargo</p>
              <p className="text-xs text-slate-500">Özenli paketleme & takip</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-[#0057FF]" />
            <div>
              <p className="text-sm font-bold">PASAJDANAL Güvencesi</p>
              <p className="text-xs text-slate-500">Orijinal & garantili ürünler</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-[#0057FF]" />
            <div>
              <p className="text-sm font-bold">Aracısız En İyi Fiyat</p>
              <p className="text-xs text-slate-500">Doğrudan mağazadan satış</p>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori Filtreleri */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? "bg-[#0057FF] text-white shadow-sm"
                  : "bg-white text-slate-700 border border-slate-200 hover:border-[#0057FF]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Ürün Vitrini */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-20 text-slate-500 font-medium">
            Ürünler yükleniyor...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Package className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-lg font-bold text-slate-800">
              Aramanıza uygun ürün bulunamadı
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Farklı bir kelime arayabilir veya tüm kategorileri görüntüleyebilirsiniz.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between hover:shadow-lg transition group"
              >
                <div>
                  <div
                    onClick={() => setSelectedProduct(product)}
                    className="aspect-square bg-white p-4 flex items-center justify-center cursor-pointer overflow-hidden border-b border-slate-100"
                  >
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.title}
                        className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-slate-300 text-xs gap-1">
                        <Package className="w-8 h-8" />
                        <span>PASAJDANAL</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#0057FF] bg-blue-50 px-2.5 py-0.5 rounded-md mb-2">
                      {product.category || "PASAJDANAL"}
                    </span>
                    <h3
                      onClick={() => setSelectedProduct(product)}
                      className="font-bold text-slate-900 text-sm line-clamp-2 cursor-pointer hover:text-[#0057FF]"
                    >
                      {product.title}
                    </h3>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="text-xl font-black text-slate-950">
                      {Number(product.price || 0).toFixed(2)} ₺
                    </span>
                    <span className="text-xs text-emerald-600 font-semibold">
                      Stokta Var
                    </span>
                  </div>
                  <button
                    onClick={() => addToCart(product)}
                    className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Sepete Ekle
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Ürün Detay Modalı */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="p-4 border-b flex justify-between items-center">
              <span className="font-bold text-sm text-[#0057FF]">
                {selectedProduct.category}
              </span>
              <button onClick={() => setSelectedProduct(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div className="bg-white border rounded-2xl p-4 flex items-center justify-center">
                {selectedProduct.image_url ? (
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.title}
                    className="max-h-72 object-contain"
                  />
                ) : (
                  <Package className="w-16 h-16 text-slate-300" />
                )}
              </div>
              <div className="flex flex-col justify-between">
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    {selectedProduct.title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Barkod: {selectedProduct.barcode}
                  </p>
                  <p className="text-sm text-slate-600 mt-4 leading-relaxed">
                    {selectedProduct.description ||
                      `${selectedProduct.title} - PASAJDANAL güvencesiyle yüksek kalite standartlarında üretilmiştir.`}
                  </p>
                </div>
                <div className="mt-6">
                  <p className="text-2xl font-black text-[#0057FF] mb-3">
                    {Number(selectedProduct.price).toFixed(2)} ₺
                  </p>
                  <button
                    onClick={() => {
                      addToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                    className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3 rounded-xl"
                  >
                    Sepete Ekle
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sepet Çekmecesi */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between border-b pb-4">
                <h2 className="text-lg font-black">Sepetim ({cartCount})</h2>
                <button onClick={() => setIsCartOpen(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-12">
                  Sepetiniz şu an boş.
                </p>
              ) : (
                <div className="space-y-4 mt-4 max-h-[60vh] overflow-y-auto">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex items-center gap-3 border rounded-xl p-3"
                    >
                      {item.product.image_url ? (
                        <img
                          src={item.product.image_url}
                          alt={item.product.title}
                          className="w-16 h-16 object-contain bg-white rounded-lg border"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-slate-50 rounded-lg border flex items-center justify-center">
                          <Package className="w-6 h-6 text-slate-300" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-xs font-bold line-clamp-2">
                          {item.product.title}
                        </p>
                        <p className="text-sm font-black text-[#0057FF] mt-1">
                          {(Number(item.product.price) * item.quantity).toFixed(
                            2
                          )}{" "}
                          ₺
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => updateQty(item.product.id, -1)}
                          className="p-1 border rounded-lg"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-sm font-bold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.product.id, 1)}
                          className="p-1 border rounded-lg"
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
              <div className="border-t pt-4">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-semibold text-slate-600">Toplam</span>
                  <span className="text-2xl font-black text-slate-950">
                    {cartTotal.toFixed(2)} ₺
                  </span>
                </div>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                  className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl"
                >
                  Siparişi Tamamla
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sipariş Tamamlama Modalı */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h2 className="text-lg font-black">Teslimat & Sipariş Bilgileri</h2>
              <button onClick={() => setIsCheckoutOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleOrderSubmit} className="space-y-3">
              <input
                required
                placeholder="Adınız Soyadınız"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Telefon Numaranız (05XX...)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <input
                required
                placeholder="İl / İlçe"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <textarea
                required
                rows={3}
                placeholder="Açık Teslimat Adresiniz"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm"
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm bg-white"
              >
                <option value="kapida_odeme">Kapıda Nakit / Kart ile Ödeme</option>
                <option value="havale_eft">Havale / EFT (%5 İndirimli)</option>
              </select>
              <div className="bg-slate-50 p-3 rounded-xl flex justify-between font-bold text-sm">
                <span>Ödenecek Tutar:</span>
                <span className="text-[#0057FF]">{cartTotal.toFixed(2)} ₺</span>
              </div>
              <button
                disabled={submittingOrder}
                type="submit"
                className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3 rounded-xl"
              >
                {submittingOrder ? "Kaydediliyor..." : "Siparişi Onayla"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Sağ Alt 7/24 Akıllı Müşteri Asistanı */}
      <div className="fixed bottom-5 right-5 z-40">
        {isChatOpen ? (
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl w-80 sm:w-96 overflow-hidden">
            <div className="bg-[#0057FF] text-white p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span className="font-bold text-sm">PASAJDANAL Asistan</span>
              </div>
              <button onClick={() => setIsChatOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 h-64 overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={`p-2.5 rounded-xl max-w-[85%] ${
                    m.role === "user"
                      ? "bg-[#0057FF] text-white ml-auto"
                      : "bg-white border text-slate-800"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <form
              onSubmit={handleChatSend}
              className="p-2 border-t bg-white flex gap-2"
            >
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ürün veya fiyat sorun..."
                className="flex-1 text-xs px-3 py-2 border rounded-xl focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#0057FF] text-white p-2 rounded-xl"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={() => setIsChatOpen(true)}
            className="bg-[#0057FF] hover:bg-blue-700 text-white px-4 py-3 rounded-full shadow-lg flex items-center gap-2 font-bold text-sm"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Canlı Destek AI</span>
          </button>
        )}
      </div>

      {/* Kurumsal Footer */}
      <footer className="bg-slate-950 text-slate-400 py-10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="text-white font-black text-xl tracking-tight">
            PASAJDANAL
          </div>
          <p className="text-xs">
            © 2026 PASAJDANAL • Tüm Hakları Saklıdır.
          </p>
        </div>
      </footer>
    </div>
  );
}
