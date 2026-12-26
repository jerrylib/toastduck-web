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
  const handles = new Set<string>()
  let expectedCount: number | undefined
  const limit = 100
  while (true) {
    const page = await sdk.client.fetch<
      Record<K, Resources[K][]> & { count: number }
    >(path, {
      method: "GET",
      // A bulk import can give thousands of items the same creation date.
      // Offset pagination must use a unique ordering across all requests.
      query: {
        limit,
        offset: rows.length,
        order: "id",
        ...(key === "regions" ? {} : { fields: "id,handle,updated_at" }),
      },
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
    expectedCount ??= page.count
    if (expectedCount !== page.count) {
      throw new Error("Catalogue changed during sitemap pagination for " + path)
    }
    if (key !== "regions") {
      for (const entry of batch as Entry[]) {
        const handle = entry?.handle
        if (!handle || !handle.trim() || handles.has(handle)) {
          throw new Error("Missing or duplicate sitemap handle for " + path)
        }
        handles.add(handle)
      }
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
  if (!codes.has("cn"))
    throw new Error("The canonical product region is unavailable")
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
