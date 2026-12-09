import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const expectedKey = process.env.PASAJDANAL_API_KEY;
    const providedKey = req.headers.get("x-api-key");

    if (expectedKey && providedKey !== expectedKey) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const title = String(body?.title ?? "").trim();
    const sku = String(body?.sku ?? "").trim();
    const barcode = String(body?.barcode ?? "").trim();

    if (!title && !barcode && !sku) {
      return NextResponse.json(
        { ok: false, error: "Missing product payload fields" },
        { status: 400 }
      );
    }

    const categoryId = Number(body?.category_id ?? 1778) || 1778;
    const price = Number(body?.price ?? 199.9) || 199.9;
    const stock = Number.isFinite(Number(body?.stock)) ? Number(body?.stock) : 0;
    const imageUrl = String(body?.image_url ?? "").trim();

    const product = {
      id: `psj_${Date.now()}`,
      brand: "PASAJDANAL",
      store: "pasajdanal.com",
      title: title || "PASAJDANAL Yeni Urun",
      sku: sku || barcode || `PSJ-${Date.now()}`,
      barcode: barcode || sku || `PSJ${Date.now()}`,
      category_id: categoryId,
      price,
      stock,
      image_url: imageUrl,
      description:
        String(body?.description ?? "").trim() ||
        `${title || "PASAJDANAL Yeni Urun"} - PASAJDANAL güvencesiyle satışta.`,
      created_at: new Date().toISOString()
    };

    return NextResponse.json(
      {
        ok: true,
        message: "Product received by pasajdanal.com",
        product
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body" },
      { status: 400 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    {
      ok: true,
      endpoint: "/api/products",
      store: "pasajdanal.com",
      methods: ["POST"]
    },
    { status: 200 }
  );
}
