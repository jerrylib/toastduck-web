import { HttpTypes } from "@medusajs/types"
import { getBaseURL } from "@lib/util/env"
import { catalogPage } from "@lib/util/catalog-seo"

export default function ProductSchema({
  product,
  region,
  countryCode
}: {
  product: HttpTypes.StoreProduct,
  region: HttpTypes.StoreRegion,
  countryCode: string
}) {
  const baseUrl = getBaseURL()
  const copy = catalogPage("products", product.handle)
  const variants = product.variants ?? []
  const pricedVariants = variants
    .filter((variant) => typeof variant.calculated_price?.calculated_amount === "number")
    .sort((a, b) =>
      (a.calculated_price?.calculated_amount ?? Infinity) -
      (b.calculated_price?.calculated_amount ?? Infinity)
    )
  const pricedVariant = pricedVariants[0]
  const calculatedPrice = pricedVariant?.calculated_price
  const currencyCode = calculatedPrice?.currency_code?.toUpperCase() || region.currency_code?.toUpperCase()
  const images = product.images?.map((image) => image.url).filter(Boolean) ?? []
  if (!images.length && product.thumbnail) {
    images.push(product.thumbnail)
  }

  const isSecondHand = product.tags?.some((tag) => tag.value === "second-hand")
  const inventoryKnownVariants = variants.filter(
    (variant) => typeof variant.inventory_quantity === "number"
  )
  const availability = inventoryKnownVariants.some(
    (variant) => (variant.inventory_quantity ?? 0) > 0
  )
    ? "https://schema.org/InStock"
    : inventoryKnownVariants.length === variants.length && variants.length > 0
      ? "https://schema.org/OutOfStock"
      : undefined

  const schema: Record<string, any> = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": copy?.heading ?? product.title,
    ...(images.length ? { "image": images } : {}),
    "description": copy?.description ?? (product.description || product.subtitle),
    "sku": pricedVariant?.sku,
    ...(product.metadata?.mpn ? { "mpn": product.metadata.mpn } : {}),
    ...(product.metadata?.brand ? { "brand": {
      "@type": "Brand",
      "name": product.metadata.brand
    } } : {}),
    ...(calculatedPrice && currencyCode ? { "offers": {
      "@type": "Offer",
      "url": `${baseUrl}/${countryCode}/products/${product.handle}`,
      "priceCurrency": currencyCode,
      "price": calculatedPrice.calculated_amount,
      ...(availability ? { "availability": availability } : {}),
      "itemCondition": isSecondHand
        ? "https://schema.org/UsedCondition"
        : "https://schema.org/NewCondition",
      "seller": {
        "@type": "Organization",
        "name": "Toast Duck Store"
      }
    } } : {})
  }

  if (product.metadata?.gtin) {
    schema.gtin = product.metadata.gtin
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}
