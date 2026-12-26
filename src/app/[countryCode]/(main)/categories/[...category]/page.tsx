import { Metadata } from "next"
import { catalogPage } from "@lib/util/catalog-seo"
import { notFound } from "next/navigation"

import { getCategoryByHandle, listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { listProducts } from "@lib/data/products"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import CategoryTemplate from "@modules/categories/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

import { getCanonicalUrl, getHreflangAlternates, paginationSEO } from "@lib/util/seo"
import BreadcrumbSchema from "@modules/common/components/breadcrumb-schema"
import ItemListSchema from "@modules/common/components/item-list-schema"

type Props = {
  params: Promise<{ category: string[]; countryCode: string }>
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
    q?: string
    tags?: string
    category_id?: string
    collection_id?: string
  }>
}

export async function generateStaticParams() {
  const product_categories = await listCategories()

  if (!product_categories) {
    return []
  }

  const countryCodes = await listRegions().then((regions: StoreRegion[]) =>
    regions?.map((r) => r.countries?.map((c) => c.iso_2)).flat()
  )

  const categoryHandles = product_categories.map(
    (category: any) => category.handle
  )

  const staticParams = countryCodes
    ?.map((countryCode: string | undefined) =>
      categoryHandles.map((handle: any) => ({
        countryCode,
        category: [handle],
      }))
    )
    .flat()

  return staticParams
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  try {
    const productCategory = await getCategoryByHandle(params.category)
    const categoryName = productCategory.name || ""
    const categoryHandle = params.category[params.category.length - 1]?.toLowerCase()
    const isCircuitBreakerCategory = categoryHandle === "circuit-breaker"

    const copy = catalogPage("categories", productCategory.handle)
    const title = copy?.heading ?? (isCircuitBreakerCategory
      ? "Industrial Circuit Breakers Supplier"
      : categoryName + " - Circuit Breakers & Power Distribution")

    const description = copy?.description ?? (isCircuitBreakerCategory
      ? "Shop industrial circuit breakers from ABB, Schneider Electric, Siemens and other brands. Compare model specifications and find parts for your application."
      : productCategory.description ||
        `Browse ${categoryName} products from Toast Duck Store.`)

    const categoryPath = `/categories/${params.category.join("/")}`
    const { query, suffix } = paginationSEO((await props.searchParams).page)
    const path = categoryPath + query
    const categoryUrl = getCanonicalUrl(path, params.countryCode)
    const alternates = await getHreflangAlternates(path)
    const socialTitle = `${title}${suffix} | Toast Duck Store`

    return {
      title: title + suffix,
      description,
      keywords: copy ? [copy.keyword] : [categoryName, "circuit breaker", "MCB", "power distribution", "electrical components"],
      twitter: { card: "summary_large_image", title: socialTitle, description },
      openGraph: {
        title: socialTitle,
        description,
        url: categoryUrl,
        type: "website",
      },
      alternates: {
        canonical: categoryUrl,
        languages: alternates.languages,
      },
    }
  } catch (error) {
    notFound()
  }
}

export default async function CategoryPage(props: Props) {
  const searchParams = await props.searchParams
  const params = await props.params
  const { sortBy, page, q, tags, category_id, collection_id } = searchParams

  const productCategory = await getCategoryByHandle(params.category)

  if (!productCategory) {
    notFound()
  }

  const listName = catalogPage("categories", productCategory.handle)?.heading ?? productCategory.name
  const [{ response }, categories, { collections }] = await Promise.all([listProducts({
    countryCode: params.countryCode,
    queryParams: { category_id: [productCategory.id], limit: 30, fields: "handle,title,thumbnail" } as any,
  }), listCategories({ limit: 100 }), listCollections({ limit: "100" })])

  return (
    <>
      <BreadcrumbSchema
        countryCode={params.countryCode}
        items={[
          { name: "Categories", url: "/store" },
          { name: listName || "" },
        ]}
      />
      <ItemListSchema
        items={response.products}
        listName={listName || "Category"}
        countryCode={params.countryCode}
      />
      <CategoryTemplate
        category={productCategory}
        sortBy={sortBy}
        page={page}
        countryCode={params.countryCode}
        q={q}
        tags={tags}
        selectedCategoryId={category_id}
        selectedCollectionId={collection_id}
        categories={categories}
        collections={collections}
      />
    </>
  )
}
