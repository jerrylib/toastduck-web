import {
  getCountryCodes,
  listForSitemap,
  sitemapUnavailable,
} from "@lib/sitemap"
import { getBaseURL } from "@lib/util/env"

const DEFAULT_COUNTRY = "cn"

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
}

function buildUrlEntry(
  baseUrl: string,
  countryCode: string,
  path: string,
  allCountryCodes: string[],
  lastModified: Date | string | undefined,
  changeFrequency: string,
  priority: number
): string {
  const loc = `${baseUrl}/${countryCode}${path}`

  const hreflangLinks = allCountryCodes
    .map(
      (cc) =>
        `    <xhtml:link rel="alternate" hreflang="en-${cc.toUpperCase()}" href="${escapeXml(
          `${baseUrl}/${cc}${path}`
        )}"/>`
    )
    .join("\n")

  const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(
    `${baseUrl}/${DEFAULT_COUNTRY}${path}`
  )}"/>`
  const lastModifiedDate = lastModified
    ? lastModified instanceof Date
      ? lastModified
      : new Date(lastModified)
    : undefined
  const lastModifiedEntry =
    lastModifiedDate && !Number.isNaN(lastModifiedDate.getTime())
      ? `    <lastmod>${lastModifiedDate.toISOString()}</lastmod>\n`
      : ""

  return `  <url>
    <loc>${escapeXml(loc)}</loc>
${lastModifiedEntry}    <changefreq>${changeFrequency}</changefreq>
    <priority>${priority}</priority>
${allCountryCodes.length ? hreflangLinks + "\n" + xDefault : ""}
  </url>`
}

/**
 * 每个国家的子 sitemap（内部路径 /sitemap/{cc}，对外由 rewrites
 * 映射为 /sitemap-{cc}.xml）。
 * - 每个国家版本均输出可索引页面；cn 为默认版本
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ countryCode: string }> }
) {
  const { countryCode } = await params
  const BASE_URL = getBaseURL()
  const isDefault = countryCode === DEFAULT_COUNTRY
  try {
    const allCountryCodes = await getCountryCodes()
    if (!allCountryCodes.includes(countryCode)) {
      return new Response("Unknown sitemap", { status: 404 })
    }

    const [products, collections, product_categories] = await Promise.all([
      isDefault ? listForSitemap("products") : [],
      listForSitemap("collections"),
      listForSitemap("product_categories"),
    ])
    const urls: string[] = []

    // Home page
    urls.push(
      buildUrlEntry(
        BASE_URL,
        countryCode,
        "",
        allCountryCodes,
        undefined,
        "daily",
        isDefault ? 1 : 0.9
      )
    )

    // Store page
    urls.push(
      buildUrlEntry(
        BASE_URL,
        countryCode,
        "/store",
        allCountryCodes,
        undefined,
        "daily",
        0.8
      )
    )

    // Products list with RMB prices
    urls.push(
      buildUrlEntry(
        BASE_URL,
        countryCode,
        "/products",
        allCountryCodes,
        undefined,
        "daily",
        0.7
      )
    )

    // Products are listed only for the primary country (cn).
    for (const product of products ?? []) {
      urls.push(
        buildUrlEntry(
          BASE_URL,
          countryCode,
          `/products/${product.handle}`,
          [],
          product.updated_at,
          "weekly",
          0.7
        )
      )
    }

    // Collections
    for (const collection of collections ?? []) {
      urls.push(
        buildUrlEntry(
          BASE_URL,
          countryCode,
          `/collections/${collection.handle}`,
          allCountryCodes,
          collection.updated_at,
          "weekly",
          0.7
        )
      )
    }

    // Product Categories
    for (const category of product_categories ?? []) {
      urls.push(
        buildUrlEntry(
          BASE_URL,
          countryCode,
          `/categories/${category.handle}`,
          allCountryCodes,
          category.updated_at,
          "weekly",
          0.6
        )
      )
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
      },
    })
  } catch (error) {
    return sitemapUnavailable(error)
  }
}
