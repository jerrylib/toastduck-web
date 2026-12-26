import { HttpTypes } from "@medusajs/types"
import { catalogPage } from "@lib/util/catalog-seo"
import { Suspense } from "react"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@modules/store/components/refinement-list"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import PaginatedProducts from "@modules/store/templates/paginated-products"

export default function CollectionTemplate({
  sortBy,
  collection,
  page,
  countryCode,
  q,
  tags,
  selectedCategoryId,
  selectedCollectionId,
  categories,
  collections,
}: {
  sortBy?: SortOptions
  collection: HttpTypes.StoreCollection
  page?: string
  countryCode: string
  q?: string
  tags?: string
  selectedCategoryId?: string
  selectedCollectionId?: string
  categories: HttpTypes.StoreProductCategory[]
  collections: HttpTypes.StoreCollection[]
}) {
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"
  const categoryId = selectedCategoryId === "all" ? undefined : selectedCategoryId
  const collectionId = selectedCollectionId === "all"
    ? undefined
    : selectedCollectionId || collection.id
  const isAbbCollection = collection.handle.toLowerCase() === "abb"
  const copy = catalogPage("collections", collection.handle)

  return (
    <div className="content-container flex flex-col py-6">
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap gap-2 text-xs text-[#87939b]">
        <LocalizedClientLink href="/store" className="hover:text-[#df493e]">All products</LocalizedClientLink>
        <span>/ <span className="text-[#526168]">{copy?.heading ?? collection.title}</span></span>
      </nav>
      <h1 className="mb-2 text-2xl-semi">
        {copy?.heading ?? (isAbbCollection ? "ABB Circuit Breakers & Components" : collection.title)}
      </h1>
      {copy && (
        <p className="mb-5 max-w-3xl text-sm leading-6 text-[#69777e]">{copy.description}</p>
      )}
      {isAbbCollection && (
        <p className="mb-5 max-w-3xl text-sm leading-6 text-[#69777e]">
          Browse ABB circuit breakers and other electrical components. Compare model specifications to find a suitable part for your application.
        </p>
      )}
      <RefinementList
        sortBy={sort}
        q={q}
        tags={tags}
        categoryId={categoryId}
        collectionId={collectionId}
        categories={categories}
        collections={collections}
      />
      <Suspense fallback={<SkeletonProductGrid numberOfProducts={collection.products?.length ?? 8} />}>
        <PaginatedProducts
          sortBy={sort}
          page={pageNumber}
          categoryId={categoryId}
          collectionId={collectionId}
          countryCode={countryCode}
          q={q}
          tags={tags}
        />
      </Suspense>
    </div>
  )
}
