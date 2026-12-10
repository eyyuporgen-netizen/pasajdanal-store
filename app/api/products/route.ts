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
    const title = String(body?.title ?? "").trim();
    const sku = String(body?.sku ?? "").trim();
    const barcode = String(body?.barcode ?? "").trim();

    if (!title && !barcode && !sku) {
      return NextResponse.json({ ok: false, error: "Missing product fields" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY;

    const productRecord = {
      brand: "PASAJDANAL",
      title: title || "PASAJDANAL Yeni Urun",
      sku: sku || barcode || `PSJ-${Date.now()}`,
      barcode: barcode || sku || `PSJ${Date.now()}`,
      category_id: Number(body?.category_id ?? 1778) || 1778,
      price: Number(body?.price ?? 199.9) || 199.9,
      stock: Number.isFinite(Number(body?.stock)) ? Number(body?.stock) : 0,
      image_url: String(body?.image_url ?? "").trim(),
      description:
        String(body?.description ?? "").trim() ||
        `${title || "PASAJDANAL Yeni Urun"} - PASAJDANAL güvencesiyle satışta.`,
      is_active: true
    };

    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data, error } = await supabase
        .from("products")
        .upsert(productRecord, { onConflict: "barcode" })
        .select()
        .single();

      if (error) {
        return NextResponse.json(
          { ok: false, error: error.message, product: productRecord },
          { status: 500 }
        );
      }

      return NextResponse.json({ ok: true, stored: true, product: data }, { status: 200 });
    }

    return NextResponse.json(
      { ok: true, stored: false, warning: "Supabase env vars missing", product: productRecord },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json({ ok: false, error: "Invalid request payload" }, { status: 400 });
  }
}
