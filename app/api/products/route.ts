import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const expectedKey = process.env.PASAJDANAL_API_KEY;
    const providedKey = req.headers.get("x-api-key");

    if (expectedKey && providedKey !== expectedKey) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const productName = String(body?.product_name ?? body?.title ?? "").trim();
    const barcode = String(body?.barcode ?? "").trim();
    const masterSku = String(body?.master_sku ?? body?.sku ?? barcode ?? `PSJ-${Date.now()}`).trim();

    if (!productName && !barcode) {
      return NextResponse.json({ ok: false, error: "Missing product fields" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY;

    const row = {
      master_sku: masterSku,
      product_name: productName || "PASAJDANAL Yeni Ürün",
      barcode: barcode || masterSku,
      category: String(body?.category ?? "Genel").trim() || "Genel",
      sale_price: Number(body?.sale_price ?? body?.price ?? 199.9) || 199.9,
      stock_quantity: Number(body?.stock_quantity ?? body?.stock ?? 1) > 0 ? Number(body?.stock_quantity ?? body?.stock ?? 1) : 1,
      image_url: String(body?.image_url ?? "").trim(),
    };

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ ok: false, error: "Supabase credentials missing" }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from("master_products")
      .upsert(row, { onConflict: "master_sku" })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message, row }, { status: 500 });
    }

    return NextResponse.json({ ok: true, store: "pasajdanal.com", product: data }, { status: 200 });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }
}
