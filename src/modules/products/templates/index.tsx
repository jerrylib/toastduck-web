import React, { Suspense } from "react"
import { productName } from "@lib/util/catalog-seo"

import ImageGallery from "@modules/products/components/image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductReviews from "@modules/reviews/product-reviews"
import ProductInfo from "@modules/products/templates/product-info"
import ProductAnalytics from "@modules/products/components/product-analytics"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"
import ProductActionsWrapper from "./product-actions-wrapper"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  return (
    <>
      <ProductAnalytics product={product} region={region} />
      <div className="content-container py-6" data-testid="product-container">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#87939b]">
          <LocalizedClientLink href="/" className="hover:text-[#26363f]">Home</LocalizedClientLink>
          <span>/</span>
          <LocalizedClientLink href="/store" className="hover:text-[#26363f]">Products</LocalizedClientLink>
          {product.collection && <><span>/</span><LocalizedClientLink href={`/collections/${product.collection.handle}`} className="hover:text-[#26363f]">{product.collection.title}</LocalizedClientLink></>}
          <span>/</span><span className="max-w-[260px] truncate text-[#526168]">{productName(product)}</span>
        </nav>
        <section className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.9fr)_280px] lg:gap-8">
          <ImageGallery images={product?.images || []} productTitle={productName(product)} tags={product.tags} />
          <ProductInfo product={product} />
          <aside className="flex flex-col gap-4 lg:sticky lg:top-28">
            <ProductOnboardingCta />
            <Suspense fallback={<ProductActions disabled product={product} region={region} />}>
              <ProductActionsWrapper id={product.id} region={region} />
            </Suspense>
          </aside>
        </section>
        <section className="mt-10 border-t border-[#e6eaec] pt-6">
          <h2 className="mb-4 text-lg font-semibold text-[#172832]">Specifications &amp; shipping</h2>
          <ProductTabs product={product} />
        </section>
        <Suspense fallback={null}>
          <ProductReviews productId={product.id} />
        </Suspense>
      </div>
      <div
        className="content-container my-16 small:my-32"
        data-testid="related-products-container"
      >
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </div>
    </>
  )
}

export default ProductTemplate
