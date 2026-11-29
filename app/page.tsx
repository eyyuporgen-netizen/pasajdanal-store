"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const ADMIN_PASS = "pasajdanal2026";

export default function PasajdanalAdmin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [activeTab, setActiveTab] = useState<
    "products" | "orders" | "subscriptions"
  >("products");

  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Yeni Ürün Formu
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Kişisel Bakım");
  const [newBarcode, setNewBarcode] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newStock, setNewStock] = useState("10");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [addingProduct, setAddingProduct] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (sessionStorage.getItem("psj_admin_auth") === "1") {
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
    if (passwordInput === ADMIN_PASS) {
      setAuthenticated(true);
      sessionStorage.setItem("psj_admin_auth", "1");
    } else {
      alert("Hatalı yönetici şifresi!");
    }
  };

  async function loadAllData() {
    setLoading(true);
    const [prodRes, ordRes, subRes] = await Promise.all([
      supabase.from("master_products").select("*").limit(500),
      supabase
        .from("store_orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("store_subscriptions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (prodRes.data) setProducts(prodRes.data);
    if (ordRes.data) setOrders(ordRes.data);
    if (subRes.data) setSubscriptions(subRes.data);
    setLoading(false);
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle || !newImageUrl) return;

    setAddingProduct(true);
    const sku = newBarcode.trim() || `PSJ-${Date.now().toString().slice(-6)}`;

    const { error } = await supabase.from("master_products").insert([
      {
        master_sku: sku,
        barcode: sku,
        product_name: newTitle.trim(),
        category: newCategory.trim() || "Öne Çıkanlar",
        sale_price: Number(newPrice || 0),
        stock: Number(newStock || 0),
        image_url: newImageUrl.trim(),
        description: newDescription.trim(),
      },
    ]);

    setAddingProduct(false);
    if (!error) {
      showToast("Yeni ürün mağaza vitrinine eklendi!");
      setNewTitle("");
      setNewBarcode("");
      setNewPrice("");
      setNewStock("10");
      setNewImageUrl("");
      setNewDescription("");
      loadAllData();
    } else {
      alert("Ürün eklenirken hata oluştu: " + error.message);
    }
  }

  async function handleQuickUpdate(
    prod: any,
    updatedPrice: number,
    updatedStock: number
  ) {
    const idCol = prod.id !== undefined ? "id" : "master_sku";
    const idVal = prod.id !== undefined ? prod.id : prod.master_sku;

    const { error } = await supabase
      .from("master_products")
      .update({
        sale_price: updatedPrice,
        stock: updatedStock,
      })
      .eq(idCol, idVal);

    if (!error) {
      showToast("Fiyat ve stok güncellendi!");
      loadAllData();
    } else {
      alert("Güncelleme hatası: " + error.message);
    }
  }

  async function handleDeleteProduct(prod: any) {
    if (!confirm("Bu ürünü silmek istediğinize emin misiniz?")) return;
    const idCol = prod.id !== undefined ? "id" : "master_sku";
    const idVal = prod.id !== undefined ? prod.id : prod.master_sku;

    const { error } = await supabase
      .from("master_products")
      .delete()
      .eq(idCol, idVal);

    if (!error) {
      showToast("Ürün silindi.");
      loadAllData();
    } else {
      alert("Silme hatası: " + error.message);
    }
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#0057FF] text-white flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-950">
            PASAJDANAL Yönetim Paneli
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Ürün, stok, sipariş ve abonelik yönetimi için yönetici şifrenizi girin.
          </p>
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <input
              type="password"
              required
              placeholder="Yönetici Şifresi"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:border-[#0057FF] outline-none"
            />
            <button
              type="submit"
              className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition"
            >
              Panele Giriş Yap
            </button>
          </form>
          <a
            href="/"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Mağazaya Dön</span>
          </a>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter((p) => {
    const title = (p.product_name || p.new_title || p.title || "").toLowerCase();
    const sku = (p.barcode || p.master_sku || "").toLowerCase();
    return (
      title.includes(searchTerm.toLowerCase()) ||
      sku.includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Admin Header */}
      <header className="bg-slate-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#0057FF] flex items-center justify-center font-black">
              P
            </div>
            <span className="font-black tracking-tight text-lg">
              PASAJDANAL ADMIN
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/"
              className="text-xs font-bold bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full flex items-center gap-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Canlı Mağazayı Gör</span>
            </a>
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-emerald-600 text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-md">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Sekmeler */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === "products"
                ? "bg-[#0057FF] text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Ürün & Stok Yönetimi ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === "orders"
                ? "bg-[#0057FF] text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Gelen Siparişler ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("subscriptions")}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
              activeTab === "subscriptions"
                ? "bg-[#0057FF] text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            <span>Aktif Abonelikler ({subscriptions.length})</span>
          </button>
        </div>

        {/* ÜRÜN & STOK YÖNETİMİ */}
        {activeTab === "products" && (
          <div className="space-y-8">
            {/* Yeni Ürün Ekleme Kartı */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
              <h2 className="text-lg font-black text-slate-950 flex items-center gap-2 mb-4">
                <Plus className="w-5 h-5 text-[#0057FF]" />
                <span>Mağazaya Yeni Ürün Ekle</span>
              </h2>
              <form
                onSubmit={handleAddProduct}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                <input
                  required
                  placeholder="Ürün Adı (Örn: ENA LAB Vitamin C Serum 30 ml)"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  placeholder="Kategori (Örn: Cilt Bakımı)"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  placeholder="Barkod / SKU (Boş bırakılırsa otomatik üretilir)"
                  value={newBarcode}
                  onChange={(e) => setNewBarcode(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  type="number"
                  step="0.01"
                  placeholder="Satış Fiyatı (TL) (Örn: 299.90)"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  type="number"
                  placeholder="Stok Adedi (0 yazsanız bile vitrinde görünür)"
                  value={newStock}
                  onChange={(e) => setNewStock(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  placeholder="Ürün Görsel URL (https://...)"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <input
                  placeholder="Kısa Ürün Açıklaması (İsteğe bağlı)"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="sm:col-span-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#0057FF]"
                />
                <button
                  disabled={addingProduct}
                  type="submit"
                  className="bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-2.5 px-6 rounded-xl text-sm transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {addingProduct ? "Ekleniyor..." : "Ürünü Vitrinde Yayınla"}
                  </span>
                </button>
              </form>
            </div>

            {/* Mevcut Ürün Listesi */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <h2 className="text-lg font-black text-slate-950">
                  Katalogdaki Ürünler ({filteredProducts.length})
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    placeholder="Ürün adı veya barkod ara..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-100 rounded-full py-2 pl-10 pr-4 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-[#0057FF]/20"
                  />
                </div>
              </div>

              {loading ? (
                <p className="text-sm text-slate-500">Yükleniyor...</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-3 px-2">Görsel</th>
                        <th className="py-3 px-2">Ürün Adı</th>
                        <th className="py-3 px-2">Kategori</th>
                        <th className="py-3 px-2">Satış Fiyatı (₺)</th>
                        <th className="py-3 px-2">Stok</th>
                        <th className="py-3 px-2 text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((p, idx) => (
                        <ProductRow
                          key={p.id ?? p.master_sku ?? idx}
                          product={p}
                          onSave={handleQuickUpdate}
                          onDelete={handleDeleteProduct}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* GELEN SİPARİŞLER */}
        {activeTab === "orders" && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-black text-slate-950">
              Gelen Siparişler ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="text-sm text-slate-500">Henüz sipariş yok.</p>
            ) : (
              orders.map((ord) => (
                <div
                  key={ord.id}
                  className="border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-[#0057FF]">
                        {ord.order_number}
                      </span>
                      <span className="text-xs bg-slate-100 px-2.5 py-0.5 rounded-full font-semibold">
                        {ord.payment_method}
                      </span>
                    </div>
                    <p className="text-sm font-bold mt-1">
                      {ord.customer_name} • {ord.customer_phone}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ord.city} — {ord.shipping_address}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-lg font-black text-slate-950">
                      {Number(ord.total_amount).toFixed(2)} ₺
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(ord.created_at).toLocaleString("tr-TR")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* AKTİF ABONELİKLER */}
        {activeTab === "subscriptions" && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-black text-slate-950">
              Düzenli Gönderim Abonelikleri ({subscriptions.length})
            </h2>
            {subscriptions.length === 0 ? (
              <p className="text-sm text-slate-500">
                Henüz aktif abonelik bulunmuyor.
              </p>
            ) : (
              subscriptions.map((sub) => (
                <div
                  key={sub.id}
                  className="border border-emerald-200 bg-emerald-50/30 rounded-2xl p-4 flex flex-col sm:flex-row justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-emerald-700">
                        {sub.subscription_code}
                      </span>
                      <span className="text-xs bg-emerald-600 text-white px-2.5 py-0.5 rounded-full font-bold">
                        Her {sub.interval_days} Günde Bir
                      </span>
                    </div>
                    <p className="text-sm font-bold mt-1">
                      {sub.customer_name} • {sub.customer_phone}
                    </p>
                    <p className="text-xs text-slate-600">
                      Sonraki Gönderim Tarihi: <b>{sub.next_delivery_date}</b> •{" "}
                      {sub.city}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-lg font-black text-slate-950">
                      {Number(sub.recurring_total).toFixed(2)} ₺ / dönem
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function ProductRow({
  product,
  onSave,
  onDelete,
}: {
  product: any;
  onSave: (p: any, price: number, stock: number) => void;
  onDelete: (p: any) => void;
}) {
  const [price, setPrice] = useState(
    String(product.sale_price ?? product.price ?? 0)
  );
  const [stock, setStock] = useState(String(product.stock ?? 0));

  return (
    <tr className="hover:bg-slate-50">
      <td className="py-2.5 px-2">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt=""
            className="w-11 h-11 object-contain bg-white border border-slate-200 rounded-lg p-1"
          />
        ) : (
          <span className="text-[10px] text-rose-500 font-bold">Görsel Yok</span>
        )}
      </td>
      <td className="py-2.5 px-2 font-bold text-slate-900 max-w-xs">
        {product.product_name || product.new_title || product.title}
        <span className="block text-[10px] font-mono text-slate-400">
          {product.barcode || product.master_sku}
        </span>
      </td>
      <td className="py-2.5 px-2 text-slate-600">{product.category || "-"}</td>
      <td className="py-2.5 px-2">
        <input
          type="number"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-24 border border-slate-200 rounded-lg px-2 py-1 font-bold"
        />
      </td>
      <td className="py-2.5 px-2">
        <input
          type="number"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="w-20 border border-slate-200 rounded-lg px-2 py-1 font-bold"
        />
      </td>
      <td className="py-2.5 px-2 text-right space-x-1.5">
        <button
          onClick={() => onSave(product, Number(price), Number(stock))}
          className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Kaydet</span>
        </button>
        <button
          onClick={() => onDelete(product)}
          className="inline-flex items-center p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </td>
    </tr>
  );
}
