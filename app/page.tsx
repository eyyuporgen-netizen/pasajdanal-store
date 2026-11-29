"use client";

import React, { useEffect, useState, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Lock,
  Plus,
  Package,
  ShoppingBag,
  RefreshCw,
  Save,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  Search,
  BarChart3,
  UploadCloud,
} from "lucide-react";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseKey);

const ADMIN_PASSWORD =
  process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "pasajdanal2026";

interface RawProduct {
  id: string | number;
  title: string;
  price: number;
  stock: number;
  image_url: string;
  category: string;
  barcode: string;
  description: string;
}

interface DemandLog {
  id: string | number;
  event_type: string;
  query_text: string;
  matched_count?: number;
  created_at?: string;
}

export default function PasajdanalAdmin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState<
    "products" | "orders" | "subscriptions" | "analytics"
  >("products");
  const [products, setProducts] = useState<RawProduct[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [demandLogs, setDemandLogs] = useState<DemandLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Yeni ürün formu
  const [newTitle, setNewTitle] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newStock, setNewStock] = useState("10");
  const [newCategory, setNewCategory] = useState("Genel");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newBarcode, setNewBarcode] = useState("");
  const [newDescription, setNewDescription] = useState("");

  // 4. Faz: Toplu fiyat ve stok güncelleme
  const [bulkInput, setBulkInput] = useState("");
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (sessionStorage.getItem("pasajdanal_admin_auth") === "1") {
        setAuthenticated(true);
      }
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadAllData();
    }
  }, [authenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === ADMIN_PASSWORD) {
      setAuthenticated(true);
      setAuthError("");
      if (typeof window !== "undefined") {
        sessionStorage.setItem("pasajdanal_admin_auth", "1");
      }
    } else {
      setAuthError("Yönetici şifresi hatalı. Lütfen tekrar deneyin.");
    }
  };

  async function loadAllData() {
    setLoading(true);
    const { data: prodData } = await supabase
      .from("master_products")
      .select("*")
      .limit(1000);

    if (prodData) {
      const mapped: RawProduct[] = prodData.map((row: any, idx: number) => ({
        id: row.id ?? row.master_sku ?? idx,
        title: (row.product_name || row.new_title || row.title || "").trim(),
        price: Number(row.sale_price ?? row.price ?? row.cost_price ?? 0),
        stock: Number(row.stock ?? row.stock_quantity ?? row.quantity ?? 0),
        image_url: (row.image_url || row.main_image || row.image || "").trim(),
        category: (row.category || row.category_name || "Genel").trim(),
        barcode: (
          row.barcode ||
          row.generated_barcode ||
          row.master_sku ||
          ""
        ).trim(),
        description: (row.description || "").trim(),
      }));
      setProducts(mapped);
    }

    const { data: ordData } = await supabase
      .from("store_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (ordData) setOrders(ordData);

    const { data: subData } = await supabase
      .from("store_subscriptions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (subData) setSubscriptions(subData);

    const { data: logData, error: logError } = await supabase
      .from("store_demand_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (!logError && logData) {
      setDemandLogs(logData);
    }

    setLoading(false);
  }

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newImageUrl.trim()) return;

    const payload: any = {
      product_name: newTitle.trim(),
      title: newTitle.trim(),
      price: Number(newPrice) || 0,
      sale_price: Number(newPrice) || 0,
      stock: Number(newStock) || 0,
      category: newCategory.trim() || "Genel",
      image_url: newImageUrl.trim(),
      barcode: newBarcode.trim() || `PSJ-${Date.now().toString().slice(-6)}`,
      description: newDescription.trim(),
    };

    const { error } = await supabase.from("master_products").insert([payload]);
    if (error) {
      showToast("Hata: " + error.message);
    } else {
      showToast("Yeni ürün mağazaya eklendi.");
      setNewTitle("");
      setNewPrice("");
      setNewStock("10");
      setNewImageUrl("");
      setNewBarcode("");
      setNewDescription("");
      loadAllData();
    }
  };

  const handleQuickUpdate = async (
    prod: RawProduct,
    nextPrice: number,
    nextStock: number
  ) => {
    const { error } = await supabase
      .from("master_products")
      .update({
        price: nextPrice,
        sale_price: nextPrice,
        stock: nextStock,
      })
      .eq("id", prod.id);

    if (error) {
      showToast("Güncelleme hatası: " + error.message);
    } else {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === prod.id ? { ...p, price: nextPrice, stock: nextStock } : p
        )
      );
      showToast(`${prod.title} güncellendi.`);
    }
  };

  const handleBulkUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;
    setBulkProcessing(true);

    let updatedCount = 0;
    for (const line of lines) {
      const parts = line
        .split(/[;\t|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parts.length < 2) continue;

      const key = parts[0].toLowerCase();
      const parsedPrice = Number(parts[1].replace(",", "."));
      const parsedStock = parts[2] !== undefined ? Number(parts[2]) : undefined;

      const matched = products.find(
        (p) =>
          (p.barcode && p.barcode.toLowerCase() === key) ||
          p.title.toLowerCase().includes(key)
      );

      if (matched && !Number.isNaN(parsedPrice)) {
        const updatePayload: any = {
          price: parsedPrice,
          sale_price: parsedPrice,
        };
        if (parsedStock !== undefined && !Number.isNaN(parsedStock)) {
          updatePayload.stock = parsedStock;
        }

        const { error } = await supabase
          .from("master_products")
          .update(updatePayload)
          .eq("id", matched.id);

        if (!error) {
          updatedCount += 1;
        }
      }
    }

    setBulkProcessing(false);
    if (updatedCount > 0) {
      showToast(`${updatedCount} ürün toplu olarak güncellendi.`);
      setBulkInput("");
      loadAllData();
    } else {
      showToast("Eşleşen satır bulunamadı. Formatı kontrol edin.");
    }
  };

  const handleDeleteProduct = async (id: string | number) => {
    const { error } = await supabase
      .from("master_products")
      .delete()
      .eq("id", id);
    if (error) {
      showToast("Silme hatası: " + error.message);
    } else {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast("Ürün silindi.");
    }
  };

  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return products;
    const q = searchTerm.toLowerCase();
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const topRequestedQueries = useMemo(() => {
    const counts: Record<string, { count: number; zeroMatch: number }> = {};
    demandLogs.forEach((item) => {
      const normalized = (item.query_text || "").trim().toLowerCase();
      if (!normalized) return;
      if (!counts[normalized]) {
        counts[normalized] = { count: 0, zeroMatch: 0 };
      }
      counts[normalized].count += 1;
      if ((item.matched_count ?? 1) === 0) {
        counts[normalized].zeroMatch += 1;
      }
    });
    return Object.entries(counts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 12);
  }, [demandLogs]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-200">
          <div className="w-12 h-12 rounded-2xl bg-[#0057FF] text-white flex items-center justify-center mb-5">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-950">
            PASAJDANAL Yönetim Paneli
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Ürün, stok, sipariş ve abonelik yönetimi için yönetici şifresini girin.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Yönetici Şifresi"
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#0057FF] outline-none"
            />
            {authError && (
              <p className="text-xs font-bold text-rose-600">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-md"
            >
              Panele Giriş Yap
            </button>
          </form>

          <a
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Mağazaya Dön</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-950 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-black text-lg tracking-tight">
              PASAJDANAL ADMIN
            </span>
            <span className="text-xs bg-blue-50 text-[#0057FF] font-bold px-2.5 py-0.5 rounded-full">
              {products.length} Ürün
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAllData}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
              title="Yenile"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <a
              href="/"
              className="bg-slate-950 hover:bg-[#0057FF] text-white text-xs font-bold px-4 py-2 rounded-xl transition"
            >
              Vitrine Git
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
              activeTab === "products"
                ? "bg-[#0057FF] text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Ürünler ({products.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("orders")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
              activeTab === "orders"
                ? "bg-[#0057FF] text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Siparişler ({orders.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("subscriptions")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
              activeTab === "subscriptions"
                ? "bg-[#0057FF] text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Abonelikler ({subscriptions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("analytics")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
              activeTab === "analytics"
                ? "bg-[#0057FF] text-white"
                : "bg-white border border-slate-200 text-slate-700"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Talep Analizi ({demandLogs.length})</span>
          </button>
        </div>

        {activeTab === "products" && (
          <>
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-base font-black mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0057FF]" />
                <span>Yeni Ürün Ekle</span>
              </h2>
              <form
                onSubmit={handleAddProduct}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
              >
                <input
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ürün Adı *"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  type="number"
                  step="0.01"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Satış Fiyatı (₺) *"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  type="number"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  placeholder="Stok Adedi *"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Kategori"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Görsel URL (https://...) *"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  value={newBarcode}
                  onChange={(e) => setNewBarcode(e.target.value)}
                  placeholder="Barkod / SKU"
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Kısa Açıklama"
                  className="sm:col-span-2 lg:col-span-2 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <button
                  type="submit"
                  className="bg-[#0057FF] hover:bg-blue-700 text-white font-bold rounded-xl px-5 py-2.5 text-sm transition"
                >
                  Ürünü Kaydet
                </button>
              </form>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-base font-black mb-1 flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-[#0057FF]" />
                <span>Toplu Fiyat ve Stok Güncelleme</span>
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                Her satıra{" "}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                  Barkod veya Ürün Adı; Yeni Fiyat; Yeni Stok
                </code>{" "}
                şeklinde yapıştırın (örnek:{" "}
                <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                  8690001; 299.90; 45
                </code>
                ).
              </p>
              <form onSubmit={handleBulkUpdate} className="space-y-3">
                <textarea
                  rows={4}
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  placeholder={"8690001; 299.90; 45\nSerum; 449.00; 20"}
                  className="w-full border border-slate-200 rounded-xl p-3.5 text-xs font-mono outline-none focus:border-[#0057FF]"
                />
                <button
                  type="submit"
                  disabled={bulkProcessing}
                  className="bg-slate-950 hover:bg-[#0057FF] text-white font-bold rounded-xl px-5 py-2.5 text-xs transition"
                >
                  {bulkProcessing
                    ? "Güncelleniyor..."
                    : "Toplu Güncellemeyi Uygula"}
                </button>
              </form>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-black">Kayıtlı Ürünler</h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Ürün veya barkod ara..."
                    className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-[#0057FF]"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredProducts.map((prod) => (
                  <ProductRow
                    key={prod.id}
                    prod={prod}
                    onSave={handleQuickUpdate}
                    onDelete={handleDeleteProduct}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === "orders" && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h2 className="text-base font-black">Son Siparişler</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">Henüz sipariş kaydı yok.</p>
            ) : (
              orders.map((ord, i) => (
                <div
                  key={ord.id || i}
                  className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-black text-sm">
                      {ord.order_number} • {ord.customer_name}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      {ord.customer_phone} — {ord.city} / {ord.shipping_address}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-black text-base text-[#0057FF]">
                      {Number(ord.total_amount || 0).toFixed(2)} ₺
                    </p>
                    <p className="text-slate-400">{ord.payment_method}</p>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {activeTab === "subscriptions" && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h2 className="text-base font-black">Aktif Abonelikler</h2>
            {subscriptions.length === 0 ? (
              <p className="text-sm text-slate-500">Henüz abonelik kaydı yok.</p>
            ) : (
              subscriptions.map((sub, i) => (
                <div
                  key={sub.id || i}
                  className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-black text-sm">
                      {sub.subscription_code} • {sub.customer_name}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      Periyot: {sub.interval_days} gün • Sonraki Teslimat:{" "}
                      {sub.next_delivery_date}
                    </p>
                  </div>
                  <p className="font-black text-base text-emerald-600">
                    {Number(sub.recurring_total || 0).toFixed(2)} ₺
                  </p>
                </div>
              ))
            )}
          </section>
        )}

        {activeTab === "analytics" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-base font-black">
                En Çok Aranan / Talep Edilen İfadeler
              </h2>
              {topRequestedQueries.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Henüz talep kaydı oluşmamış. Vitrin ve Kadir etkileşimleri
                  kaydedildikçe burada sıralanır.
                </p>
              ) : (
                topRequestedQueries.map(([term, stats]) => (
                  <div
                    key={term}
                    className="flex items-center justify-between border border-slate-100 rounded-xl px-4 py-2.5 text-xs"
                  >
                    <span className="font-bold text-slate-900">{term}</span>
                    <div className="flex items-center gap-2">
                      {stats.zeroMatch > 0 && (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold">
                          {stats.zeroMatch} Stoksuz/Eşleşmesiz
                        </span>
                      )}
                      <span className="bg-blue-50 text-[#0057FF] px-2.5 py-0.5 rounded-full font-black">
                        {stats.count} kez
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-base font-black">Son Müşteri Hareketleri</h2>
              {demandLogs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Kayıt bulunamadı.
                </p>
              ) : (
                demandLogs.slice(0, 15).map((log, idx) => (
                  <div
                    key={log.id || idx}
                    className="border border-slate-100 rounded-xl px-4 py-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded mr-2">
                        {log.event_type}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {log.query_text}
                      </span>
                    </div>
                    {log.created_at && (
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {new Date(log.created_at).toLocaleDateString("tr-TR")}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function ProductRow({
  prod,
  onSave,
  onDelete,
}: {
  prod: RawProduct;
  onSave: (prod: RawProduct, price: number, stock: number) => void;
  onDelete: (id: string | number) => void;
}) {
  const [priceVal, setPriceVal] = useState(String(prod.price));
  const [stockVal, setStockVal] = useState(String(prod.stock));

  return (
    <div className="border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {prod.image_url ? (
          <img
            src={prod.image_url}
            alt={prod.title}
            className="w-12 h-12 object-contain bg-white border border-slate-100 rounded-lg p-1 shrink-0"
          />
        ) : (
          <div className="w-12 h-12 bg-slate-100 rounded-lg shrink-0" />
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 truncate">
            {prod.title}
          </p>
          <p className="text-[11px] text-slate-400">{prod.category}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          step="0.01"
          value={priceVal}
          onChange={(e) => setPriceVal(e.target.value)}
          className="w-24 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold"
        />
        <input
          type="number"
          value={stockVal}
          onChange={(e) => setStockVal(e.target.value)}
          className="w-20 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold"
        />
        <button
          onClick={() =>
            onSave(prod, Number(priceVal) || 0, Number(stockVal) || 0)
          }
          className="p-2 rounded-lg bg-blue-50 hover:bg-[#0057FF] text-[#0057FF] hover:text-white transition"
          title="Kaydet"
        >
          <Save className="w-4 h-4" />
        </button>
        <button
          onClick={() => onDelete(prod.id)}
          className="p-2 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white transition"
          title="Sil"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
