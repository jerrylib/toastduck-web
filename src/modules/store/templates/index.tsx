import { Suspense } from "react"

import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@modules/store/components/refinement-list"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

import PaginatedProducts from "./paginated-products"
import { HttpTypes } from "@medusajs/types"

const StoreTemplate = ({
  sortBy,
  page,
  countryCode,
  q,
  tags,
  categoryId,
  collectionId,
  categories,
  collections,
}: {
  sortBy?: SortOptions
  page?: string
  countryCode: string
  q?: string
  tags?: string
  categoryId?: string
  collectionId?: string
  categories: HttpTypes.StoreProductCategory[]
  collections: HttpTypes.StoreCollection[]
}) => {
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"

  return (
    <div
      className="flex flex-col py-6 content-container"
      data-testid="category-container"
    >
      <div className="w-full">
        <div className="mb-5 flex items-end justify-between">
          <h1 className="text-2xl-semi" data-testid="store-page-title">All products</h1>
        </div>
        <RefinementList sortBy={sort} q={q} tags={tags} categoryId={categoryId} collectionId={collectionId} categories={categories} collections={collections} />
        <Suspense fallback={<SkeletonProductGrid />}>
          <PaginatedProducts
            sortBy={sort}
            page={pageNumber}
            countryCode={countryCode}
            q={q}
            tags={tags}
            categoryId={categoryId}
            collectionId={collectionId}
          />
        </Suspense>
      </div>
    </div>
  )
}

export default StoreTemplate
