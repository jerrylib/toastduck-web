import { Text } from "@medusajs/ui"
import { listProducts } from "@lib/data/products"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"

export default async function ProductPreview({
  product,
  isFeatured,
  region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  // const pricedProduct = await listProducts({
  //   regionId: region.id,
  //   queryParams: { id: [product.id!] },
  // }).then(({ response }) => response.products[0])

  // if (!pricedProduct) {
  //   return null
  // }

  const { cheapestPrice } = getProductPrice({
    product,
  })
  const conditionLabels = [
    ...(product.tags?.some((tag) => tag.value === "second-hand") ? ["USED"] : []),
    ...(product.tags?.some((tag) => tag.value === "refurbished") ? ["REFURBISHED"] : []),
  ]

  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group">
      <div data-testid="product-wrapper" className="group relative h-full rounded-lg border border-[#e7eaeb] p-2.5 transition hover:border-[#d9a09c] hover:shadow-md sm:p-3">
        <div className="aspect-square overflow-hidden rounded-md bg-[#f6f7f6] [&_img]:!h-full [&_img]:!w-full [&_img]:!object-contain">
        <Thumbnail
          thumbnail={product.thumbnail}
          images={product.images}
          size="full"
          isFeatured={isFeatured}
          alt={product.title}
        />
        </div>
        {conditionLabels.length > 0 && (
          <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
            {conditionLabels.map((label) => (
              <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-[#26363f]/95 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-white shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f0b35b]" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        )}
        <div className="mt-2.5 flex min-h-[98px] flex-col gap-1">
          <Text className="line-clamp-2 min-h-9 text-[13px] font-medium leading-[18px] text-[#26363f]" data-testid="product-title">
            {product.title}
          </Text>
          {product.description && (
            <p className="line-clamp-2 text-[11px] leading-4 text-[#77838a]">
              {product.description}
            </p>
          )}
          <div className="mt-auto flex items-center gap-x-2 pt-1 text-[13px] font-semibold text-[#df493e]">
            {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          </div>
        </div>
      </div>
    </LocalizedClientLink>
  )
}
