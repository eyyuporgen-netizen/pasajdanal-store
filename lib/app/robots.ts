import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/product/"],
        disallow: ["/admin"],
      },
    ],
    sitemap: "https://pasajdanal.com/sitemap.xml",
  };
}
