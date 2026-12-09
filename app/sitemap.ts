import type { MetadataRoute } from "next"
import { marketingPaths } from "@/components/marketing/content"
import { academyCourses } from "@/lib/academy-data"
import { blogPosts } from "@/lib/blog-data"
import { caseStudies } from "@/lib/case-studies"
import { publicAlternativePages } from "@/lib/alternatives-data"
import { getShopSnapshot } from "@/shop-ui/lib/shop-server"
import { brandGroups, brandPath, categoryPath, productPath } from "@/shop-ui/lib/shop-seo"

const BASE = "https://netily.co.ke"
const solutionSlugs = [
  "isp-billing-software-kenya",
  "hotspot-billing-software-kenya",
  "mikrotik-billing-software",
  "mpesa-isp-billing",
  "isp-billing-software-uganda",
  "isp-billing-software-tanzania",
  "isp-billing-software-south-africa",
  "isp-billing-software-united-kingdom",
  "isp-billing-software-usa",
  "isp-billing-software-australia",
  "isp-billing-software-new-zealand",
  "isp-billing-software-rwanda",
  "isp-billing-software-burundi",
  "isp-billing-software-south-sudan",
  "isp-billing-software-nairobi",
  "isp-billing-software-mombasa",
  "isp-billing-software-kisumu",
  "isp-billing-software-eldoret",
  "isp-billing-software-nakuru",
  "isp-billing-software-kenya-counties",
]

// Shop URLs come from the live catalogue, so new products, categories and
// brands are listed within REVALIDATE seconds of being published.
export const revalidate = 600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const blogEntries: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${BASE}/blog/${post.slug}`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
  }))

  const alternativeEntries: MetadataRoute.Sitemap = publicAlternativePages.map((page) => ({
    url: `${BASE}/alternatives/${page.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.82,
  }))

  const solutionEntries: MetadataRoute.Sitemap = solutionSlugs.map((slug) => ({
    url: `${BASE}/solutions/${slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.84,
  }))

  const caseStudyEntries: MetadataRoute.Sitemap = caseStudies.map((study) => ({
    url: `${BASE}/case-studies/${study.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.83,
  }))

  const academyEntries: MetadataRoute.Sitemap = [
    {
      url: `${BASE}/academy`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.88,
    },
    {
      url: `${BASE}/academy/courses`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.86,
    },
    {
      url: `${BASE}/academy/become-an-instructor`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...academyCourses.map((course) => ({
      url: `${BASE}/academy/courses/${course.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.82,
    })),
  ]

  const shopEntries: MetadataRoute.Sitemap = [
    { url: `${BASE}/shop`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/shop/catalog`, lastModified: new Date(), changeFrequency: "daily", priority: 0.88 },
    { url: `${BASE}/shop/how-to-order`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.72 },
    { url: `${BASE}/shop/policies/shipping-returns`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.45 },
    { url: `${BASE}/shop/policies/warranty`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.45 },
    { url: `${BASE}/shop/policies/terms`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.4 },
  ]
  const shop = await getShopSnapshot()
  const latest = (items: { updatedAt?: string }[]) => {
    const t = Math.max(0, ...items.map((p) => Date.parse(p.updatedAt || "") || 0))
    return t ? new Date(t) : undefined
  }
  const shopCategoryEntries: MetadataRoute.Sitemap = shop.categories.map((category) => ({
    url: `${BASE}${categoryPath(category.slug)}`,
    lastModified: latest(shop.products.filter((p) => p.categorySlug === category.slug)),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }))
  const shopBrandEntries: MetadataRoute.Sitemap = brandGroups(shop.products).map((group) => ({
    url: `${BASE}${brandPath(group.brand)}`,
    lastModified: latest(group.products),
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }))
  const shopProductEntries: MetadataRoute.Sitemap = shop.products.map((product) => ({
    url: `${BASE}${productPath(product.id)}`,
    lastModified: latest([product]),
    changeFrequency: "weekly" as const,
    priority: 0.7,
    ...(product.image ? { images: [product.image.startsWith("http") ? product.image : `${BASE}${product.image}`] } : {}),
  }))

  return [
    ...marketingPaths.map((path) => ({
      url: `${BASE}${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: BASE,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${BASE}/marketing`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${BASE}/one-year`,
      lastModified: new Date("2026-11-16"),
      changeFrequency: "yearly",
      priority: 0.6,
    },
    {
      url: `${BASE}/blog`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE}/case-studies`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.86,
    },
    {
      url: `${BASE}/alternatives`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.88,
    },
    {
      url: `${BASE}/docs`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE}/faqs`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...blogEntries,
    ...alternativeEntries,
    ...solutionEntries,
    ...caseStudyEntries,
    ...academyEntries,
    ...shopEntries,
    ...shopCategoryEntries,
    ...shopBrandEntries,
    ...shopProductEntries,
    {
      url: `${BASE}/affiliate`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${BASE}/affiliate/register`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${BASE}/compare/splynx`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${BASE}/compare/platypus`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${BASE}/blog/isp-billing-software-nigeria`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${BASE}/demo`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${BASE}/privacy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${BASE}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ]
}
