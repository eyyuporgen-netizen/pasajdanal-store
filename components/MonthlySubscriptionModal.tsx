"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Repeat,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Mail,
  Phone,
  MessageSquare,
  Truck,
  Calendar,
} from "lucide-react";
import { SupportedLocale, formatLocalizedPrice } from "@/lib/i18n-seo";

export interface SubscribableProduct {
  sku: string;
  title: string;
  price: number;
  stock: number;
}

interface MonthlySubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: SubscribableProduct | null;
  locale: SupportedLocale;
  onSubscriptionCreated?: (info: {
    subscriptionCode: string;
    product: SubscribableProduct;
    qty: number;
    chargeDay: number;
  }) => void;
}

const DISCOUNT_RATE = 0.06;

export default function MonthlySubscriptionModal({
  isOpen,
  onClose,
  product,
  locale,
  onSubscriptionCreated,
}: MonthlySubscriptionModalProps) {
  const [qty, setQty] = useState(1);
  const [chargeDay, setChargeDay] = useState<number>(15);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [kvkkApproved, setKvkkApproved] = useState(false);
  const [commitmentApproved, setCommitmentApproved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [createdResult, setCreatedResult] = useState<{
    subscriptionCode: string;
    preauthId: string;
    preauthAmount: number;
    nextChargeDate: string;
    customerEmail: string;
    customerPhone: string;
  } | null>(null);

  const [shipSending, setShipSending] = useState(false);
  const [shipNotifiedInfo, setShipNotifiedInfo] = useState<{
    trackingCode: string;
    carrier: string;
  } | null>(null);

  const unitDiscountedPrice = useMemo(() => {
    const base = Number(product?.price || 0);
    return Number((base * (1 - DISCOUNT_RATE)).toFixed(2));
  }, [product?.price]);

  const totalBlockedAmount = useMemo(() => {
    return Number((unitDiscountedPrice * Math.max(1, qty)).toFixed(2));
  }, [unitDiscountedPrice, qty]);

  if (!isOpen || !product) return null;

  const canSubmit =
    customerName.trim().length > 1 &&
    customerEmail.trim().includes("@") &&
    customerPhone.trim().length >= 7 &&
    cardHolder.trim().length > 1 &&
    cardNumber.replace(/\D/g, "").length >= 12 &&
    cardExpiry.trim().length >= 4 &&
    cardCvc.trim().length >= 3 &&
    kvkkApproved &&
    commitmentApproved;

  async function handleConfirmSubscription(e: React.FormEvent) {
    e.preventDefault();
    if (!product || !canSubmit || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE",
          product_sku: product.sku,
          product_title: product.title,
          quantity: qty,
          unit_price: product.price,
          monthly_charge_day: chargeDay,
          customer_name: customerName.trim(),
          customer_email: customerEmail.trim(),
          customer_phone: customerPhone.trim(),
          card_holder_name: cardHolder.trim(),
          card_number: cardNumber.trim(),
          card_expiry: cardExpiry.trim(),
          card_cvc: cardCvc.trim(),
          kvkk_approved: kvkkApproved,
          auto_renewal_commitment_approved: commitmentApproved,
          whatsapp_opt_in: true,
          locale,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Abonelik kaydı tamamlanamadı.");
        return;
      }

      setCreatedResult({
        subscriptionCode: data.subscriptionCode,
        preauthId: data.preauthId,
        preauthAmount: Number(data.preauthAmount ?? totalBlockedAmount),
        nextChargeDate: data.nextChargeDate,
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
      });

      onSubscriptionCreated?.({
        subscriptionCode: data.subscriptionCode,
        product,
        qty,
        chargeDay,
      });
    } catch {
      setErrorMsg("Bağlantı hatası oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTriggerMonthlyShipmentNotify() {
    if (!createdResult || !product || shipSending) return;
    setShipSending(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SHIP_NOTIFY",
          subscription_code: createdResult.subscriptionCode,
          customer_email: createdResult.customerEmail,
          customer_phone: createdResult.customerPhone,
          product_title: product.title,
          carrier: "PASAJDANAL Kargo",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShipNotifiedInfo({
          trackingCode: data.trackingCode,
          carrier: data.carrier,
        });
      }
    } finally {
      setShipSending(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-4 text-xs"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Repeat className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-950">
                Aylık Otomatik Gönderim Aboneliği (%6 İndirim)
              </h3>
              <p className="text-slate-500">
                Her ay seçtiğiniz günde çekim yapılır, kargoya verilir ve
                bilgilendirilirsiniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdResult ? (
          <div className="space-y-3.5">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2">
              <div className="flex items-center gap-2 font-black text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Abonelik & Kart Blokesi Onaylandı</span>
              </div>
              <p>
                <strong>Abonelik Kodu:</strong> {createdResult.subscriptionCode}
              </p>
              <p>
                <strong>Kartta Bloke Edilen Tutar:</strong>{" "}
                {formatLocalizedPrice(createdResult.preauthAmount, locale)} (
                <span className="font-mono">{createdResult.preauthId}</span> •
                Ön Provizyon)
              </p>
              <p>
                <strong>Aylık Çekim & Kargo Günü:</strong> Her ayın{" "}
                <strong>{chargeDay}. günü</strong> (Sonraki tarih:{" "}
                {createdResult.nextChargeDate})
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-extrabold text-slate-900">
                Kayıt Bildirimleri Gönderildi:
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Mail className="w-3.5 h-3.5 text-[#0057FF]" />
                <span>E-posta: {createdResult.customerEmail}</span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <Phone className="w-3.5 h-3.5 text-[#0057FF]" />
                <span>Telefon (SMS): {createdResult.customerPhone}</span>
              </p>
              <p className="flex items-center gap-1.5 text-slate-700">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp: {createdResult.customerPhone}</span>
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#0057FF]" />
                  <span>Aylık Kargo Çıkış Bildirimi (E-posta + WhatsApp)</span>
                </span>
                <button
                  type="button"
                  disabled={shipSending}
                  onClick={handleTriggerMonthlyShipmentNotify}
                  className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-xl"
                >
                  {shipSending ? "..." : "Kargo Bilgisi Gönder"}
                </button>
              </div>
              {shipNotifiedInfo && (
                <p className="text-emerald-800 font-bold">
                  Kargo bilgisi ({shipNotifiedInfo.carrier} • Takip:{" "}
                  {shipNotifiedInfo.trackingCode}) hem{" "}
                  {createdResult.customerEmail} adresine hem de{" "}
                  {createdResult.customerPhone} WhatsApp hattına gönderildi.
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setCreatedResult(null);
                  setShipNotifiedInfo(null);
                  onClose();
                }}
                className="bg-slate-950 text-white font-bold px-5 py-2.5 rounded-xl"
              >
                Tamam
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmSubscription} className="space-y-3.5">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-black text-slate-950 text-sm">
                  {product.title}
                </p>
                <p className="text-slate-600 mt-0.5">
                  Normal:{" "}
                  <span className="line-through">
                    {formatLocalizedPrice(product.price, locale)}
                  </span>{" "}
                  → Aylık (%6 İndirimli):{" "}
                  <strong className="text-emerald-700">
                    {formatLocalizedPrice(unitDiscountedPrice, locale)}
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="font-bold text-slate-700">Adet:</label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={qty}
                  onChange={(e) =>
                    setQty(Math.max(1, parseInt(e.target.value || "1", 10)))
                  }
                  className="w-16 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 font-bold text-center"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="font-black text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#0057FF]" />
                <span>Aylık Otomatik Çekim & Kargo Günü (Bir Defaya Mahsus)</span>
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={chargeDay}
                  onChange={(e) => setChargeDay(Number(e.target.value))}
                  className="bg-white border border-slate-300 rounded-xl px-3 py-2 font-bold text-slate-900"
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      Her ayın {day}. günü
                    </option>
                  ))}
                </select>
                <span className="text-slate-600">
                  Ödeme her ay seçtiğiniz günde çekilir ve ürün kargoya verilir.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ad Soyad"
                className="bg-slate-100 focus:bg-white border border-slate-200 focus:border-[#0057FF] rounded-xl px-3 py-2 outline-none"
              />
              <input
                required
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="E-posta adresi"
                className="bg-slate-100 focus:bg-white border border-slate-200 focus:border-[#0057FF] rounded-xl px-3 py-2 outline-none"
              />
              <input
                required
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Cep Telefonu / WhatsApp"
                className="bg-slate-100 focus:bg-white border border-slate-200 focus:border-[#0057FF] rounded-xl px-3 py-2 outline-none"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  <span>Kredi Kartı (Aylık Tahsilat & Tutar Blokesi)</span>
                </span>
                <span className="text-[11px] font-bold text-[#0057FF]">
                  Bloke Tutar:{" "}
                  {formatLocalizedPrice(totalBlockedAmount, locale)}
                </span>
              </div>

              <input
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder="Kart üzerindeki ad soyad"
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#0057FF]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  required
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="Kart Numarası"
                  className="sm:col-span-1 bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  placeholder="AA/YY"
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#0057FF]"
                />
                <input
                  required
                  inputMode="numeric"
                  value={cardCvc}
                  onChange={(e) => setCardCvc(e.target.value)}
                  placeholder="CVC"
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-[#0057FF]"
                />
              </div>
            </div>

            <div className="space-y-2 p-3.5 rounded-2xl bg-amber-50/60 border border-amber-200">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={kvkkApproved}
                  onChange={(e) => setKvkkApproved(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0057FF]"
                />
                <span className="text-slate-800 leading-relaxed">
                  <strong>KVKK Aydınlatma ve Güvenlik Onayı (Zorunlu):</strong>{" "}
                  Kişisel ve iletişim verilerimin abonelik, ödeme ve kargo
                  bilgilendirmeleri kapsamında KVKK hükümlerine uygun işlenmesini
                  onaylıyorum.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={commitmentApproved}
                  onChange={(e) => setCommitmentApproved(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#0057FF]"
                />
                <span className="text-slate-800 leading-relaxed">
                  <strong>
                    Aylık Otomatik Çekim, Bloke & Kargo Taahhüdü (Zorunlu):
                  </strong>{" "}
                  %6 abonelik indirimiyle her ayın <strong>{chargeDay}.</strong>{" "}
                  günü kartımdan{" "}
                  <strong>
                    {formatLocalizedPrice(totalBlockedAmount, locale)}
                  </strong>{" "}
                  tutarın çekilmesini, onay sonrası tutar kadar ön provizyon
                  blokesi yapılmasını, ürünün kargoya verilmesini ve e-posta /
                  telefon / WhatsApp bildirimlerini kabul ediyorum.
                </span>
              </label>
            </div>

            {errorMsg && (
              <p className="text-rose-600 font-bold text-xs">{errorMsg}</p>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="flex items-center gap-1 text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>256-Bit Güvenli Onay</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit || submitting}
                  className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-40 text-white font-extrabold px-5 py-2.5 rounded-xl"
                >
                  {submitting
                    ? "Bloke & Kayıt Yapılıyor..."
                    : "Onayla, Tutar Bloke Et ve Abone Ol"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
