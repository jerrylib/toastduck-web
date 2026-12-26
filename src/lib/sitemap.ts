import { sdk } from "@lib/config"

type Region = { countries?: { iso_2?: string }[] }
type Entry = { handle: string; updated_at?: string }
type Resources = {
  regions: Region
  collections: Entry
  products: Entry
  product_categories: Entry
}

// Medusa can cap a page below the requested limit. Advance by the actual
// number returned and never publish a partial result as a complete sitemap.
export async function listForSitemap<K extends keyof Resources>(key: K) {
  const path = "/store/" + key.replace("_", "-")
  const rows: Resources[K][] = []
  const limit = 100
  while (true) {
    const page = await sdk.client.fetch<
      Record<K, Resources[K][]> & { count: number }
    >(path, {
      method: "GET",
      query: { limit, offset: rows.length },
      next: { revalidate: 3600 },
    })
    const batch = page[key]
    if (
      !Array.isArray(batch) ||
      !Number.isSafeInteger(page.count) ||
      page.count < 0
    ) {
      throw new Error("Invalid sitemap response for " + path)
    }
    rows.push(...batch)
    if (rows.length === page.count) return rows
    if (!batch.length || rows.length > page.count) {
      throw new Error("Inconsistent sitemap pagination for " + path)
    }
  }
}

export async function getCountryCodes() {
  const regions = await listForSitemap("regions")
  const codes = new Set<string>()
  for (const region of regions) {
    for (const country of region.countries ?? []) {
      if (country.iso_2 && /^[a-z]{2}$/i.test(country.iso_2)) {
        codes.add(country.iso_2.toLowerCase())
      }
    }
  }
  if (!codes.size) throw new Error("No countries available for sitemap")
  return Array.from(codes)
}

export function sitemapUnavailable(error: unknown) {
  console.error(
    "Sitemap generation failed",
    error instanceof Error ? error.message : "Unknown error"
  )
  return new Response("Sitemap temporarily unavailable", {
    status: 503,
    headers: { "Cache-Control": "no-store", "Retry-After": "300" },
  })
}
