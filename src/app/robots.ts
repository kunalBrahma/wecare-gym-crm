import type { MetadataRoute } from "next"

/** Private CRM: keep every page out of search engines. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } }
}
