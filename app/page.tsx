"use client";

import React, { useEffect, useState, useMemo } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Package,
  ShoppingBag,
  RefreshCw,
  BarChart3,
  Upload,
  Copy,
  Check,
  X,
  ArrowLeft,
  AlertTriangle,
  Barcode,
  Image as ImageIcon,
  FileSpreadsheet,
  Truck,
  Lock,
  LogOut,
} from "lucide-react";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseKey);

const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "2026";
const ADMIN_AUTH_KEY = "pasajdanal_admin_unlocked_v1";

interface AdminProduct {
  id: string | number;
  masterSku?: string;
  title: string;
  barcode: string;
  price: number;
  comparePrice?: number;
  stock: number;
  image_url: string;
  category: string;
  description: string;
}

type OrderStatus = "Hazırlanıyor" | "Kargolandı" | "Teslim Edildi" | "İptal";

interface StoreOrder {
  id: string | number;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  shipping_address: string;
  payment_method: string;
  total_amount: number;
  status?: OrderStatus | string;
  tracking_code?: string;
  items: any[];
  created_at?: string;
}

interface StoreSubscription {
  id: string | number;
  subscription_code: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  interval_days: number;
  next_delivery_date: string;
  status: string;
  recurring_total: number;
  items: any[];
}

interface DemandLog {
  id: string | number;
  event_type: string;
  query_text: string;
  matched_count: number;
  created_at?: string;
}

interface BulkParsedItem {
  barcode: string;
  title: string;
  category: string;
  price: number;
  stock: number;
  image_url: string;
}

