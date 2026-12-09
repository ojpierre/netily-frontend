import type { MetadataRoute } from "next"

// Advertise public content and rendering assets without listing private routes.
const publicPages = ["/", "/features", "/pricing", "/contact", "/resources", "/integrations", "/countries", "/academy", "/blog", "/case-studies", "/alternatives", "/docs", "/solutions", "/compare", "/demo", "/privacy", "/terms", "/affiliate", "/affiliate/register", "/faqs", "/one-year", "/shop"]
// Shop pages that only make sense for a signed-in or paying customer.
const privateShop = ["/shop/account", "/shop/checkout", "/shop/admin", "/shop/login", "/shop/register", "/shop/track"]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // Longer rules win, so /shop/account beats the /shop/ allow below.
      disallow: ["/", ...privateShop],
      allow: [
        ...publicPages.flatMap((path) => [`${path}$`, `${path}?*`]),
        "/academy/", "/blog/", "/case-studies/", "/alternatives/", "/docs/", "/solutions/", "/compare/",
        "/features/", "/countries/", "/shop/", "/shop-assets/",
        "/_next/", "/images/", "/icons/", "/payments-logos/", "/integrations/",
        "/internetily", "/video-", "/favicon", "/icon", "/apple-icon",
        "/og-image.svg", "/manifest.json", "/sw.js", "/llms.txt", "/netily-docs.md",
        "/sitemap.xml$", "/sitemap-index.xml$", "/sitemap-gsc.xml$",
        "/.well-known/security.txt$",
        "/ceb5d096574f3f8751f33f8f725ed9ed.txt$", // IndexNow key (scripts/indexnow.mjs)
      ],
    },
    sitemap: "https://netily.co.ke/sitemap-index.xml",
    host: "https://netily.co.ke",
  }
}
