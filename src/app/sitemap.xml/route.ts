import { getCountryCodes, sitemapUnavailable } from "@lib/sitemap"
import { getBaseURL } from "@lib/util/env"

// Regional catalogues share a single set of product URLs in sitemap-cn.xml.
export async function GET() {
  try {
    const BASE_URL = getBaseURL()
    const countryCodes = await getCountryCodes()

    const sitemaps = countryCodes
      .map(
        (cc) => `  <sitemap>
    <loc>${BASE_URL}/sitemap-${cc}.xml</loc>
  </sitemap>`
      )
      .join("\n")

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps}
</sitemapindex>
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