export default function AdminDashboard() {
  // Yönetici Şifre Kilidi
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const [activeTab, setActiveTab] = useState<
    "products" | "orders" | "subscriptions" | "demand"
  >("products");

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [subscriptions, setSubscriptions] = useState<StoreSubscription[]>([]);
  const [demandLogs, setDemandLogs] = useState<DemandLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Tümü");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("Tümü");
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string | number, string>
  >({});
  const [updatingOrderId, setUpdatingOrderId] = useState<
    string | number | null
  >(null);
  const [copiedBarcode, setCopiedBarcode] = useState<string | null>(null);

  // Ürün Ekleme / Düzenleme Modalı
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Toplu Barkod / Ürün İçe Aktarma Modalı
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [bulkRawText, setBulkRawText] = useState("");
  const [bulkImporting, setBulkImporting] = useState(false);

  // Form Alanları
  const [formTitle, setFormTitle] = useState("");
  const [formBarcode, setFormBarcode] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formComparePrice, setFormComparePrice] = useState("");
  const [formStock, setFormStock] = useState("10");
  const [formImageUrl, setFormImageUrl] = useState("");
  const [formDescription, setFormDescription] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const unlocked = window.sessionStorage.getItem(ADMIN_AUTH_KEY) === "true";
      if (unlocked) {
        setIsAuthenticated(true);
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData();
    }
  }, [isAuthenticated]);

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      window.sessionStorage.setItem(ADMIN_AUTH_KEY, "true");
      setIsAuthenticated(true);
      setPinError("");
    } else {
      setPinError("Hatalı yönetici şifresi. Tekrar deneyin.");
    }
  };

  const handleAdminLogout = () => {
    window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    setIsAuthenticated(false);
    setPinInput("");
  };

  async function fetchAllData() {
    setLoading(true);
    await Promise.all([
      fetchProducts(),
      fetchOrders(),
      fetchSubscriptions(),
      fetchDemandLogs(),
    ]);
    setLoading(false);
  }

  async function fetchProducts() {
    const { data, error } = await supabase
      .from("master_products")
      .select("*")
      .limit(1000);

    if (!error && data) {
      const normalized: AdminProduct[] = data.map((row: any, idx: number) => {
        const rawPrice = Number(
          row.sale_price ?? row.price ?? row.cost_price ?? 0
        );
        const rawCompare = Number(
          row.compare_at_price ?? row.market_price ?? row.list_price ?? 0
        );
        const rawStock = Number(
          row.stock ?? row.stock_quantity ?? row.quantity ?? 0
        );
        const rawCat = (row.category || row.category_name || "").trim();
        const rawBarcode = (
          row.barcode ||
          row.generated_barcode ||
          row.master_sku ||
          ""
        ).trim();
        const rawSku = row.master_sku
          ? String(row.master_sku).trim()
          : undefined;

        return {
          id: row.id ?? rawSku ?? rawBarcode ?? idx,
          masterSku: rawSku,
          title: (
            row.product_name ||
            row.new_title ||
            row.title ||
            "İsimsiz Ürün"
          ).trim(),
          barcode: rawBarcode,
          price: isNaN(rawPrice) ? 0 : rawPrice,
          comparePrice: rawCompare > rawPrice ? rawCompare : undefined,
          stock: isNaN(rawStock) ? 0 : rawStock,
          image_url: (
            row.image_url ||
            row.main_image ||
            row.image ||
            ""
          ).trim(),
          category:
            rawCat && rawCat.toUpperCase() !== "NULL"
              ? rawCat
              : "Öne Çıkanlar",
          description: (row.description || "").trim(),
        };
      });
      setProducts(normalized);
    }
  }

  async function fetchOrders() {
    const { data, error } = await supabase
      .from("store_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (!error && data) {
      setOrders(data);
      const drafts: Record<string | number, string> = {};
      data.forEach((o: StoreOrder) => {
        if (o.tracking_code) drafts[o.id] = o.tracking_code;
      });
      setTrackingDrafts((prev) => ({ ...drafts, ...prev }));
    }
  }

  async function handleUpdateOrderStatus(
    order: StoreOrder,
    nextStatus: OrderStatus
  ) {
    setUpdatingOrderId(order.id);
    const trackingCode = (
      trackingDrafts[order.id] ??
      order.tracking_code ??
      ""
    ).trim();

    const updatePayload: Record<string, any> = {
      status: nextStatus,
    };
    if (trackingCode) {
      updatePayload.tracking_code = trackingCode;
    }

    const { error } = await supabase
      .from("store_orders")
      .update(updatePayload)
      .eq("id", order.id);

    setUpdatingOrderId(null);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: nextStatus,
                tracking_code: trackingCode || o.tracking_code,
              }
            : o
        )
      );
    } else {
      alert(
        "Sipariş durumu güncellenemedi (" +
          error.message +
          "). store_orders tablosunda 'status' ve 'tracking_code' sütunlarının bulunduğundan emin olun."
      );
    }
  }

  async function fetchSubscriptions() {
    const { data, error } = await supabase
      .from("store_subscriptions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (!error && data) {
      setSubscriptions(data);
    }
  }

  async function fetchDemandLogs() {
    try {
      const { data, error } = await supabase
        .from("store_demand_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (!error && data) {
        setDemandLogs(data);
      }
    } catch {
      // Tablo yoksa sessiz geç
    }
  }

  const parsedBulkItems = useMemo<BulkParsedItem[]>(() => {
    const lines = bulkRawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const results: BulkParsedItem[] = [];
    for (const line of lines) {
      const lower = line.toLowerCase();
      if (
        lower.startsWith("barkod") &&
        (lower.includes("ürün") ||
          lower.includes("urun") ||
          lower.includes("ad"))
      ) {
        continue;
      }

      const sep = line.includes("\t")
        ? "\t"
        : line.includes(";")
        ? ";"
        : line.includes("|")
        ? "|"
        : ",";

      const cols = line.split(sep).map((c) => c.trim());
      if (cols.length < 2) continue;

      const barcode = cols[0] || "";
      const title = cols[1] || "";
      const category = cols[2] || "Genel";
      const price = Number((cols[3] || "0").replace(",", "."));
      const stock = Number(cols[4] || "10");
      const image_url = cols[5] || "";

      if (!title) continue;
      results.push({
        barcode,
        title,
        category,
        price: isNaN(price) ? 0 : price,
        stock: isNaN(stock) ? 0 : stock,
        image_url,
      });
    }
    return results;
  }, [bulkRawText]);

  const handleBulkCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setBulkRawText(reader.result);
      }
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  async function handleBulkImport() {
    if (parsedBulkItems.length === 0) return;
    setBulkImporting(true);
    try {
      const rows = parsedBulkItems.map((item) => ({
        master_sku:
          item.barcode ||
          `SKU-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        product_name: item.title,
        barcode: item.barcode,
        category: item.category,
        sale_price: item.price,
        stock_quantity: item.stock,
        image_url: item.image_url,
      }));

      const { error } = await supabase.from("master_products").insert(rows);
      if (error) {
        alert("Toplu aktarım hatası: " + error.message);
      } else {
        setBulkRawText("");
        setIsBulkOpen(false);
        await fetchProducts();
      }
    } finally {
      setBulkImporting(false);
    }
  }

  const openNewProductModal = () => {
    setEditingProduct(null);
    setFormTitle("");
    setFormBarcode("");
    setFormCategory("Genel");
    setFormPrice("");
    setFormComparePrice("");
    setFormStock("25");
    setFormImageUrl("");
    setFormDescription("");
    setIsModalOpen(true);
  };

  const openEditProductModal = (prod: AdminProduct) => {
    setEditingProduct(prod);
    setFormTitle(prod.title);
    setFormBarcode(prod.barcode);
    setFormCategory(prod.category);
    setFormPrice(String(prod.price || ""));
    setFormComparePrice(prod.comparePrice ? String(prod.comparePrice) : "");
    setFormStock(String(prod.stock ?? 0));
    setFormImageUrl(prod.image_url);
    setFormDescription(prod.description);
    setIsModalOpen(true);
  };

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const safeName = `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;
      const filePath = `products/${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from("product-images")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadErr) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setFormImageUrl(reader.result);
          }
        };
        reader.readAsDataURL(file);
        alert(
          "Storage yükleme uyarısı (" +
            uploadErr.message +
            "). Görsel önizlemeye alındı; Supabase'de 'product-images' bucket'ını public açarsanız doğrudan URL kaydedilir."
        );
      } else {
        const { data: publicData } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);
        if (publicData?.publicUrl) {
          setFormImageUrl(publicData.publicUrl);
        }
      }
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!formTitle.trim()) return;

    setSaving(true);
    const numericPrice = Number(String(formPrice).replace(",", ".")) || 0;
    const numericStock = Number(formStock) || 0;
    const cleanBarcode = formBarcode.trim();

    const payload: Record<string, any> = {
      product_name: formTitle.trim(),
      barcode: cleanBarcode,
      category: formCategory.trim() || "Öne Çıkanlar",
      sale_price: numericPrice,
      stock_quantity: numericStock,
      image_url: formImageUrl.trim(),
    };

    try {
      if (editingProduct) {
        const matchCol = editingProduct.masterSku
          ? "master_sku"
          : editingProduct.barcode
          ? "barcode"
          : "master_sku";
        const matchVal = editingProduct.masterSku || editingProduct.barcode;

        if (!matchVal) {
          alert(
            "Bu kayıt için master_sku veya barkod değeri bulunamadı; güncelleme yapılamıyor."
          );
          return;
        }

        const { error } = await supabase
          .from("master_products")
          .update(payload)
          .eq(matchCol, matchVal);

        if (error) {
          alert("Güncelleme hatası: " + error.message);
        } else {
          setIsModalOpen(false);
          await fetchProducts();
        }
      } else {
        const insertPayload = {
          ...payload,
          master_sku:
            cleanBarcode ||
            `SKU-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        };

        const { error } = await supabase
          .from("master_products")
          .insert([insertPayload]);

        if (error) {
          alert("Ekleme hatası: " + error.message);
        } else {
          setIsModalOpen(false);
          await fetchProducts();
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(prod: AdminProduct) {
    if (!confirm(`"${prod.title}" ürününü silmek istediğinize emin misiniz?`))
      return;

    const matchCol = prod.masterSku
      ? "master_sku"
      : prod.barcode
      ? "barcode"
      : "master_sku";
    const matchVal = prod.masterSku || prod.barcode;

    if (!matchVal) {
      alert("Bu kayıt için master_sku veya barkod bulunamadı.");
      return;
    }

    const { error } = await supabase
      .from("master_products")
      .delete()
      .eq(matchCol, matchVal);

    if (!error) {
      setProducts((prev) =>
        prev.filter((p) => (p.masterSku || p.barcode) !== matchVal)
      );
    } else {
      alert("Silme hatası: " + error.message);
    }
  }

  const copyBarcode = (code: string) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedBarcode(code);
    setTimeout(() => setCopiedBarcode(null), 1800);
  };

  const categories = useMemo(() => {
    const set = new Set<string>(["Tümü"]);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat =
        categoryFilter === "Tümü" || p.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, categoryFilter, searchTerm]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === "Tümü") return orders;
    return orders.filter(
      (o) => (o.status || "Hazırlanıyor") === orderStatusFilter
    );
  }, [orders, orderStatusFilter]);

  const stats = useMemo(() => {
    const totalStock = products.reduce((s, p) => s + (p.stock || 0), 0);
    const lowStockCount = products.filter((p) => p.stock <= 5).length;
    const totalRevenue = orders.reduce(
      (s, o) => s + (Number(o.total_amount) || 0),
      0
    );
    const activeSubs = subscriptions.filter(
      (sub) => sub.status === "active"
    ).length;

    return {
      productCount: products.length,
      totalStock,
      lowStockCount,
      orderCount: orders.length,
      totalRevenue,
      activeSubs,
    };
  }, [products, orders, subscriptions]);

  const getOrderBadgeStyle = (status?: string) => {
    switch (status || "Hazırlanıyor") {
      case "Kargolandı":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "Teslim Edildi":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "İptal":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-amber-50 text-amber-800 border-amber-200";
    }
  };

  // Kilitli Giriş Ekranı
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form
          onSubmit={handleAdminLogin}
          className="w-full max-w-sm bg-slate-900 border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0057FF] flex items-center justify-center">
              <Lock className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                PASAJDANAL LLC (USA) • YETKİLİ GİRİŞİ
              </p>
              <h1 className="text-base font-black">Yönetim Paneli Kilidi</h1>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Mağaza yönetimine erişmek için yönetici şifresini girin.
          </p>

          <div>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Yönetici Şifresi / PIN"
              autoFocus
              className="w-full bg-slate-950 border border-white/15 focus:border-[#0057FF] rounded-xl px-3.5 py-2.5 text-sm outline-none"
            />
            {pinError && (
              <p className="text-xs font-semibold text-rose-400 mt-1.5">
                {pinError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="flex-1 text-center bg-white/10 hover:bg-white/15 text-slate-200 font-bold py-2.5 rounded-xl text-xs transition"
            >
              Mağazaya Dön
            </a>
            <button
              type="submit"
              className="flex-1 bg-[#0057FF] hover:bg-blue-600 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              Giriş Yap
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased">
      {/* Üst Bar */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white bg-white/10 px-3 py-1.5 rounded-full transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Mağazaya Dön</span>
            </a>
            <div className="h-5 w-px bg-white/15 hidden sm:block" />
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#0057FF] flex items-center justify-center font-black text-sm">
                P
              </div>
              <span className="font-black tracking-tight text-sm sm:text-base">
                PASAJDANAL • YÖNETİM PANELİ
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAllData}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition"
              title="Verileri Yenile"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            <button
              onClick={() => setIsBulkOpen(true)}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline">Toplu Barkod / Ürün</span>
            </button>
            <button
              onClick={openNewProductModal}
              className="bg-[#0057FF] hover:bg-blue-600 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Yeni Ürün Ekle</span>
            </button>
            <button
              onClick={handleAdminLogout}
              className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-600 text-rose-200 hover:text-white transition"
              title="Kilitle / Çıkış Yap"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Özet Metrik Kartları */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Toplam Ürün</p>
            <p className="text-2xl font-black text-slate-950 mt-1">
              {stats.productCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Toplam Stok:{" "}
              <strong className="text-slate-800">{stats.totalStock}</strong>{" "}
              adet
              {stats.lowStockCount > 0 && (
                <span className="text-amber-600 font-bold ml-1.5">
                  ({stats.lowStockCount} kritik)
                </span>
              )}
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">
              Toplam Sipariş
            </p>
            <p className="text-2xl font-black text-slate-950 mt-1">
              {stats.orderCount}
            </p>
            <p className="text-[11px] text-emerald-600 font-bold mt-1">
              Ciro:{" "}
              {stats.totalRevenue.toLocaleString("tr-TR", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              ₺
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">
              Aktif Abonelik
            </p>
            <p className="text-2xl font-black text-[#0057FF] mt-1">
              {stats.activeSubs}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              %12 indirimli düzenli gönderim
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">
              Müşteri Talep Kaydı
            </p>
            <p className="text-2xl font-black text-slate-950 mt-1">
              {demandLogs.length}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Arama, filtre & asistan etkileşimi
            </p>
          </div>
        </div>

        {/* Sekme Navigasyonu */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {[
            { id: "products", label: "Ürünler & Barkodlar", icon: Package },
            { id: "orders", label: "Siparişler", icon: ShoppingBag },
            { id: "subscriptions", label: "Abonelikler", icon: RefreshCw },
            { id: "demand", label: "Talep Analizi", icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
                  active
                    ? "bg-slate-950 text-white shadow-xs"
                    : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/70"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* SEKME 1: ÜRÜNLER & BARKODLAR */}
        {activeTab === "products" && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Ürün adı, barkod veya kategori ile ara..."
                  className="w-full bg-slate-100 focus:bg-white border border-transparent focus:border-[#0057FF] rounded-xl pl-10 pr-4 py-2 text-sm outline-none transition"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-[#0057FF]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
                Ürünler yükleniyor...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm font-bold text-slate-800">
                  Gösterilecek ürün bulunamadı.
                </p>
                <button
                  onClick={openNewProductModal}
                  className="bg-[#0057FF] text-white text-xs font-bold px-4 py-2 rounded-xl"
                >
                  İlk Ürünü Ekle
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-4">Görsel</th>
                        <th className="py-3.5 px-4">Ürün Adı & Kategori</th>
                        <th className="py-3.5 px-4">Barkod</th>
                        <th className="py-3.5 px-4">Fiyat</th>
                        <th className="py-3.5 px-4">Stok</th>
                        <th className="py-3.5 px-4 text-right">İşlemler</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {filteredProducts.map((prod) => (
                        <tr
                          key={prod.id}
                          className="hover:bg-blue-50/30 transition"
                        >
                          <td className="py-3 px-4">
                            <div className="w-14 h-14 rounded-xl bg-white border border-slate-200/80 p-1 flex items-center justify-center overflow-hidden">
                              {prod.image_url ? (
                                <img
                                  src={prod.image_url}
                                  alt={prod.title}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <ImageIcon className="w-5 h-5 text-slate-300" />
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4 max-w-xs">
                            <p className="font-bold text-slate-900 line-clamp-2">
                              {prod.title}
                            </p>
                            <span className="inline-block mt-1 text-[10px] font-bold bg-blue-50 text-[#0057FF] px-2 py-0.5 rounded-md">
                              {prod.category}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {prod.barcode ? (
                              <div className="inline-flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-lg font-mono text-xs text-slate-800">
                                <Barcode className="w-3.5 h-3.5 text-slate-500" />
                                <span>{prod.barcode}</span>
                                <button
                                  type="button"
                                  onClick={() => copyBarcode(prod.barcode)}
                                  title="Barkodu Kopyala"
                                  className="text-slate-500 hover:text-[#0057FF] ml-0.5"
                                >
                                  {copiedBarcode === prod.barcode ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400 italic">
                                Barkod yok
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-black text-slate-900 whitespace-nowrap">
                            {prod.price.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ₺
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                                prod.stock <= 0
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : prod.stock <= 5
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              }`}
                            >
                              {prod.stock <= 5 && (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                              {prod.stock} adet
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => openEditProductModal(prod)}
                                className="p-2 rounded-xl bg-slate-100 hover:bg-[#0057FF] text-slate-700 hover:text-white transition"
                                title="Düzenle"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(prod)}
                                className="p-2 rounded-xl bg-slate-100 hover:bg-rose-600 text-slate-700 hover:text-white transition"
                                title="Sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SEKME 2: SİPARİŞLER & DURUM GÜNCELLEME */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  "Tümü",
                  "Hazırlanıyor",
                  "Kargolandı",
                  "Teslim Edildi",
                  "İptal",
                ].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      orderStatusFilter === st
                        ? "bg-[#0057FF] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Gösterilen: {filteredOrders.length} sipariş
              </span>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
              {filteredOrders.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Bu filtreye uygun sipariş bulunmuyor.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredOrders.map((ord) => {
                    const currentStatus = (ord.status ||
                      "Hazırlanıyor") as OrderStatus;
                    const isBusy = updatingOrderId === ord.id;

                    return (
                      <div
                        key={ord.id}
                        className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-black bg-blue-50 text-[#0057FF] px-2.5 py-0.5 rounded-md">
                              {ord.order_number}
                            </span>
                            <span
                              className={`text-[11px] font-black border px-2.5 py-0.5 rounded-full ${getOrderBadgeStyle(
                                currentStatus
                              )}`}
                            >
                              {currentStatus}
                            </span>
                            <span className="font-bold text-sm text-slate-900">
                              {ord.customer_name}
                            </span>
                            <span className="text-xs text-slate-500">
                              • {ord.city}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Tel: {ord.customer_phone} • Adres:{" "}
                            {ord.shipping_address}
                          </p>
                          {ord.tracking_code && (
                            <p className="text-xs font-mono font-bold text-sky-700">
                              Kargo Takip: {ord.tracking_code}
                            </p>
                          )}
                          {Array.isArray(ord.items) && ord.items.length > 0 && (
                            <p className="text-xs text-slate-700 font-medium pt-0.5">
                              Ürünler:{" "}
                              {ord.items
                                .map(
                                  (it: any) =>
                                    `${it.title} (x${it.quantity}${
                                      it.barcode
                                        ? ` • Barkod: ${it.barcode}`
                                        : ""
                                    })`
                                )
                                .join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                          <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5">
                            <Truck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <input
                              value={
                                trackingDrafts[ord.id] ?? ord.tracking_code ?? ""
                              }
                              onChange={(e) =>
                                setTrackingDrafts((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              placeholder="Kargo takip no"
                              className="bg-transparent text-xs font-mono w-32 outline-none text-slate-800"
                            />
                          </div>

                          <select
                            disabled={isBusy}
                            value={currentStatus}
                            onChange={(e) =>
                              handleUpdateOrderStatus(
                                ord,
                                e.target.value as OrderStatus
                              )
                            }
                            className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-[#0057FF]"
                          >
                            <option value="Hazırlanıyor">Hazırlanıyor</option>
                            <option value="Kargolandı">Kargolandı</option>
                            <option value="Teslim Edildi">Teslim Edildi</option>
                            <option value="İptal">İptal</option>
                          </select>

                          <div className="text-right min-w-[95px]">
                            <p className="text-base font-black text-slate-950">
                              {Number(ord.total_amount || 0).toLocaleString(
                                "tr-TR",
                                {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                }
                              )}{" "}
                              ₺
                            </p>
                            <span className="text-[11px] font-semibold text-slate-500">
                              {ord.payment_method === "havale_eft"
                                ? "Havale / EFT"
                                : "Kapıda Ödeme"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SEKME 3: ABONELİKLER */}
        {activeTab === "subscriptions" && (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
            {subscriptions.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Henüz düzenli gönderim aboneliği bulunmuyor.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {subscriptions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-md">
                          {sub.subscription_code}
                        </span>
                        <span className="font-bold text-sm text-slate-900">
                          {sub.customer_name}
                        </span>
                        <span className="text-xs text-slate-500">
                          • Her {sub.interval_days} günde bir
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Sonraki Teslimat:{" "}
                        <strong className="text-slate-800">
                          {sub.next_delivery_date}
                        </strong>{" "}
                        • {sub.city} ({sub.customer_phone})
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-black text-[#0057FF]">
                        {Number(sub.recurring_total || 0).toLocaleString(
                          "tr-TR",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}{" "}
                        ₺ / dönem
                      </p>
                      <span className="text-[11px] font-bold uppercase text-emerald-600">
                        {sub.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SEKME 4: TALEP ANALİZİ */}
        {activeTab === "demand" && (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
            {demandLogs.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Henüz talep analizi kaydı oluşmadı. Mağazada arama, kategori
                filtreleme veya Kadir ile sohbet yapıldığında burada listelenir.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                {demandLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 px-5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[10px] font-black uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md shrink-0">
                        {log.event_type}
                      </span>
                      <span className="font-semibold text-slate-900 truncate">
                        {log.query_text}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">
                      Eşleşme: <strong>{log.matched_count}</strong>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* TOPLU BARKOD / ÜRÜN İÇE AKTARMA MODALI */}
      {isBulkOpen && (
        <div
          onClick={() => setIsBulkOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <div>
                  <h2 className="text-lg font-black text-slate-950">
                    Toplu Barkod & Ürün İçe Aktarımı
                  </h2>
                  <p className="text-xs text-slate-500">
                    Her satıra:{" "}
                    <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                      Barkod | Ürün Adı | Kategori | Fiyat | Stok | Görsel URL
                    </code>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsBulkOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1.5 bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-[#0057FF] border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold transition">
                <Upload className="w-3.5 h-3.5" />
                <span>CSV / TXT Dosyası Seç</span>
                <input
                  type="file"
                  accept=".csv,.txt,.tsv"
                  onChange={handleBulkCsvFile}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  setBulkRawText(
                    `8690001112223 | ENA LAB C Vitamini Serum 30 ml | Kişisel Bakım | 349.00 | 40 | https://example.com/serum.jpg\n8690001112224 | Madam Cosmo Tırnak Bakım Serumu 10 ml | Kozmetik | 199.00 | 30 | `
                  )
                }
                className="text-xs font-bold text-[#0057FF] hover:underline"
              >
                Örnek Satırları Doldur
              </button>
            </div>

            <textarea
              rows={6}
              value={bulkRawText}
              onChange={(e) => setBulkRawText(e.target.value)}
              placeholder={
                "8691234567890 | Örnek Ürün Adı | Kategori | 299.90 | 20 | https://..."
              }
              className="w-full border border-slate-200 rounded-2xl p-3.5 text-xs font-mono focus:border-[#0057FF] outline-none"
            />

            {parsedBulkItems.length > 0 && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-2">
                <p className="text-xs font-black text-slate-800">
                  Aktarıma Hazır {parsedBulkItems.length} Ürün Önizlemesi:
                </p>
                <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/70 text-xs">
                  {parsedBulkItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="py-1.5 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono text-slate-600">
                        {item.barcode || "BARKOD-YOK"}
                      </span>
                      <span className="font-bold text-slate-900 truncate flex-1">
                        {item.title}
                      </span>
                      <span className="text-slate-600">{item.category}</span>
                      <span className="font-black text-[#0057FF]">
                        {item.price.toFixed(2)} ₺
                      </span>
                      <span className="text-slate-600">{item.stock} adet</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsBulkOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={bulkImporting || parsedBulkItems.length === 0}
                onClick={handleBulkImport}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition shadow-sm"
              >
                {bulkImporting
                  ? "Aktarılıyor..."
                  : `${parsedBulkItems.length} Ürünü Sisteme Aktar`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ÜRÜN EKLEME / DÜZENLEME MODALI */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <h2 className="text-lg font-black text-slate-950">
                {editingProduct ? "Ürünü Düzenle" : "Yeni Ürün Ekle"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ürün Adı *
                </label>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Örn: ENA LAB C Vitamini Serum 30 ml"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#0057FF] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Barkod / SKU
                  </label>
                  <input
                    value={formBarcode}
                    onChange={(e) => setFormBarcode(e.target.value)}
                    placeholder="Örn: 8690000000001"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:border-[#0057FF] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <input
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="Örn: Kişisel Bakım"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#0057FF] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Satış Fiyatı (₺) *
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="299.00"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#0057FF] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Liste Fiyatı (₺)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formComparePrice}
                    onChange={(e) => setFormComparePrice(e.target.value)}
                    placeholder="349.00"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#0057FF] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stok Adedi *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#0057FF] outline-none"
                  />
                </div>
              </div>

              {/* Ürün Görseli (Dosya Yükleme + URL + Önizleme) */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Ürün Görseli
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 bg-white hover:bg-blue-50 text-[#0057FF] border border-blue-200 px-3 py-1.5 rounded-xl text-xs font-bold transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingImage ? "Yükleniyor..." : "Cihazdan Görsel Seç"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="https://... görsel bağlantısı veya sağ üstten dosya yükleyin"
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:border-[#0057FF] outline-none"
                />

                {formImageUrl && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={formImageUrl}
                      alt="Önizleme"
                      className="w-16 h-16 object-contain bg-white border border-slate-200 rounded-xl p-1"
                    />
                    <span className="text-[11px] text-emerald-700 font-semibold">
                      Görsel önizlemesi hazır
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ürün Açıklaması
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Ürün özellikleri, kullanım talimatı veya öne çıkan detaylar..."
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:border-[#0057FF] outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition shadow-sm"
                >
                  {saving
                    ? "Kaydediliyor..."
                    : editingProduct
                    ? "Değişiklikleri Kaydet"
                    : "Ürünü Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
