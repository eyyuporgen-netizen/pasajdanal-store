import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "placeholder-key"
);

function computeNextChargeDate(dayOfMonth: number): string {
  const safeDay = Math.max(1, Math.min(28, Number(dayOfMonth) || 1));
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();

  if (now.getDate() >= safeDay) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  const target = new Date(Date.UTC(year, month, safeDay));
  return target.toISOString().slice(0, 10);
}

async function sendNotificationLog(entry: {
  subscription_code: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  event_type: "SUBSCRIPTION_CREATED" | "MONTHLY_SHIPPED";
  recipient: string;
  payload: Record<string, any>;
}) {
  await supabaseAdmin.from("subscription_notifications").insert([
    {
      ...entry,
      delivery_status: "SENT_OR_QUEUED",
    },
  ]);

  if (entry.channel === "WHATSAPP" && process.env.WHATSAPP_WEBHOOK_URL) {
    await fetch(process.env.WHATSAPP_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: entry.recipient,
        event: entry.event_type,
        data: entry.payload,
      }),
    }).catch(() => {});
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action === "SHIP_NOTIFY" ? "SHIP_NOTIFY" : "CREATE";

    if (action === "SHIP_NOTIFY") {
      const subscriptionCode = String(body?.subscription_code || "").trim();
      const customerEmail = String(body?.customer_email || "").trim();
      const customerPhone = String(body?.customer_phone || "").trim();
      const trackingCode = String(
        body?.tracking_code || `KRG-${Date.now().toString().slice(-7)}`
      ).trim();
      const carrier = String(body?.carrier || "PASAJDANAL Lojistik").trim();
      const productTitle = String(body?.product_title || "Abonelik Ürünü").trim();

      const shipPayload = {
        subscriptionCode,
        productTitle,
        carrier,
        trackingCode,
        shippedAt: new Date().toISOString(),
      };

      await Promise.all([
        sendNotificationLog({
          subscription_code: subscriptionCode,
          channel: "EMAIL",
          event_type: "MONTHLY_SHIPPED",
          recipient: customerEmail,
          payload: shipPayload,
        }),
        sendNotificationLog({
          subscription_code: subscriptionCode,
          channel: "WHATSAPP",
          event_type: "MONTHLY_SHIPPED",
          recipient: customerPhone,
          payload: shipPayload,
        }),
      ]);

      return NextResponse.json({
        ok: true,
        trackingCode,
        carrier,
        notifiedChannels: ["EMAIL", "WHATSAPP"],
      });
    }

    if (!body?.kvkk_approved || !body?.auto_renewal_commitment_approved) {
      return NextResponse.json(
        {
          error:
            "KVKK aydınlatma/onay ve aylık otomatik gönderim taahhüdü zorunludur.",
        },
        { status: 400 }
      );
    }

    const quantity = Math.max(1, Number(body?.quantity) || 1);
    const unitPrice = Math.max(0, Number(body?.unit_price) || 0);
    const discountRate = 0.06;
    const discountedUnitPrice = Number(
      (unitPrice * (1 - discountRate)).toFixed(2)
    );
    const totalAmount = Number((discountedUnitPrice * quantity).toFixed(2));
    const chargeDay = Math.max(
      1,
      Math.min(28, Number(body?.monthly_charge_day) || 1)
    );
    const subscriptionCode = `PD-SUB-${Date.now().toString().slice(-6)}`;
    const nextChargeDate = computeNextChargeDate(chargeDay);
    const rawCard = String(body?.card_number || "").replace(/\D/g, "");
    const cardLast4 = rawCard.slice(-4) || "0000";
    const preauthId = `AUTH-${Date.now()}-${Math.floor(
      Math.random() * 900 + 100
    )}`;

    const record = {
      subscription_code: subscriptionCode,
      product_sku: String(body?.product_sku || "SKU"),
      product_title: String(body?.product_title || "Ürün"),
      quantity,
      unit_price: unitPrice,
      discounted_unit_price: discountedUnitPrice,
      discount_rate: discountRate,
      monthly_charge_day: chargeDay,
      card_holder_name: String(body?.card_holder_name || "").trim(),
      card_last4: cardLast4,
      card_token_ref: preauthId,
      preauth_amount: totalAmount,
      preauth_status: "BLOCKED",
      kvkk_approved: true,
      auto_renewal_commitment_approved: true,
      customer_name: String(body?.customer_name || "").trim(),
      customer_email: String(body?.customer_email || "").trim(),
      customer_phone: String(body?.customer_phone || "").trim(),
      whatsapp_opt_in: Boolean(body?.whatsapp_opt_in ?? true),
      locale: String(body?.locale || "tr"),
      status: "ACTIVE",
      next_charge_date: nextChargeDate,
    };

    const { error: dbError } = await supabaseAdmin
      .from("monthly_subscriptions")
      .insert([record]);

    const notifPayload = {
      subscriptionCode,
      productTitle: record.product_title,
      quantity,
      discountedUnitPrice,
      totalAmount,
      discountPercent: 6,
      monthlyChargeDay: chargeDay,
      nextChargeDate,
      preauthAmount: totalAmount,
      preauthStatus: "BLOCKED",
    };

    await Promise.all([
      sendNotificationLog({
        subscription_code: subscriptionCode,
        channel: "EMAIL",
        event_type: "SUBSCRIPTION_CREATED",
        recipient: record.customer_email,
        payload: notifPayload,
      }),
      sendNotificationLog({
        subscription_code: subscriptionCode,
        channel: "SMS",
        event_type: "SUBSCRIPTION_CREATED",
        recipient: record.customer_phone,
        payload: notifPayload,
      }),
      sendNotificationLog({
        subscription_code: subscriptionCode,
        channel: "WHATSAPP",
        event_type: "SUBSCRIPTION_CREATED",
        recipient: record.customer_phone,
        payload: notifPayload,
      }),
    ]);

    return NextResponse.json({
      ok: true,
      subscriptionCode,
      preauthId,
      preauthAmount: totalAmount,
      preauthStatus: "BLOCKED",
      nextChargeDate,
      dbSaved: !dbError,
      dbWarning: dbError?.message || null,
      notifiedChannels: ["EMAIL", "SMS", "WHATSAPP"],
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Subscription error" },
      { status: 500 }
    );
  }
}
