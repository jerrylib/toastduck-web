import { Metadata } from "next"

import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import StoreTemplate from "@modules/store/templates"
import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { getCanonicalUrl, getHreflangAlternates, paginationSEO, listingRobots } from "@lib/util/seo"

type Props = {
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
    q?: string
    tags?: string
    category_id?: string
    collection_id?: string
  }>
  params: Promise<{
    countryCode: string
  }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const search = await props.searchParams
  const { query, suffix } = paginationSEO(search.page)
  const path = "/store" + query
  const canonicalUrl = getCanonicalUrl(path, params.countryCode)
  const alternates = await getHreflangAlternates(path)

  return {
    ...listingRobots(search),
    title: "Industrial Circuit Breakers & Parts" + suffix,
    description: "Browse industrial circuit breakers and electrical components from ABB, Schneider Electric and Siemens. Compare products by brand, category and model.",
    keywords: ["circuit breaker", "MCB", "power distribution", "Schneider Electric", "ABB", "Siemens", "electrical components", "industrial automation"],
    openGraph: {
      title: "Industrial Circuit Breakers & Parts | Toast Duck Store",
      description: "Browse industrial circuit breakers and electrical components from ABB, Schneider Electric and Siemens. Compare products by brand, category and model.",
      type: "website",
      url: canonicalUrl,
      images: [
        {
          url: "https://images.toastduck.com/IMG_2039_20191017-235429_1080x-01KPA9TZR3Y88K9ZN452VE0SEE.webp",
          width: 1080,
          height: 690,
          alt: "Toast Duck Store - Power Distribution Components",
        },
      ],
    },
    alternates: {
      canonical: canonicalUrl,
      languages: alternates.languages,
    },
  }
}

type Params = {
  searchParams: Promise<{
    sortBy?: SortOptions
    page?: string
    q?: string
    tags?: string
    category_id?: string
    collection_id?: string
  }>
  params: Promise<{
    countryCode: string
  }>
}

export default async function StorePage(props: Params) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { sortBy, page, q, tags, category_id, collection_id } = searchParams
  const [categories, { collections }] = await Promise.all([
    listCategories({ limit: 100 }),
    listCollections({ limit: "100" }),
  ])

  return (
    <StoreTemplate
      sortBy={sortBy}
      page={page}
      countryCode={params.countryCode}
      q={q}
      tags={tags}
      categoryId={category_id}
      collectionId={collection_id}
      categories={categories}
      collections={collections}
    />
  )
}
