import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = req.headers.get("x-api-key");
    if (process.env.PASAJDANAL_API_KEY && apiKey !== process.env.PASAJDANAL_API_KEY) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    // Burada body içindeki title, sku, barcode, category_id, price, stock, image_url
    // alanlarını kendi veritabanına / Supabase tablosuna / ürün listene kaydedebilirsin.
    return NextResponse.json(
      {
        ok: true,
        store: "pasajdanal.com",
        product: {
          title: body.title,
          sku: body.sku,
          barcode: body.barcode,
          category_id: body.category_id,
          price: body.price,
          stock: body.stock ?? 0,
          image_url: body.image_url,
          brand: "PASAJDANAL"
        }
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
}
