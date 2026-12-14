import { Metadata } from "next"

import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import StoreTemplate from "@modules/store/templates"
import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { getCanonicalUrl, getHreflangAlternates } from "@lib/util/seo"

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
  const canonicalUrl = getCanonicalUrl("/store", params.countryCode)
  const alternates = await getHreflangAlternates("/store")

  return {
    title: "All Products | Power Distribution Components | Toast Duck Store",
    description: "Browse circuit breakers, automation equipment and power distribution products from ABB, Schneider Electric, Siemens and other brands.",
    keywords: ["circuit breaker", "MCB", "power distribution", "Schneider Electric", "ABB", "Siemens", "electrical components", "industrial automation"],
    openGraph: {
      title: "All Products | Power Distribution Components | Toast Duck Store",
      description: "Browse circuit breakers, automation equipment and power distribution products from ABB, Schneider Electric, Siemens and other brands.",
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
