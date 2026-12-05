"use client";

import React, { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Star, ShieldCheck, CheckCircle2 } from "lucide-react";
import { SupportedLocale, UI_TRANSLATIONS } from "@/lib/i18n-seo";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-key"
);

export interface ProductReviewItem {
  id: string;
  product_sku: string;
  customer_name: string;
  rating: number;
  comment: string;
  is_verified: boolean;
  created_at: string;
}

export default function VerifiedProductReviews({
  productSku,
  locale,
  reviews,
  onReviewAdded,
}: {
  productSku: string;
  locale: SupportedLocale;
  reviews: ProductReviewItem[];
  onReviewAdded: (newReview: ProductReviewItem) => void;
}) {
  const t = UI_TRANSLATIONS[locale] || UI_TRANSLATIONS.tr;
  const [orderNumber, setOrderNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) /
          reviews.length
        ).toFixed(1)
      : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!orderNumber.trim() || !comment.trim() || !productSku) return;

    setSubmitting(true);
    try {
      const normalizedOrderNo = orderNumber.trim().toUpperCase();

      // Yalnızca durumu "Teslim Edildi" olan gerçek siparişleri kabul et
      const { data: orderData, error: orderErr } = await supabase
        .from("store_orders")
        .select("order_number, customer_name, status")
        .eq("order_number", normalizedOrderNo)
        .maybeSingle();

      if (orderErr || !orderData || orderData.status !== "Teslim Edildi") {
        setFeedback({ type: "err", text: t.reviewOrderError });
        return;
      }

      const displayName =
        customerName.trim() ||
        orderData.customer_name ||
        (locale === "tr" ? "Doğrulanmış Müşteri" : "Verified Buyer");

      const { data: inserted, error: insertErr } = await supabase
        .from("store_reviews")
        .insert([
          {
            product_sku: productSku,
            order_number: orderData.order_number,
            customer_name: displayName,
            rating,
            comment: comment.trim(),
            is_verified: true,
            is_approved: true,
          },
        ])
        .select()
        .single();

      if (insertErr) {
        setFeedback({
          type: "err",
          text:
            locale === "tr"
              ? "Bu sipariş numarasıyla bu ürüne daha önce yorum yapılmış veya kayıt sırasında hata oluştu."
              : "A review already exists for this order or an error occurred.",
        });
      } else if (inserted) {
        onReviewAdded(inserted);
        setOrderNumber("");
        setComment("");
        setFeedback({ type: "ok", text: t.reviewSuccess });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 border-t border-slate-200 pt-4 mt-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-black text-slate-900">{t.reviewsTitle}</h4>
        {avgRating && (
          <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold px-2.5 py-1 rounded-full">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>{avgRating}</span>
            <span className="text-[11px] font-semibold text-amber-700">
              ({reviews.length})
            </span>
          </div>
        )}
      </div>

      {reviews.length > 0 && (
        <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    {rev.customer_name}
                  </span>
                  {rev.is_verified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      {t.verifiedBuyer}
                    </span>
                  )}
                </div>
                <div className="flex items-center text-amber-500 shrink-0">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-blue-50/50 border border-blue-100 rounded-2xl p-3.5 space-y-2.5"
      >
        <p className="text-xs font-extrabold text-[#0057FF]">{t.writeReview}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={t.orderNumberLabel}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#0057FF]"
          />
          <input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={t.yourNameLabel}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#0057FF]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-600">
            {t.ratingLabel}:
          </span>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              type="button"
              key={star}
              onClick={() => setRating(star)}
              aria-label={`${star} star`}
              className="p-0.5"
            >
              <Star
                className={`w-4 h-4 ${
                  star <= rating
                    ? "text-amber-400 fill-amber-400"
                    : "text-slate-300"
                }`}
              />
            </button>
          ))}
        </div>

        <textarea
          required
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={t.commentLabel}
          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#0057FF]"
        />

        {feedback && (
          <p
            className={`text-xs font-bold flex items-center gap-1 ${
              feedback.type === "ok" ? "text-emerald-700" : "text-rose-600"
            }`}
          >
            {feedback.type === "ok" && <CheckCircle2 className="w-3.5 h-3.5" />}
            {feedback.text}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="bg-[#0057FF] hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
        >
          {submitting ? "..." : t.submitReview}
        </button>
      </form>
    </div>
  );
}
