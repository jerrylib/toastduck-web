import { HttpTypes } from "@medusajs/types"
import { catalogPage } from "@lib/util/catalog-seo"
import { Suspense } from "react"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import RefinementList from "@modules/store/components/refinement-list"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import PaginatedProducts from "@modules/store/templates/paginated-products"

export default function CategoryTemplate({
  category,
  sortBy,
  page,
  countryCode,
  q,
  tags,
  selectedCategoryId,
  selectedCollectionId,
  categories,
  collections,
}: {
  category: HttpTypes.StoreProductCategory
  sortBy?: SortOptions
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
  const categoryId = selectedCategoryId === "all"
    ? undefined
    : selectedCategoryId || category.id
  const collectionId = selectedCollectionId === "all" ? undefined : selectedCollectionId

  const parents: HttpTypes.StoreProductCategory[] = []
  const getParents = (current: HttpTypes.StoreProductCategory) => {
    if (current.parent_category) {
      parents.unshift(current.parent_category)
      getParents(current.parent_category)
    }
  }
  getParents(category)
  const isCircuitBreakerCategory = category.handle.toLowerCase() === "circuit-breaker"
  const copy = catalogPage("categories", category.handle)

  return (
    <div className="content-container flex flex-col py-6" data-testid="category-container">
      <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap gap-2 text-xs text-[#87939b]">
        <LocalizedClientLink href="/store" className="hover:text-[#df493e]">All products</LocalizedClientLink>
        {parents.map((parent) => (
          <span key={parent.id}>/ <LocalizedClientLink href={`/categories/${parent.handle}`} className="hover:text-[#df493e]">{parent.name}</LocalizedClientLink></span>
        ))}
        <span>/ <span className="text-[#526168]">{copy?.heading ?? category.name}</span></span>
      </nav>
      <h1 className="mb-2 text-2xl-semi" data-testid="category-page-title">
        {copy?.heading ?? (isCircuitBreakerCategory ? "Industrial Circuit Breakers" : category.name)}
      </h1>
      {category.description && category.description !== copy?.description && <p className="mb-5 max-w-3xl text-sm leading-6 text-[#69777e]">{category.description}</p>}
      <section className="mb-5 max-w-3xl text-sm leading-6 text-[#69777e]">
        {!copy && !category.description && (
          <p>Browse {category.name} models and compare product specifications before selecting a component for your application.</p>
        )}
        <p>
          {copy?.description ?? (isCircuitBreakerCategory
            ? "Find circuit breakers from ABB, Schneider Electric, Siemens and other brands. Compare rated current, pole count, breaking capacity and trip characteristics before choosing a model."
            : category.name.toLowerCase().includes("breaker")
              ? "When comparing breakers, check rated current, pole count, breaking capacity and trip characteristics against your system requirements."
              : "For selection, compare rated voltage, current, dimensions and applicable standards on each product page. Confirm compatibility with your equipment before ordering.")}
        </p>
      </section>
      {category.category_children && category.category_children.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {category.category_children.map((child) => (
            <LocalizedClientLink key={child.id} href={`/categories/${child.handle}`} className="rounded-full border border-[#dfe4e6] px-3 py-1.5 text-xs text-[#394951] hover:border-[#df493e] hover:text-[#b63b32]">
              {child.name}
            </LocalizedClientLink>
          ))}
        </div>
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
      <Suspense fallback={<SkeletonProductGrid numberOfProducts={category.products?.length ?? 8} />}>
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
