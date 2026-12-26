import { Suspense } from "react"
import { catalogPage } from "@lib/util/catalog-seo"
import { ReviewSummary } from "@modules/reviews/product-reviews"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export default function ProductInfo({ product }: { product: HttpTypes.StoreProduct }) {
  const copy = catalogPage("products", product.handle)
  const conditionLabels = [
    ...(product.tags?.some((tag) => tag.value === "second-hand") ? ["USED"] : []),
    ...(product.tags?.some((tag) => tag.value === "refurbished") ? ["REFURBISHED"] : []),
  ]
  const specifications = [
    ["Model", product.variants?.[0]?.sku],
    ["Type", product.type?.value],
    ["Material", product.material],
    ["Country of origin", product.origin_country],
    ["Weight", product.weight ? `${product.weight} g` : undefined],
    ["Condition", conditionLabels.length ? conditionLabels.join(" · ") : undefined],
  ].filter((item): item is [string, string] => Boolean(item[1]))

  return (
    <div id="product-info" className="min-w-0">
      {product.collection && (
        <LocalizedClientLink
          href={`/collections/${product.collection.handle}`}
          className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#df493e] hover:text-[#b63b32]"
        >
          {product.collection.title}
        </LocalizedClientLink>
      )}
      <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight text-[#172832] sm:text-[30px]" data-testid="product-title">
        {copy?.heading ?? product.title}
      </h1>
      <Suspense fallback={null}>
        <ReviewSummary productId={product.id} />
      </Suspense>
      <p className="mt-2 text-xs text-[#77848a]">
        {product.variants?.[0]?.sku ? `Part No. ${product.variants[0].sku}` : product.handle}
        {product.type?.value ? `　·　${product.type.value}` : ""}
      </p>
      {conditionLabels.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {conditionLabels.map((label) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-[#fff5e8] px-3 py-1.5 text-[10px] font-semibold tracking-wide text-[#94621d]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#de9b38]" /> {label}
            </span>
          ))}
        </div>
      )}
      {(copy || product.description) && (
        <div className="mt-5 border-t border-[#e9edef] pt-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-[#6f7d83]">Overview</h2>
          {copy && (
            <p className="mt-2 text-[13px] leading-6 text-[#4c5b62]">{copy.description}</p>
          )}
          {product.description && product.description !== copy?.description && (
            <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-6 text-[#4c5b62]" data-testid="product-description">
              {product.description}
            </p>
          )}
        </div>
      )}
      {specifications.length > 0 && (
        <div className="mt-5 border-t border-[#e9edef] pt-4">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#6f7d83]">Key specifications</h2>
          <dl className="divide-y divide-[#edf0f1]">
            {specifications.slice(0, 5).map(([label, value]) => (
              <div key={label} className="grid grid-cols-[minmax(110px,1fr)_1fr] gap-3 py-2 text-xs">
                <dt className="text-[#87939b]">{label}</dt>
                <dd className="font-medium text-[#293941]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  )
}
