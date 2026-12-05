import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { slugifyProduct } from "@/lib/i18n-seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://pasajdanal.com";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
  ];

  if (!supabaseUrl || !supabaseKey) {
    return staticRoutes;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from("master_products")
      .select("master_sku, product_name, barcode")
      .limit(1000);

    if (error || !data) {
      return staticRoutes;
    }

    const productRoutes: MetadataRoute.Sitemap = data
      .map((row: any) => {
        const sku = String(row.master_sku || row.barcode || "").trim();
        const title = String(row.product_name || "").trim();
        if (!title && !sku) return null;
        return {
          url: `${baseUrl}/product/${slugifyProduct(title || "urun", sku)}`,
          lastModified: new Date(),
          changeFrequency: "daily" as const,
          priority: 0.85,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
