import { listRegions } from "@lib/data/regions"
import { getBaseURL } from "./env"

/**
 * Generates alternates for hreflang based on available regions.
 * @param path The path without the country code, e.g., "" for home, "/products/my-product"
 * @returns Alternates object for metadata
 */
export async function getHreflangAlternates(path: string) {
  const regions = await listRegions()
  const baseUrl = getBaseURL()
  
  if (!regions) return {}

  const languages: Record<string, string> = {}
  
  regions.forEach((region) => {
    region.countries?.forEach((country) => {
      const code = country.iso_2?.toLowerCase()
      if (code) {
        languages[`en-${code.toUpperCase()}`] = `${baseUrl}/${code}${path}`
      }
    })
  })

  // The Chinese market is the store's default country.
  const defaultCode = languages["en-CN"] ? "en-CN" : Object.keys(languages)[0]
  if (defaultCode) languages["x-default"] = languages[defaultCode]

  return {
    languages,
  }
}

/**
 * Generate a canonical URL for the requested country version.
 * @param path 不含国家前缀的路径，如 ""、"/store"、"/products/my-product"
 * @returns canonical URL
 */
export const getCanonicalUrl = (path: string, countryCode = "cn") => {
  return `${getBaseURL()}/${countryCode.toLowerCase()}${path}`
}

export function paginationSEO(value?: string) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 1
    ? { query: `?page=${page}`, suffix: ` – Page ${page}` }
    : { query: "", suffix: "" }
}

// Search, sort and filter combinations are navigation states, not new landing pages.
export function listingRobots(search: Record<string, string | undefined>) {
  const filtered = ["q", "tags", "sortBy", "collection_id", "category_id", "stock", "collection", "category"]
    .some((key) => Boolean(search[key]))
  return filtered ? { robots: { index: false, follow: true } } : {}
}
