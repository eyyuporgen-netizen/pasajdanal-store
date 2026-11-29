"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ShoppingBag,
  Search,
  Sparkles,
  CheckCircle2,
  X,
  Plus,
  Minus,
  MessageCircle,
  Send,
  Package,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
  CreditCard,
  Layers,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Tag,
  Camera,
  Gift,
  Check,
  Activity,
  RefreshCw,
  Box,
  Smartphone,
  Wand2,
  ShieldCheck,
} from "lucide-react";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseKey);

interface Product {
  id: string | number;
  title: string;
  barcode: string;
  price: number;
  comparePrice?: number;
  stock: number;
  image_url: string;
  category: string;
  description: string;
}

interface CartItem {
  product: Product;
  quantity: number;
  isSubscription?: boolean;
  intervalDays?: number;
}

interface PulseNotification {
  title: string;
  subtitle: string;
  imageUrl?: string;
  badge: string;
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

  // 3. Faz: 15 Saniyelik Hızlı İhtiyaç Sihirbazı
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardGoal, setWizardGoal] = useState<string>("Tümü");
  const [wizardBudget, setWizardBudget] = useState<
    "all" | "under500" | "500to1500" | "over1500"
  >("all");
  const [wizardPrefersSub, setWizardPrefersSub] = useState<boolean>(false);

  // 2. Faz: Çıkış Niyeti (Exit-Intent) Kadir Akıllı Teklif Penceresi
  const [isExitOfferOpen, setIsExitOfferOpen] = useState(false);
  const exitOfferShownRef = useRef(false);

  // 3D Hologram & Piramit Modu
  const [isHologramMode, setIsHologramMode] = useState(false);
  const [hologramPyramidMode, setHologramPyramidMode] = useState(false);
  const [holoTilt, setHoloTilt] = useState({ x: 0, y: 0 });

  // Abonelik Sistemi
  const [purchaseMode, setPurchaseMode] = useState<"once" | "subscribe">("once");
  const [subIntervalDays, setSubIntervalDays] = useState<number>(30);

  // Akıllı Paket Oluşturucu
  const [isBundleOpen, setIsBundleOpen] = useState(false);
  const [bundleSelection, setBundleSelection] = useState<Product[]>([]);

  // Canlı Mağaza Nabzı
  const [pulseNotice, setPulseNotice] = useState<PulseNotification | null>(null);
  const [pulseDismissed, setPulseDismissed] = useState(false);

  // Kadir Görsel & İhtiyaç Eşleştirici
  const [aiMatchedIds, setAiMatchedIds] = useState<string[] | null>(null);
  const [aiMatchLabel, setAiMatchLabel] = useState<string>(
    "Kadir'in Sizin İçin Seçtikleri"
  );
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  // İndirim & Fırsat Masası
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [discountCode, setDiscountCode] = useState<string | null>(null);
  const offeredProductsRef = useRef<Set<string | number>>(new Set());

  // Sipariş Formu
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("kapida_odeme");
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);
  const [subSuccess, setSubSuccess] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Kadir Asistan
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const [chatMessages, setChatMessages] = useState<
    { role: "bot" | "user"; text: string; imagePreview?: string }[]
  >([
    {
      role: "bot",
      text: "Merhaba, ben Kadir! PASAJDANAL canlı müşteri danışmanınızım. Ürünleri 3D Hologram projeksiyonuyla inceleyebilir, 15 saniyelik ihtiyaç sihirbazıyla size en uygun ürünü bulabilir veya düzenli gönderimde %12 indirim kazanabilirsiniz.",
    },
  ]);

  const logDemandEvent = async (
    eventType: string,
    queryText: string,
    matchedCount = 0
  ) => {
    const clean = queryText.trim();
    if (!clean) return;
    try {
      await supabase.from("store_demand_logs").insert([
        {
          event_type: eventType,
          query_text: clean.slice(0, 200),
          matched_count: matchedCount,
        },
      ]);
    } catch {
      // Log tablosu yoksa sessizce geç
    }
  };

  useEffect(() => {
    fetchProducts();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isThinking]);

  useEffect(() => {
    if (selectedProduct) {
      setPurchaseMode("once");
      setSubIntervalDays(30);
      setIsHologramMode(false);
      setHologramPyramidMode(false);
      setHoloTilt({ x: 0, y: 0 });
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleMouseLeave = (e: MouseEvent) => {
      if (
        e.clientY <= 8 &&
        cart.length > 0 &&
        !exitOfferShownRef.current &&
        !isCheckoutOpen
      ) {
        exitOfferShownRef.current = true;
        setIsExitOfferOpen(true);
        logDemandEvent(
          "exit_intent",
          `Sepet kurtarma teklifi (${cart.length} kalem)`,
          cart.length
        );
      }
    };

    document.addEventListener("mouseleave", handleMouseLeave);
    return () => document.removeEventListener("mouseleave", handleMouseLeave);
  }, [cart.length, isCheckoutOpen]);

  useEffect(() => {
    if (products.length === 0 || pulseDismissed) return;

    let recentOrders: any[] = [];

    const loadRecentOrders = async () => {
      const { data } = await supabase
        .from("store_orders")
        .select("city, items, created_at")
        .order("created_at", { ascending: false })
        .limit(8);
      if (data && data.length > 0) {
        recentOrders = data;
      }
    };

    loadRecentOrders();

    const channel = supabase
      .channel("live-store-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "store_orders" },
        (payload: any) => {
          const newOrder = payload.new;
          const firstItem = Array.isArray(newOrder?.items)
            ? newOrder.items[0]
            : null;
          const matchedProd = products.find(
            (p) => String(p.id) === String(firstItem?.id)
          );

          setPulseNotice({
            badge: "CANLI SİPARİŞ",
            title: `${newOrder?.city || "Türkiye"} bölgesinden yeni sipariş`,
            subtitle:
              firstItem?.title ||
              matchedProd?.title ||
              "PASAJDANAL seçkin ürünü az önce sipariş edildi",
            imageUrl: matchedProd?.image_url || products[0]?.image_url,
          });
          setTimeout(() => setPulseNotice(null), 6500);
        }
      )
      .subscribe();

    let pointer = 0;
    const interval = setInterval(() => {
      if (recentOrders.length > 0) {
        const ord = recentOrders[pointer % recentOrders.length];
        const firstItem = Array.isArray(ord?.items) ? ord.items[0] : null;
        const matchedProd = products.find(
          (p) => String(p.id) === String(firstItem?.id)
        );
        setPulseNotice({
          badge: "SON SİPARİŞ",
          title: `${ord.city || "Türkiye"} şehrinden sipariş verildi`,
          subtitle: firstItem?.title || products[pointer % products.length].title,
          imageUrl:
            matchedProd?.image_url ||
            products[pointer % products.length].image_url,
        });
      } else {
        const prod = products[pointer % products.length];
        setPulseNotice({
          badge: "POPÜLER ÜRÜN",
          title: "Şu an mağazada inceleniyor",
          subtitle: prod.title,
          imageUrl: prod.image_url,
        });
      }
      pointer += 1;
      setTimeout(() => setPulseNotice(null), 6000);
    }, 18000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [products, pulseDismissed]);

  const speakText = (
    text: string,
    mood: "energetic" | "calm" | "warm" = "warm"
  ) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (!voiceEnabled) return;

    const speechFriendlyText = text
      .replace(/PASAJDANAL/gi, "Pasajdanal")
      .replace(/pasajdanal\.com/gi, "pasajdanal nokta kom")
      .replace(/₺/g, " Türk Lirası")
      .replace(/\bTL\b/g, "Türk Lirası")
      .replace(/[*#_`]/g, "");

    const utterance = new SpeechSynthesisUtterance(speechFriendlyText);
    utterance.lang = "tr-TR";

    const voices = window.speechSynthesis.getVoices();
    const trVoices = voices.filter((v) =>
      v.lang.toLowerCase().includes("tr")
    );

    const preferredMaleKeywords = [
      "ahmet",
      "tolga",
      "emre",
      "mehmet",
      "cem",
      "can",
      "male",
      "erkek",
      "man",
    ];

    const maleTrVoice =
      trVoices.find((v) =>
        preferredMaleKeywords.some((kw) => v.name.toLowerCase().includes(kw))
      ) ||
      trVoices.find(
        (v) =>
          !["emel", "yelda", "seda", "ayse", "female", "woman"].some((f) =>
            v.name.toLowerCase().includes(f)
          )
      ) ||
      trVoices[0];

    if (maleTrVoice) {
      utterance.voice = maleTrVoice;
    }

    if (mood === "energetic") {
      utterance.rate = 1.03;
      utterance.pitch = 0.85;
    } else if (mood === "calm") {
      utterance.rate = 0.96;
      utterance.pitch = 0.8;
    } else {
      utterance.rate = 1.0;
      utterance.pitch = 0.82;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (!selectedProduct) return;
    if (discountPercent > 0) return;
    if (offeredProductsRef.current.has(selectedProduct.id)) return;

    const timer = setTimeout(() => {
      offeredProductsRef.current.add(selectedProduct.id);
      setDiscountPercent(7);
      setDiscountCode("KADIR7");

      const offerMessage = `${selectedProduct.title} ürününü incelediğinizi gördüm. Tek seferlik alımda yüzde 7 Kadir Fırsatı, aylık aboneliğe geçerseniz tam yüzde 12 indirim ve ücretsiz kargo avantajınız var!`;
      setChatMessages((prev) => [
        ...prev,
        { role: "bot", text: offerMessage },
      ]);
      setIsChatOpen(true);
      speakText(offerMessage, "energetic");
    }, 15000);

    return () => clearTimeout(timer);
  }, [selectedProduct, discountPercent]);

  const toggleListening = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Tarayıcınız sesli girişi desteklemiyor. Lütfen mesajınızı yazarak gönderin."
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    window.speechSynthesis?.cancel();
    setIsSpeaking(false);

    const recognition = new SpeechRecognition();
    recognition.lang = "tr-TR";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setIsListening(false);
      if (transcript) {
        sendAssistantMessage(transcript);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64Part = dataUrl.split(",")[1];
      setIsChatOpen(true);
      sendAssistantMessage(
        "Bu görseldeki ürüne benzer mağazanızda neler var?",
        base64Part,
        file.type || "image/jpeg",
        dataUrl
      );
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const executeAssistantAction = (action: any) => {
    if (!action || !action.type) return;

    if (action.type === "ADD_TO_CART" && Array.isArray(action.productIds)) {
      action.productIds.forEach((pid: string) => {
        const found = products.find((p) => String(p.id) === String(pid));
        if (found) {
          addToCart(found, false, 30);
        }
      });
    } else if (
      action.type === "ADD_SUBSCRIPTION" &&
      Array.isArray(action.productIds)
    ) {
      const days = Number(action.intervalDays || 30);
      action.productIds.forEach((pid: string) => {
        const found = products.find((p) => String(p.id) === String(pid));
        if (found) {
          addToCart(found, true, days);
        }
      });
    } else if (action.type === "OPEN_CART") {
      setIsCartOpen(true);
    } else if (action.type === "OPEN_CHECKOUT") {
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    } else if (action.type === "APPLY_DISCOUNT") {
      const pct = Number(action.percent || 7);
      const code = action.code || "KADIR7";
      if (pct > discountPercent) {
        setDiscountPercent(pct);
        setDiscountCode(code);
      }
      if (cart.length > 0) {
        setIsCartOpen(true);
      }
    } else if (
      action.type === "FILTER_PRODUCTS" &&
      Array.isArray(action.productIds) &&
      action.productIds.length > 0
    ) {
      setAiMatchedIds(action.productIds.map(String));
      setAiMatchLabel(action.label || "Kadir'in Sizin İçin Seçtikleri");
      setSelectedCategory("Tümü");
      setSearchQuery("");
      document.getElementById("vitrin")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  async function sendAssistantMessage(
    textToSend: string,
    imageBase64?: string,
    imageMimeType?: string,
    imagePreview?: string
  ) {
    const cleanText = textToSend.trim();
    if ((!cleanText && !imageBase64) || isThinking) return;

    logDemandEvent("kadir_chat", cleanText || "Görsel arama", 1);

    const updatedHistory = [
      ...chatMessages,
      {
        role: "user" as const,
        text: cleanText || "Görsel ile ürün arıyorum",
        imagePreview,
      },
    ];
    setChatMessages(updatedHistory);
    setChatInput("");
    setIsThinking(true);

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: cleanText,
          history: updatedHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          activeProduct: selectedProduct
            ? {
                id: selectedProduct.id,
                title: selectedProduct.title,
                price: selectedProduct.price,
              }
            : null,
          imageBase64,
          imageMimeType,
        }),
      });
      const data = await res.json();
      const reply =
        data?.reply ||
        "Size memnuniyetle yardımcı olurum. Ürün adını tekrar paylaşabilir misiniz?";
      const mood = data?.mood || "warm";

      setChatMessages((prev) => [...prev, { role: "bot", text: reply }]);
      speakText(reply, mood);

      if (data?.action) {
        executeAssistantAction(data.action);
      }
    } catch {
      const fallback =
        "Şu an bağlantıda kısa bir gecikme yaşanıyor. Lütfen tekrar deneyin.";
      setChatMessages((prev) => [...prev, { role: "bot", text: fallback }]);
      speakText(fallback, "calm");
    } finally {
      setIsThinking(false);
    }
  }

  function handleChatSend(e: React.FormEvent) {
    e.preventDefault();
    sendAssistantMessage(chatInput);
  }

  async function fetchProducts() {
    setLoading(true);
    const { data, error } = await supabase
      .from("master_products")
      .select("*")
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
          const rawPrice = Number(
            row.sale_price ?? row.price ?? row.cost_price ?? 0
          );
          const rawCompare = Number(
            row.compare_at_price ?? row.market_price ?? row.list_price ?? 0
          );
          const cleanStock = Number(
            row.stock ?? row.stock_quantity ?? row.quantity ?? 0
          );
          const cleanCat = (row.category || row.category_name || "").trim();

          return {
            id: row.id ?? row.master_sku ?? idx,
            title: (
              row.product_name ||
              row.new_title ||
              row.title ||
              "PASAJDANAL Özel Ürün"
            ).trim(),
            barcode: (
              row.barcode ||
              row.generated_barcode ||
              row.master_sku ||
              ""
            ).trim(),
            price: rawPrice > 0 ? rawPrice : 0,
            comparePrice: rawCompare > rawPrice ? rawCompare : undefined,
            stock: isNaN(cleanStock) ? 0 : cleanStock,
            image_url: cleanImage,
            category:
              cleanCat && cleanCat.toUpperCase() !== "NULL"
                ? cleanCat
                : "Öne Çıkanlar",
            description: (row.description || "").trim(),
          };
        })
        .filter(
          (item) =>
            item.image_url.startsWith("http") && item.title.length > 1
        );

      setProducts(normalized);
    }
    setLoading(false);
  }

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

  const wizardRecommendations = useMemo(() => {
    return products
      .filter((p) => p.price > 0)
      .filter((p) => {
        if (wizardGoal !== "Tümü" && p.category !== wizardGoal) {
          return false;
        }
        if (wizardBudget === "under500") return p.price <= 500;
        if (wizardBudget === "500to1500")
          return p.price > 500 && p.price <= 1500;
        if (wizardBudget === "over1500") return p.price > 1500;
        return true;
      })
      .slice(0, 4);
  }, [products, wizardGoal, wizardBudget]);

  const filteredProducts = useMemo(() => {
    if (aiMatchedIds && aiMatchedIds.length > 0) {
      const matched = products.filter((p) =>
        aiMatchedIds.includes(String(p.id))
      );
      if (matched.length > 0) return matched;
    }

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
  }, [products, selectedCategory, searchQuery, sortBy, aiMatchedIds]);

  const addToCart = (
    product: Product,
    isSubscription = false,
    intervalDays = 30
  ) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.product.id === product.id &&
          Boolean(item.isSubscription) === isSubscription
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id &&
          Boolean(item.isSubscription) === isSubscription
            ? { ...item, quantity: item.quantity + 1, intervalDays }
            : item
        );
      }
      return [
        ...prev,
        { product, quantity: 1, isSubscription, intervalDays },
      ];
    });
    setIsCartOpen(true);
  };

  const toggleBundleItem = (product: Product) => {
    setBundleSelection((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.filter((p) => p.id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product];
      }
      return [...prev, product];
    });
  };

  const bundleDiscountPct =
    bundleSelection.length >= 3 ? 15 : bundleSelection.length === 2 ? 10 : 0;

  const bundleRawTotal = useMemo(
    () => bundleSelection.reduce((sum, p) => sum + p.price, 0),
    [bundleSelection]
  );

  const bundleFinalTotal = useMemo(
    () => bundleRawTotal * (1 - bundleDiscountPct / 100),
    [bundleRawTotal, bundleDiscountPct]
  );

  const applyBundleToCart = () => {
    if (bundleSelection.length < 2) return;

    setCart((prev) => {
      let next = [...prev];
      bundleSelection.forEach((prod) => {
        const idx = next.findIndex(
          (i) => i.product.id === prod.id && !i.isSubscription
        );
        if (idx > -1) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        } else {
          next.push({ product: prod, quantity: 1, isSubscription: false });
        }
      });
      return next;
    });

    if (bundleDiscountPct > discountPercent) {
      setDiscountPercent(bundleDiscountPct);
      setDiscountCode(`SET${bundleDiscountPct}`);
    }

    const msg = `Harika seçim! ${bundleSelection.length} üründen oluşan özel setinizi sepete ekledim ve yüzde ${bundleDiscountPct} Set İndiriminizi aktif ettim.`;
    setChatMessages((prev) => [...prev, { role: "bot", text: msg }]);
    speakText(msg, "energetic");

    setBundleSelection([]);
    setIsBundleOpen(false);
    setIsCartOpen(true);
  };

  const updateQty = (
    productId: string | number,
    isSub: boolean | undefined,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId &&
          Boolean(item.isSubscription) === Boolean(isSub)
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const hasSubscriptionItem = useMemo(
    () => cart.some((item) => item.isSubscription),
    [cart]
  );

  const rawCartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const unitPrice = item.isSubscription
        ? item.product.price * 0.88
        : item.product.price;
      return sum + unitPrice * item.quantity;
    }, 0);
  }, [cart]);

  // 1. Faz: Kademeli Sepet Ödülü (500 ₺ Ücretsiz Kargo, 1.000 ₺ %5 Ek Avantaj)
  const tier2Threshold = 1000;
  const effectiveDiscountPercent = useMemo(() => {
    if (discountPercent > 0) return discountPercent;
    if (rawCartSubtotal >= tier2Threshold) return 5;
    return 0;
  }, [discountPercent, rawCartSubtotal]);

  const effectiveDiscountCode = useMemo(() => {
    if (discountPercent > 0) return discountCode;
    if (rawCartSubtotal >= tier2Threshold) return "KADEMELI5";
    return null;
  }, [discountPercent, discountCode, rawCartSubtotal]);

  const discountAmount = useMemo(() => {
    if (effectiveDiscountPercent <= 0) return 0;
    const nonSubTotal = cart.reduce((sum, item) => {
      if (item.isSubscription) return sum;
      return sum + item.product.price * item.quantity;
    }, 0);
    return (nonSubTotal * effectiveDiscountPercent) / 100;
  }, [cart, effectiveDiscountPercent]);

  const cartTotal = useMemo(() => {
    return Math.max(0, rawCartSubtotal - discountAmount);
  }, [rawCartSubtotal, discountAmount]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const freeShippingThreshold = 500;
  const remainingForFreeShipping = hasSubscriptionItem
    ? 0
    : Math.max(0, freeShippingThreshold - cartTotal);
  const remainingForTier2 = Math.max(0, tier2Threshold - cartTotal);

  const checkoutUpsellProducts = useMemo(() => {
    const cartIds = new Set(cart.map((c) => String(c.product.id)));
    return products
      .filter(
        (p) => p.price > 0 && p.price <= 600 && !cartIds.has(String(p.id))
      )
      .slice(0, 2);
  }, [products, cart]);

  const formatIntervalLabel = (days?: number) => {
    if (days === 15) return "15 Günde Bir";
    if (days === 60) return "2 Ayda Bir";
    return "Ayda Bir";
  };

  const handleHologramMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 32;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -32;
    setHoloTilt({ x, y });
  };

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
        total_amount: Number(cartTotal.toFixed(2)),
        items: cart.map((c) => ({
          id: c.product.id,
          title: c.product.title,
          barcode: c.product.barcode,
          price: c.isSubscription
            ? Number((c.product.price * 0.88).toFixed(2))
            : c.product.price,
          quantity: c.quantity,
          subscription_interval: c.isSubscription ? c.intervalDays || 30 : null,
          applied_discount: c.isSubscription
            ? "ABONE12"
            : effectiveDiscountCode || null,
        })),
      },
    ]);

    const subItems = cart.filter((c) => c.isSubscription);
    let createdSubCode: string | null = null;

    if (!error && subItems.length > 0) {
      const interval = subItems[0].intervalDays || 30;
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + interval);
      const subCode = `SUB-${Date.now().toString().slice(-6)}`;
      const recurringTotal = subItems.reduce(
        (sum, s) => sum + s.product.price * 0.88 * s.quantity,
        0
      );

      const { error: subErr } = await supabase
        .from("store_subscriptions")
        .insert([
          {
            subscription_code: subCode,
            customer_name: customerName,
            customer_phone: customerPhone,
            city,
            shipping_address: address,
            interval_days: interval,
            next_delivery_date: nextDate.toISOString().split("T")[0],
            status: "active",
            recurring_total: Number(recurringTotal.toFixed(2)),
            items: subItems.map((s) => ({
              id: s.product.id,
              title: s.product.title,
              barcode: s.product.barcode,
              subscribed_price: Number((s.product.price * 0.88).toFixed(2)),
              quantity: s.quantity,
            })),
          },
        ]);

      if (!subErr) {
        createdSubCode = subCode;
      }
    }

    setSubmittingOrder(false);
    if (!error) {
      setOrderSuccess(orderNumber);
      setSubSuccess(createdSubCode);
      setCart([]);
      setDiscountPercent(0);
      setDiscountCode(null);
      setIsCheckoutOpen(false);
    } else {
      alert("Sipariş oluşturulurken bir hata oluştu: " + error.message);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased selection:bg-[#0057FF] selection:text-white">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      <div className="bg-slate-950 text-slate-200 text-[11px] sm:text-xs py-2.5 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium tracking-wide">
            PASAJDANAL RESMİ ONLINE MAĞAZASI • DOĞRUDAN MARKADAN GÜVENLİ ALIŞVERİŞ
          </span>
          <div className="hidden md:flex items-center gap-6 text-slate-400">
            <span>Düzenli Gönderimde %12 İndirim + Ücretsiz Kargo</span>
            <span>•</span>
            <span>Aynı Gün Hızlı Gönderim</span>
            <span>•</span>
            <a href="/admin" className="hover:text-white transition">
              Mağaza Yönetimi
            </a>
          </div>
        </div>
      </div>

      {effectiveDiscountPercent > 0 && effectiveDiscountCode && (
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs py-2 px-4 shadow-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 font-bold">
            <Tag className="w-3.5 h-3.5" />
            <span>
              Özel Fırsat Aktif: Tek seferlik ürünlerde %{effectiveDiscountPercent} İndirim ({effectiveDiscountCode}) Uygulanıyor!
            </span>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3 sm:gap-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setSelectedCategory("Tümü");
              setSearchQuery("");
              setAiMatchedIds(null);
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

          <div className="flex-1 max-w-2xl relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setAiMatchedIds(null);
                setSearchQuery(val);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchQuery.trim()) {
                  const matchCount = products.filter((p) =>
                    p.title.toLowerCase().includes(searchQuery.toLowerCase())
                  ).length;
                  logDemandEvent("search", searchQuery, matchCount);
                }
              }}
              placeholder="Ürün, kategori ara veya sağdaki kamera ile fotoğraf yükle..."
              className="w-full bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-slate-900 placeholder-slate-400 rounded-full py-2.5 pl-11 pr-20 text-sm border border-transparent focus:border-[#0057FF] focus:ring-4 focus:ring-blue-500/10 transition outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-11 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Fotoğraf Yükleyerek Ürün Bul"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white hover:bg-[#0057FF] text-slate-600 hover:text-white border border-slate-200 flex items-center justify-center transition shadow-2xs"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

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

        {categoryStats.length > 1 && (
          <nav className="border-t border-slate-100 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 overflow-x-auto py-2.5">
              {categoryStats.map((cat) => {
                const active = !aiMatchedIds && selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    onClick={() => {
                      setAiMatchedIds(null);
                      setSelectedCategory(cat.name);
                      logDemandEvent("category_filter", cat.name, cat.count);
                    }}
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
                  {subSuccess ? ` • Abonelik Kodu: ${subSuccess}` : ""}
                </p>
                <p className="text-xs sm:text-sm text-emerald-200 mt-0.5">
                  {subSuccess
                    ? "İlk paketiniz bugün hazırlanıyor; sonraki gönderimleriniz seçtiğiniz periyotta %12 indirimli olarak otomatik planlandı."
                    : "Siparişiniz hazırlık aşamasına alındı. Kargo çıkışı yapıldığında SMS ile bilgilendirileceksiniz."}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setOrderSuccess(null);
                setSubSuccess(null);
              }}
              className="p-1.5 hover:bg-white/10 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {selectedCategory === "Tümü" && !searchQuery && !aiMatchedIds && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-[#051937] to-[#0057FF] text-white p-8 sm:p-12 lg:p-16 shadow-xl">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide uppercase mb-5">
                <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                <span>3D Hologram İnceleme & Akıllı Abonelik Sistemi</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.1]">
                Seçkin Ürünler, Aracısız Doğrudan{" "}
                <span className="text-blue-300">PASAJDANAL</span> Güvencesiyle.
              </h1>
              <p className="text-slate-300 text-sm sm:text-base mt-4 leading-relaxed max-w-xl">
                Ürünleri 3D Hologram sahnesinde detaylıca inceleyin; 15 saniyelik ihtiyaç sihirbazıyla size en uygun ürünü bulun veya aylık abonelikle %12 indirim kazanın.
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
                  onClick={() => setIsWizardOpen(true)}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-5 py-3.5 rounded-full text-sm transition inline-flex items-center gap-2 shadow-md"
                >
                  <Wand2 className="w-4 h-4" />
                  <span>Kararsızım, Bana Seç</span>
                </button>
                <button
                  onClick={() => setIsBundleOpen(true)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-5 py-3.5 rounded-full text-sm transition inline-flex items-center gap-2 shadow-md"
                >
                  <Gift className="w-4 h-4" />
                  <span>Kendi Setini Yap & Kazan</span>
                </button>
                <button
                  onClick={() => imageInputRef.current?.click()}
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-5 py-3.5 rounded-full text-sm transition inline-flex items-center gap-2"
                >
                  <Camera className="w-4 h-4 text-blue-300" />
                  <span>Fotoğrafla Bul</span>
                </button>
              </div>
            </div>

            <div className="absolute -right-24 -bottom-24 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute right-16 top-10 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                Abone Ol %12 Kazan
              </p>
              <p className="text-[11px] text-slate-500">
                Düzenli gönderimde sabit indirim
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                3D Hologram Görünüm
              </p>
              <p className="text-[11px] text-slate-500">
                İnteraktif ürün projeksiyonu
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/70 rounded-2xl p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-bold text-slate-900">
                Kolay İade & İptal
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

      {products.length >= 2 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="bg-gradient-to-r from-slate-900 via-[#082254] to-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md border border-blue-900/40">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
                <Gift className="w-6 h-6 text-emerald-300" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full">
                    SET AVANTAJI
                  </span>
                  <span className="text-xs text-blue-200 font-semibold">
                    2 Ürüne %10 • 3 Ürüne %15 İndirim
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black mt-1">
                  Akıllı Paket Oluşturucu: Kendi Setini Seç, Anında Kazan
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsWizardOpen(true)}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold px-4 py-2.5 rounded-full text-xs transition flex items-center gap-1.5"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>15 Sn Sihirbaz</span>
              </button>
              <button
                onClick={() => setIsBundleOpen(true)}
                className="bg-white hover:bg-emerald-50 text-slate-950 font-extrabold px-5 py-2.5 rounded-full text-xs sm:text-sm transition flex items-center gap-2 shadow-sm"
              >
                <span>Setimi Oluştur</span>
                <ArrowRight className="w-4 h-4 text-[#0057FF]" />
              </button>
            </div>
          </div>
        </section>
      )}

      <section
        id="vitrin"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0057FF]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#0057FF]">
                {aiMatchedIds
                  ? "AKILLI GÖRSEL & İHTİYAÇ EŞLEŞMESİ"
                  : "PASAJDANAL KATALOG"}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              <h2 className="text-xl sm:text-2xl font-black text-slate-950">
                {aiMatchedIds
                  ? aiMatchLabel
                  : selectedCategory === "Tümü"
                  ? "Tüm Ürünler"
                  : selectedCategory}{" "}
                <span className="text-sm font-medium text-slate-400">
                  ({filteredProducts.length} ürün)
                </span>
              </h2>
              {aiMatchedIds && (
                <button
                  onClick={() => setAiMatchedIds(null)}
                  className="text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 px-3 py-1 rounded-full transition"
                >
                  Tüm Vitrini Göster
                </button>
              )}
            </div>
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
                ? "Henüz Görselli Ürün Bulunmuyor"
                : "Aramanıza Uygun Ürün Bulunamadı"}
            </h3>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              {products.length === 0
                ? "Admin panelinden doğrudan resim bağlantısı (https://...jpg/png) içeren ürün ekleyebilirsiniz."
                : "Farklı bir anahtar kelime deneyebilir veya tüm kategorilere geri dönebilirsiniz."}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <a
                href="/admin"
                className="bg-[#0057FF] hover:bg-blue-700 text-white font-bold px-5 py-2.5 rounded-full text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Admin Panelinden Ürün Ekle</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const savingsAmount =
                product.comparePrice && product.comparePrice > product.price
                  ? product.comparePrice - product.price
                  : 0;
              const savingsPct =
                savingsAmount > 0 && product.comparePrice
                  ? Math.round((savingsAmount / product.comparePrice) * 100)
                  : 0;

              return (
                <article
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:shadow-xl hover:border-blue-200 transition-all duration-300 group"
                >
                  <div>
                    <div className="relative aspect-square bg-white p-4 sm:p-6 flex items-center justify-center overflow-hidden border-b border-slate-100">
                      <img
                        src={product.image_url}
                        alt={product.title}
                        onClick={() => setSelectedProduct(product)}
                        className="w-full h-full object-contain cursor-pointer group-hover:scale-105 transition-transform duration-500"
                      />

                      <button
                        onClick={() => {
                          setSelectedProduct(product);
                          setTimeout(() => setIsHologramMode(true), 20);
                        }}
                        title="3D Hologram Modunda Aç"
                        className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-950/90 text-cyan-300 hover:bg-[#0057FF] hover:text-white text-[10px] font-bold flex items-center gap-1 opacity-90 group-hover:opacity-100 transition shadow-xs"
                      >
                        <Box className="w-3 h-3" />
                        <span>3D Holo</span>
                      </button>

                      {savingsPct > 0 ? (
                        <span className="absolute top-3 left-3 bg-emerald-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-2xs">
                          %{savingsPct} AVANTAJ
                        </span>
                      ) : null}

                      {outOfStock ? (
                        <span className="absolute bottom-3 left-3 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          Stok Yenileniyor (Ön Sipariş)
                        </span>
                      ) : (
                        <span className="absolute bottom-3 left-3 bg-blue-50 text-[#0057FF] border border-blue-200/80 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          Abonelikte %12 İndirim
                        </span>
                      )}
                    </div>

                    <div className="p-4 pb-2">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#0057FF] bg-blue-50/80 px-2.5 py-0.5 rounded-md">
                          {product.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span>Resmi Mağaza</span>
                        </span>
                      </div>
                      <h3
                        onClick={() => setSelectedProduct(product)}
                        className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 min-h-[2.5rem] cursor-pointer hover:text-[#0057FF] transition-colors leading-snug"
                      >
                        {product.title}
                      </h3>
                    </div>
                  </div>

                  <div className="p-4 pt-2">
                    <div className="flex items-baseline justify-between mb-1">
                      <div>
                        {product.comparePrice &&
                        product.comparePrice > product.price ? (
                          <span className="block text-[11px] line-through text-slate-400">
                            {product.comparePrice.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ₺
                          </span>
                        ) : null}
                        <span className="text-lg sm:text-xl font-black text-slate-950 tracking-tight">
                          {product.price > 0
                            ? `${product.price.toLocaleString("tr-TR", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })} ₺`
                            : "Fiyat Güncelleniyor"}
                        </span>
                      </div>
                      {outOfStock ? (
                        <span className="text-[11px] text-amber-600 font-semibold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          Ön Sipariş
                        </span>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Stokta ({product.stock})
                        </span>
                      )}
                    </div>

                    {savingsAmount > 0 && (
                      <p className="text-[10px] font-bold text-emerald-700 mb-2.5">
                        Aracısız doğrudan alımda {savingsAmount.toFixed(2)} ₺ net kazanç
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-1.5 mt-2">
                      <button
                        onClick={() =>
                          product.price > 0
                            ? addToCart(product, false, 30)
                            : setSelectedProduct(product)
                        }
                        className="w-full bg-slate-950 hover:bg-[#0057FF] text-white font-bold py-2.5 rounded-xl text-xs transition-colors flex items-center justify-center gap-2"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>
                          {outOfStock ? "Ön Sipariş Ver" : "Sepete Ekle"}
                        </span>
                      </button>
                      {product.price > 0 && (
                        <button
                          onClick={() => setSelectedProduct(product)}
                          className="w-full bg-blue-50 hover:bg-blue-100 text-[#0057FF] font-bold py-2 rounded-xl text-[11px] transition-colors flex items-center justify-center gap-1.5"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>
                            Abone Ol:{" "}
                            {(product.price * 0.88).toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ₺ / ay
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* 2. Faz: Çıkış Niyeti (Exit-Intent) Kadir Akıllı Teklif Penceresi */}
      {isExitOfferOpen && cart.length > 0 && (
        <div
          onClick={() => setIsExitOfferOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="bg-gradient-to-r from-slate-950 via-[#071D49] to-[#0057FF] text-white p-6 relative">
              <button
                onClick={() => setIsExitOfferOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10 absolute top-4 right-4"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3" />
                <span>KADİR SEPET KURTARMA FIRSATI</span>
              </span>
              <h2 className="text-xl font-black mt-2.5">
                Sepetinizi Yarım Bırakmayın!
              </h2>
              <p className="text-xs text-blue-100 mt-1.5 leading-relaxed">
                Sepetinizdeki {cartCount} ürün için size özel{" "}
                <strong className="text-white">%10 ek indirim</strong> (`KADIR10`) tanımladım. İsterseniz tek tıkla uygulayıp avantajlı toplamla devam edebilirsiniz.
              </p>
            </div>

            <div className="p-6 space-y-3">
              <button
                onClick={() => {
                  if (10 > discountPercent) {
                    setDiscountPercent(10);
                    setDiscountCode("KADIR10");
                  }
                  setIsExitOfferOpen(false);
                  setIsCartOpen(true);
                  const msg =
                    "Harika karar! Sepetinize yüzde 10 Kadir Kurtarma İndirimini uyguladım, şimdi avantajlı fiyatla tamamlayabilirsiniz.";
                  setChatMessages((prev) => [
                    ...prev,
                    { role: "bot", text: msg },
                  ]);
                  speakText(msg, "energetic");
                }}
                className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-extrabold py-3.5 rounded-xl text-sm transition shadow-md flex items-center justify-center gap-2"
              >
                <Tag className="w-4 h-4" />
                <span>%10 İndirimi Uygula & Sepete Dön</span>
              </button>

              <button
                onClick={() => setIsExitOfferOpen(false)}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition"
              >
                Şimdilik Teşekkürler, Göz Atmaya Devam Et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Faz: 15 Saniyelik Hızlı İhtiyaç Sihirbazı Modalı */}
      {isWizardOpen && (
        <div
          onClick={() => setIsWizardOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-slate-950 via-[#071D49] to-[#0057FF] text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <Wand2 className="w-5 h-5 text-amber-300" />
                <div>
                  <h2 className="text-base sm:text-lg font-black">
                    15 Saniyelik Hızlı İhtiyaç Sihirbazı
                  </h2>
                  <p className="text-[11px] text-blue-100">
                    İhtiyacınızı ve bütçenizi seçin, size en uygun ürünleri anında listeleyelim.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsWizardOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 border-b border-slate-100 bg-slate-50 space-y-4">
              <div>
                <p className="text-xs font-black text-slate-800 mb-2">
                  1. Hangi Kategori / İhtiyaç Alanı?
                </p>
                <div className="flex flex-wrap gap-2">
                  {categoryStats.slice(0, 6).map((cat) => (
                    <button
                      key={cat.name}
                      onClick={() => setWizardGoal(cat.name)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                        wizardGoal === cat.name
                          ? "bg-[#0057FF] text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-700 hover:border-blue-300"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-black text-slate-800 mb-2">
                    2. Bütçe Aralığınız
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "all", label: "Tümü" },
                      { id: "under500", label: "500 ₺ ve Altı" },
                      { id: "500to1500", label: "500 ₺ – 1.500 ₺" },
                      { id: "over1500", label: "1.500 ₺ Üzeri" },
                    ].map((b) => (
                      <button
                        key={b.id}
                        onClick={() => setWizardBudget(b.id as any)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                          wizardBudget === b.id
                            ? "bg-slate-950 text-white"
                            : "bg-white border border-slate-200 text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wizardPrefersSub}
                    onChange={(e) => setWizardPrefersSub(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>%12 Abonelik İndirimi ile Ekle</span>
                </label>
              </div>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {wizardRecommendations.length === 0 ? (
                <div className="col-span-2 text-center py-8 text-xs text-slate-500">
                  Bu kriterlere uyan ürün bulunamadı. Bütçe veya kategori seçimini genişletebilirsiniz.
                </div>
              ) : (
                wizardRecommendations.map((prod) => {
                  const displayPrice = wizardPrefersSub
                    ? prod.price * 0.88
                    : prod.price;
                  return (
                    <div
                      key={prod.id}
                      className="border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3.5 bg-white hover:border-blue-300 transition"
                    >
                      <img
                        src={prod.image_url}
                        alt={prod.title}
                        className="w-16 h-16 object-contain bg-white border border-slate-100 rounded-xl p-1 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 line-clamp-2">
                          {prod.title}
                        </p>
                        <p className="text-sm font-black text-[#0057FF] mt-1">
                          {displayPrice.toFixed(2)} ₺
                        </p>
                        <button
                          onClick={() => {
                            addToCart(prod, wizardPrefersSub, 30);
                            setIsWizardOpen(false);
                          }}
                          className="mt-2 bg-slate-950 hover:bg-[#0057FF] text-white text-[11px] font-bold px-3.5 py-1.5 rounded-lg transition"
                        >
                          {wizardPrefersSub
                            ? "Abone Olarak Ekle"
                            : "Sepete Ekle"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {isBundleOpen && (
        <div
          onClick={() => setIsBundleOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-4 bg-slate-950 text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <Gift className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="text-base sm:text-lg font-black">
                    Akıllı Paket Oluşturucu • Kendi Setini Yap & Kazan
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    2 ürün seçin %10 indirim, 3 ürün seçin %15 süper set indirimi kazanın!
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsBundleOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-blue-50/70 border-b border-blue-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {[0, 1, 2].map((slotIdx) => {
                  const item = bundleSelection[slotIdx];
                  return (
                    <div
                      key={slotIdx}
                      className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center relative bg-white ${
                        item
                          ? "border-[#0057FF]"
                          : "border-dashed border-slate-300 text-slate-400"
                      }`}
                    >
                      {item ? (
                        <>
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="w-12 h-12 object-contain"
                          />
                          <button
                            onClick={() => toggleBundleItem(item)}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] font-bold">
                          {slotIdx + 1}. Ürün
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="text-center sm:text-right">
                {bundleSelection.length < 2 ? (
                  <p className="text-xs font-bold text-slate-600">
                    İndirim kazanmak için en az 2 ürün seçin ({bundleSelection.length}/3)
                  </p>
                ) : (
                  <div>
                    <div className="flex items-center justify-center sm:justify-end gap-2">
                      <span className="text-xs line-through text-slate-400">
                        {bundleRawTotal.toFixed(2)} ₺
                      </span>
                      <span className="text-xl font-black text-emerald-600">
                        {bundleFinalTotal.toFixed(2)} ₺
                      </span>
                      <span className="text-[10px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                        %{bundleDiscountPct} İNDİRİM
                      </span>
                    </div>
                    <button
                      onClick={applyBundleToCart}
                      className="mt-2 bg-[#0057FF] hover:bg-blue-700 text-white font-bold px-5 py-2 rounded-full text-xs transition shadow-sm"
                    >
                      Özel Seti Sepete Ekle
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 bg-slate-50">
              {products
                .filter((p) => p.price > 0)
                .map((prod) => {
                  const isSelected = bundleSelection.some(
                    (p) => p.id === prod.id
                  );
                  return (
                    <div
                      key={prod.id}
                      onClick={() => toggleBundleItem(prod)}
                      className={`cursor-pointer rounded-2xl border p-3 bg-white transition flex flex-col justify-between ${
                        isSelected
                          ? "border-[#0057FF] ring-2 ring-[#0057FF]/20"
                          : "border-slate-200 hover:border-blue-300"
                      }`}
                    >
                      <div>
                        <div className="relative aspect-square bg-white rounded-xl p-2 flex items-center justify-center mb-2">
                          <img
                            src={prod.image_url}
                            alt={prod.title}
                            className="max-h-24 object-contain"
                          />
                          {isSelected && (
                            <div className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0057FF] text-white flex items-center justify-center">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-900 line-clamp-2">
                          {prod.title}
                        </p>
                      </div>
                      <p className="text-sm font-black text-[#0057FF] mt-2">
                        {prod.price.toFixed(2)} ₺
                      </p>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0057FF] bg-blue-50 px-3 py-1 rounded-full">
                  {selectedProduct.category}
                </span>
                <button
                  onClick={() => {
                    setIsHologramMode(!isHologramMode);
                    setHologramPyramidMode(false);
                  }}
                  className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 transition ${
                    isHologramMode
                      ? "bg-slate-950 text-cyan-300 shadow-sm"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>
                    {isHologramMode ? "Stüdyo Görünümü" : "3D Hologram Modu"}
                  </span>
                </button>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8">
              {isHologramMode ? (
                <div
                  onMouseMove={handleHologramMove}
                  onMouseLeave={() => setHoloTilt({ x: 0, y: 0 })}
                  className="relative rounded-2xl overflow-hidden aspect-square bg-gradient-to-b from-[#020817] via-[#061838] to-[#020817] border border-cyan-500/40 flex flex-col items-center justify-center p-5 select-none shadow-inner"
                  style={{ perspective: "900px" }}
                >
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-20">
                    <span className="text-[10px] font-black tracking-widest uppercase text-cyan-300 bg-cyan-950/80 border border-cyan-400/30 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                      HOLO-PROJEKSİYON
                    </span>
                    <button
                      onClick={() =>
                        setHologramPyramidMode(!hologramPyramidMode)
                      }
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 transition ${
                        hologramPyramidMode
                          ? "bg-cyan-400 text-slate-950 border-cyan-300"
                          : "bg-slate-900/80 text-cyan-200 border-cyan-500/30 hover:bg-cyan-950"
                      }`}
                    >
                      <Smartphone className="w-3 h-3" />
                      <span>
                        {hologramPyramidMode ? "Tekil 3D" : "4 Yönlü Piramit"}
                      </span>
                    </button>
                  </div>

                  <div
                    className="absolute inset-0 opacity-20 pointer-events-none"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, rgba(34,211,238,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.25) 1px, transparent 1px)",
                      backgroundSize: "24px 24px",
                    }}
                  />

                  {hologramPyramidMode ? (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <div className="w-3 h-3 rounded-full bg-cyan-400/80 shadow-[0_0_15px_#22d3ee]" />
                      <img
                        src={selectedProduct.image_url}
                        alt="Hologram Üst"
                        className="w-20 h-20 object-contain absolute top-8 drop-shadow-[0_0_14px_rgba(34,211,238,0.85)] brightness-110"
                      />
                      <img
                        src={selectedProduct.image_url}
                        alt="Hologram Alt"
                        className="w-20 h-20 object-contain absolute bottom-8 rotate-180 drop-shadow-[0_0_14px_rgba(34,211,238,0.85)] brightness-110"
                      />
                      <img
                        src={selectedProduct.image_url}
                        alt="Hologram Sol"
                        className="w-20 h-20 object-contain absolute left-6 -rotate-90 drop-shadow-[0_0_14px_rgba(34,211,238,0.85)] brightness-110"
                      />
                      <img
                        src={selectedProduct.image_url}
                        alt="Hologram Sağ"
                        className="w-20 h-20 object-contain absolute right-6 rotate-90 drop-shadow-[0_0_14px_rgba(34,211,238,0.85)] brightness-110"
                      />
                    </div>
                  ) : (
                    <>
                      <div
                        className="relative z-10 transition-transform duration-150 ease-out flex items-center justify-center"
                        style={{
                          transform: `rotateX(${holoTilt.y}deg) rotateY(${holoTilt.x}deg) translateZ(20px)`,
                        }}
                      >
                        <img
                          src={selectedProduct.image_url}
                          alt={selectedProduct.title}
                          className="max-h-56 w-auto object-contain rounded-xl drop-shadow-[0_0_25px_rgba(34,211,238,0.75)] brightness-110 contrast-110 animate-pulse"
                          style={{ animationDuration: "3.5s" }}
                        />
                        <div
                          className="absolute inset-0 pointer-events-none rounded-xl opacity-45"
                          style={{
                            backgroundImage:
                              "repeating-linear-gradient(0deg, rgba(34,211,238,0.35) 0px, rgba(34,211,238,0.35) 1px, transparent 1px, transparent 4px)",
                          }}
                        />
                      </div>

                      <div className="absolute bottom-6 flex flex-col items-center pointer-events-none">
                        <div className="w-40 h-10 bg-gradient-to-t from-cyan-400/35 to-transparent blur-md rounded-full" />
                        <div className="w-44 h-4 rounded-[100%] border-2 border-cyan-400/80 shadow-[0_0_24px_#22d3ee] bg-cyan-500/20" />
                        <span className="text-[10px] text-cyan-300/80 mt-2 tracking-wider">
                          3D döndürmek için imleci hareket ettirin
                        </span>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div className="relative bg-white border border-slate-100 rounded-2xl p-6 flex items-center justify-center aspect-square group">
                  <img
                    src={selectedProduct.image_url}
                    alt={selectedProduct.title}
                    className="max-h-72 w-full object-contain"
                  />
                  <button
                    onClick={() => setIsHologramMode(true)}
                    className="absolute bottom-3 right-3 bg-slate-950/90 hover:bg-[#0057FF] text-cyan-300 hover:text-white text-[11px] font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-md transition"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Hologram Olarak Gör</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col justify-between">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-950 leading-snug">
                    {selectedProduct.title}
                  </h2>

                  <div className="mt-2.5 inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-full text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      PASAJDANAL Resmi Mağaza Güvencesi • Aracısız Doğrudan Gönderim
                    </span>
                  </div>

                  {selectedProduct.barcode && (
                    <p className="text-xs text-slate-400 mt-2 font-mono">
                      Ürün Kodu: {selectedProduct.barcode}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-slate-600 mt-3 leading-relaxed">
                    {selectedProduct.description ||
                      `${selectedProduct.title} — PASAJDANAL kalite kontrol standartlarından geçirilmiş olup orijinal ambalajında, adınıza faturalı olarak teslim edilir.`}
                  </p>

                  {selectedProduct.price > 0 && (
                    <div className="mt-5 space-y-2.5">
                      <div
                        onClick={() => setPurchaseMode("subscribe")}
                        className={`cursor-pointer rounded-2xl border-2 p-3.5 transition ${
                          purchaseMode === "subscribe"
                            ? "border-[#0057FF] bg-blue-50/50"
                            : "border-slate-200 hover:border-blue-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                purchaseMode === "subscribe"
                                  ? "border-[#0057FF]"
                                  : "border-slate-400"
                              }`}
                            >
                              {purchaseMode === "subscribe" && (
                                <span className="w-2 h-2 rounded-full bg-[#0057FF]" />
                              )}
                            </div>
                            <span className="text-xs sm:text-sm font-black text-slate-950">
                              Abone Ol & Düzenli Gönderim
                            </span>
                            <span className="text-[10px] font-black bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                              %12 İNDİRİM
                            </span>
                          </div>
                          <span className="text-base font-black text-[#0057FF]">
                            {(selectedProduct.price * 0.88).toLocaleString(
                              "tr-TR",
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              }
                            )}{" "}
                            ₺
                          </span>
                        </div>

                        {purchaseMode === "subscribe" && (
                          <div className="mt-3 pt-2.5 border-t border-blue-100 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-slate-600">
                                Gönderim Sıklığı:
                              </span>
                              <select
                                value={subIntervalDays}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) =>
                                  setSubIntervalDays(Number(e.target.value))
                                }
                                className="bg-white border border-blue-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 outline-none"
                              >
                                <option value={15}>15 Günde Bir</option>
                                <option value={30}>Ayda Bir (Önerilen)</option>
                                <option value={60}>2 Ayda Bir</option>
                              </select>
                            </div>
                            <p className="text-[11px] text-emerald-700 font-semibold">
                              • Her gönderimde ücretsiz kargo + istediğiniz zaman tek tıkla iptal.
                            </p>
                          </div>
                        )}
                      </div>

                      <div
                        onClick={() => setPurchaseMode("once")}
                        className={`cursor-pointer rounded-2xl border-2 p-3.5 transition ${
                          purchaseMode === "once"
                            ? "border-slate-900 bg-slate-50"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                purchaseMode === "once"
                                  ? "border-slate-900"
                                  : "border-slate-400"
                              }`}
                            >
                              {purchaseMode === "once" && (
                                <span className="w-2 h-2 rounded-full bg-slate-900" />
                              )}
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-slate-800">
                              Tek Seferlik Satın Alım
                            </span>
                          </div>
                          <span className="text-base font-black text-slate-900">
                            {(
                              selectedProduct.price *
                              (1 - effectiveDiscountPercent / 100)
                            ).toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ₺
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  {selectedProduct.price > 0 ? (
                    <button
                      onClick={() => {
                        addToCart(
                          selectedProduct,
                          purchaseMode === "subscribe",
                          subIntervalDays
                        );
                        setSelectedProduct(null);
                      }}
                      className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-md"
                    >
                      {purchaseMode === "subscribe" ? (
                        <>
                          <RefreshCw className="w-4 h-4" />
                          <span>
                            Aboneliği Başlat (
                            {formatIntervalLabel(subIntervalDays)})
                          </span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          <span>
                            {selectedProduct.stock <= 0
                              ? "Ön Sipariş Olarak Sepete Ekle"
                              : "Sepete Ekle"}
                          </span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        const prodTitle = selectedProduct.title;
                        setSelectedProduct(null);
                        setIsChatOpen(true);
                        sendAssistantMessage(
                          `${prodTitle} ürününün stok ve fiyat bilgisini alabilir miyim?`
                        );
                      }}
                      className="w-full bg-slate-950 hover:bg-[#0057FF] text-white font-bold py-3.5 rounded-xl text-sm transition flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Kadir&apos;den Stok & Fiyat Bilgisi Al</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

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

              {/* 1. Faz: Kademeli Canlı Sepet Ödül Barı */}
              {cart.length > 0 && (
                <div className="mt-4 bg-blue-50/80 border border-blue-100 rounded-xl p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-slate-800">
                    {remainingForFreeShipping === 0 ? (
                      <span className="text-emerald-700 font-bold">
                        {hasSubscriptionItem
                          ? "Abonelik Ayrıcalığı: Tüm gönderimlerinizde Ücretsiz Kargo!"
                          : "1. Kademe Tamamlandı: Ücretsiz Kargo Kazandınız!"}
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
                  <div className="w-full h-2 bg-blue-200/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0057FF] to-emerald-500 transition-all duration-300"
                      style={{
                        width: `${
                          hasSubscriptionItem
                            ? 100
                            : Math.min(100, (cartTotal / tier2Threshold) * 100)
                        }%`,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                    <span>
                      {remainingForTier2 === 0
                        ? "2. Kademe Aktif: %5 Ek Sepet Avantajı!"
                        : `2. Kademe (%5 Ek İndirim) için ${remainingForTier2.toFixed(
                            2
                          )} ₺`}
                    </span>
                    <span className="text-[#0057FF]">500 ₺ / 1.000 ₺</span>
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
                <div className="space-y-3 mt-4 max-h-[46vh] overflow-y-auto pr-1">
                  {cart.map((item, idx) => {
                    const effectivePrice = item.isSubscription
                      ? item.product.price * 0.88
                      : item.product.price;
                    return (
                      <div
                        key={`${item.product.id}-${idx}`}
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
                          {item.isSubscription && (
                            <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <RefreshCw className="w-2.5 h-2.5" />
                              {formatIntervalLabel(item.intervalDays)} (%12 İndirim)
                            </span>
                          )}
                          <p className="text-sm font-black text-[#0057FF] mt-1">
                            {(effectivePrice * item.quantity).toLocaleString(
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
                            onClick={() =>
                              updateQty(
                                item.product.id,
                                item.isSubscription,
                                -1
                              )
                            }
                            className="p-1 hover:bg-white rounded-lg transition"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQty(item.product.id, item.isSubscription, 1)
                            }
                            className="p-1 hover:bg-white rounded-lg transition"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                {effectiveDiscountPercent > 0 && discountAmount > 0 && (
                  <div className="flex justify-between items-center text-xs font-bold text-emerald-600">
                    <span>
                      Sepet Avantajı ({effectiveDiscountCode} • %
                      {effectiveDiscountPercent})
                    </span>
                    <span>
                      -
                      {discountAmount.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      ₺
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-1 pb-2">
                  <span className="font-semibold text-slate-700 text-sm">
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
                  {hasSubscriptionItem
                    ? "Aboneliği & Siparişi Onayla"
                    : "Güvenli Siparişi Tamamla"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl max-h-[92vh] overflow-y-auto">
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

              {/* 1. Faz: Kasa Önü Ek Ürünler (Checkout Upsell) */}
              {checkoutUpsellProducts.length > 0 && (
                <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-3.5 space-y-2.5">
                  <p className="text-xs font-black text-slate-900">
                    Kargoya Tek Tıkla Ekleyebileceğiniz Tamamlayıcı Ürünler
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {checkoutUpsellProducts.map((upsell) => (
                      <div
                        key={upsell.id}
                        className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center gap-2.5"
                      >
                        <img
                          src={upsell.image_url}
                          alt={upsell.title}
                          className="w-11 h-11 object-contain rounded-lg border border-slate-100 p-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold text-slate-900 truncate">
                            {upsell.title}
                          </p>
                          <p className="text-xs font-black text-[#0057FF]">
                            {upsell.price.toFixed(2)} ₺
                          </p>
                          <button
                            type="button"
                            onClick={() => addToCart(upsell, false, 30)}
                            className="mt-1 text-[10px] font-bold bg-slate-950 hover:bg-[#0057FF] text-white px-2.5 py-1 rounded-md transition"
                          >
                            + Ekle
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200/70 p-4 rounded-2xl space-y-1">
                {hasSubscriptionItem && (
                  <p className="text-xs font-bold text-emerald-700">
                    • Seçili ürünleriniz için %12 indirimli düzenli gönderim aboneliği oluşturulacaktır.
                  </p>
                )}
                <div className="flex justify-between items-center font-bold text-sm pt-1">
                  <span className="text-slate-600">Ödenecek Toplam:</span>
                  <span className="text-xl font-black text-[#0057FF]">
                    {cartTotal.toLocaleString("tr-TR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{" "}
                    ₺
                  </span>
                </div>
              </div>
              <button
                disabled={submittingOrder}
                type="submit"
                className="w-full bg-[#0057FF] hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl text-sm transition shadow-md"
              >
                {submittingOrder ? "İşleminiz Tamamlanıyor..." : "Siparişi Onayla"}
              </button>
            </form>
          </div>
        </div>
      )}

      {pulseNotice && !pulseDismissed && (
        <div className="fixed bottom-5 left-5 z-30 max-w-xs sm:max-w-sm bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-3 flex items-center gap-3">
          {pulseNotice.imageUrl && (
            <img
              src={pulseNotice.imageUrl}
              alt={pulseNotice.subtitle}
              className="w-12 h-12 rounded-xl object-contain bg-white border border-slate-100 p-1 shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                {pulseNotice.badge}
              </span>
            </div>
            <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
              {pulseNotice.title}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {pulseNotice.subtitle}
            </p>
          </div>
          <button
            onClick={() => {
              setPulseDismissed(true);
              setPulseNotice(null);
            }}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="fixed bottom-5 right-5 z-40">
        {isChatOpen ? (
          <div className="bg-white border border-slate-200 shadow-2xl rounded-3xl w-[340px] sm:w-[390px] overflow-hidden">
            <div className="relative bg-gradient-to-b from-slate-900 via-[#071D49] to-slate-950 text-white p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] font-bold tracking-wider uppercase text-blue-200">
                    CANLI GÖRÜNTÜLÜ & SESLİ DANIŞMAN
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      const next = !voiceEnabled;
                      setVoiceEnabled(next);
                      if (!next) {
                        window.speechSynthesis?.cancel();
                        setIsSpeaking(false);
                      }
                    }}
                    title={voiceEnabled ? "Sesi Kapat" : "Sesi Aç"}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition"
                  >
                    {voiceEnabled ? (
                      <Volume2 className="w-4 h-4 text-blue-300" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  <button
                    onClick={() => {
                      window.speechSynthesis?.cancel();
                      setIsSpeaking(false);
                      setIsChatOpen(false);
                    }}
                    className="p-1.5 hover:bg-white/10 rounded-lg transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center py-2">
                <div className="relative">
                  {isSpeaking && (
                    <>
                      <span className="absolute -inset-2 rounded-full border-2 border-blue-400/60 animate-ping" />
                      <span className="absolute -inset-1 rounded-full border-2 border-emerald-400/70 animate-pulse" />
                    </>
                  )}
                  <div
                    className={`w-24 h-24 rounded-full overflow-hidden border-2 shadow-xl bg-slate-800 flex items-center justify-center transition-transform duration-300 ${
                      isSpeaking
                        ? "border-emerald-400 scale-105"
                        : isListening
                        ? "border-rose-400 scale-105"
                        : "border-blue-400/60"
                    }`}
                  >
                    {!avatarImgError ? (
                      <img
                        src="/kadir-avatar.png"
                        alt="Kadir - PASAJDANAL Danışman"
                        onError={() => setAvatarImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#0057FF] to-indigo-900 flex flex-col items-center justify-center text-white">
                        <span className="text-2xl font-black">K</span>
                        <span className="text-[9px] tracking-widest uppercase opacity-80">
                          PASAJDANAL
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <p className="font-bold text-sm mt-2.5">
                  Kadir • Satış & Ürün Danışmanı
                </p>

                <div className="h-5 flex items-center justify-center mt-1">
                  {isListening ? (
                    <span className="text-[11px] font-semibold text-rose-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                      Sizi dinliyorum, konuşabilirsiniz...
                    </span>
                  ) : isSpeaking ? (
                    <div className="flex items-center gap-1">
                      <span className="w-1 h-3 bg-emerald-400 rounded-full animate-bounce" />
                      <span className="w-1 h-4 bg-blue-300 rounded-full animate-bounce [animation-delay:120ms]" />
                      <span className="w-1 h-2.5 bg-emerald-400 rounded-full animate-bounce [animation-delay:240ms]" />
                      <span className="w-1 h-4 bg-blue-300 rounded-full animate-bounce [animation-delay:360ms]" />
                      <span className="text-[11px] text-emerald-300 ml-1.5 font-medium">
                        Konuşuyor...
                      </span>
                    </div>
                  ) : isThinking ? (
                    <span className="text-[11px] text-blue-200 animate-pulse">
                      Katalog ve stok bilgileri kontrol ediliyor...
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-300">
                      Fotoğraf yükleyin, mikrofona basın veya yazın
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-3.5 h-52 overflow-y-auto space-y-2.5 bg-slate-50 text-xs">
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#0057FF] text-white ml-auto"
                      : "bg-white border border-slate-200/80 text-slate-800 shadow-2xs"
                  }`}
                >
                  {m.imagePreview && (
                    <img
                      src={m.imagePreview}
                      alt="Yüklenen görsel"
                      className="w-full max-h-32 object-cover rounded-xl mb-2 border border-white/20"
                    />
                  )}
                  {m.text}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <form
              onSubmit={handleChatSend}
              className="p-2.5 border-t border-slate-100 bg-white flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                title="Görsel Yükleyerek Ara"
                className="p-2.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0057FF] transition shrink-0"
              >
                <Camera className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleListening}
                title="Sesli Konuş"
                className={`p-2.5 rounded-full transition shrink-0 ${
                  isListening
                    ? "bg-rose-600 text-white animate-pulse"
                    : "bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0057FF]"
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={
                  isListening ? "Dinleniyor..." : "Mesajınızı yazın..."
                }
                className="flex-1 min-w-0 text-xs px-3 py-2.5 bg-slate-100 rounded-full focus:bg-white focus:ring-2 focus:ring-[#0057FF]/20 outline-none"
              />

              <button
                type="submit"
                disabled={isThinking}
                className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white p-2.5 rounded-full transition shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        ) : (
          <button
            onClick={() => {
              setIsChatOpen(true);
              speakText(chatMessages[0].text, "energetic");
            }}
            className="bg-slate-950 hover:bg-[#0057FF] text-white pl-3 pr-5 py-2.5 rounded-full shadow-xl flex items-center gap-3 font-bold text-xs sm:text-sm transition-all border border-white/10 group"
          >
            <div className="relative w-9 h-9 rounded-full overflow-hidden bg-[#0057FF] flex items-center justify-center border border-white/20">
              {!avatarImgError ? (
                <img
                  src="/kadir-avatar.png"
                  alt="Kadir"
                  onError={() => setAvatarImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <MessageCircle className="w-4 h-4 text-white" />
              )}
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-slate-950 rounded-full" />
            </div>
            <div className="text-left">
              <p className="leading-none">Canlı Destek</p>
              <p className="text-[10px] font-normal text-blue-200 mt-0.5">
                Sesli & Görüntülü
              </p>
            </div>
          </button>
        )}
      </div>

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
                Doğrudan mağazadan güvenli alışveriş deneyimi. 3D Hologram ürün inceleme, düzenli gönderim abonelikleri ve müşteri odaklı hizmet anlayışımızla yanınızdayız.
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
                        setAiMatchedIds(null);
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
                <li>3D Hologram & Piramit Ürün İnceleme</li>
                <li>Abone Ol & Düzenli Gönderim (%12 İndirim)</li>
                <li>
                  <a href="/admin" className="hover:text-white transition">
                    Mağaza Yönetim Paneli (/admin)
                  </a>
                </li>
                <li>7/24 Sesli & Görüntülü Müşteri Danışmanı</li>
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
