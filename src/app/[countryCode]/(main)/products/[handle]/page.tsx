import { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import { listProducts } from "@lib/data/products"
import { getRegion, listRegions } from "@lib/data/regions"
import ProductTemplate from "@modules/products/templates"

import { getCanonicalUrl } from "@lib/util/seo"
import { catalogPage, productName } from "@lib/util/catalog-seo"
import ProductSchema from "@modules/products/components/product-schema"
import BreadcrumbSchema from "@modules/common/components/breadcrumb-schema"

type Props = {
  params: Promise<{ countryCode: string; handle: string }>
}

export async function generateStaticParams() {
  try {
    const countryCodes = await listRegions().then((regions) =>
      regions?.map((r) => r.countries?.map((c) => c.iso_2)).flat()
    )

    if (!countryCodes) {
      return []
    }

    const promises = countryCodes.map(async (country) => {
      const { response } = await listProducts({
        countryCode: country,
        queryParams: { limit: 100, fields: "handle" },
      })

      return {
        country,
        products: response.products,
      }
    })

    const countryProducts = await Promise.all(promises)

    return countryProducts
      .flatMap((countryData) =>
        countryData.products.map((product) => ({
          countryCode: countryData.country,
          handle: product.handle,
        }))
      )
      .filter((param) => param.handle)
  } catch (error) {
    console.error(
      `Failed to generate static paths for product pages: ${error instanceof Error ? error.message : "Unknown error"
      }.`
    )
    return []
  }
}

// Keep genuine missing products as 404s. Resolve legacy spellings only when
// Medusa confirms the replacement in the same market.
async function resolveProduct(countryCode: string, handle: string) {
  const region = await getRegion(countryCode)
  if (!region) notFound()

  const find = async (slug: string) => {
    const { response } = await listProducts({
      countryCode,
      queryParams: { handle: slug },
    })
    return response.products.find((item) => item.handle === slug)
  }

  const product = await find(handle)
  if (product) return { product, region }

  const lower = handle.toLowerCase()
  if (handle !== lower && /^[a-z0-9_-]+$/.test(lower) && await find(lower)) {
    permanentRedirect("/" + countryCode + "/products/" + lower)
  }
  if (lower === "lc1d326m7c") {
    const series = await find("tesys-d-series")
    if (series?.variants?.some((variant) => variant.sku?.toLowerCase() === lower)) {
      permanentRedirect("/" + countryCode + "/products/tesys-d-series")
    }
  }
  notFound()
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { countryCode, handle } = await props.params
  const { product } = await resolveProduct(countryCode, handle)

  // Only the primary English SKU is submitted in the sitemap.
  const productUrl = getCanonicalUrl(`/products/${handle}`, "cn")
  const fallbackDescription = `${product.title}. View product specifications, availability, and purchasing details from Toast Duck Store.`
  const copy = catalogPage("products", handle)
  const showPrice = copy?.keyword.endsWith(" price") && product.variants?.some(
    (variant) => (variant.calculated_price?.calculated_amount ?? 0) > 0 &&
      variant.calculated_price?.currency_code
  )
  const title = productName(product) + (showPrice ? " Price" : "")
  const description = copy?.description ?? (product.description
    ? product.description.slice(0, 160).trim()
    : fallbackDescription)
  const socialTitle = `${title} | Toast Duck Store`
  const images = product.thumbnail ? [{ url: product.thumbnail }] : []

  return {
    title,
    description,
    keywords: [copy?.keyword ?? product.title],
    twitter: { card: "summary_large_image", title: socialTitle, description, images },
    openGraph: {
      title: socialTitle,
      description,
      url: productUrl,
      images,
      type: "website",
    },
    alternates: {
      canonical: productUrl,
    },
  }
}

export default async function ProductPage(props: Props) {
  const params = await props.params
  const { product: pricedProduct, region } = await resolveProduct(params.countryCode, params.handle)

  return (
    <>
      <BreadcrumbSchema
        countryCode={params.countryCode}
        items={[
          { name: "Products", url: "/store" },
          { name: productName(pricedProduct) },
        ]}
      />
      <ProductSchema product={pricedProduct} region={region} countryCode={params.countryCode} />
      <ProductTemplate
        product={pricedProduct}
        region={region}
        countryCode={params.countryCode}
      />
    </>
  )
}
