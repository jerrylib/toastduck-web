import { Metadata } from "next"
import { catalogPage } from "@lib/util/catalog-seo"
import { notFound } from "next/navigation"

import { getCollectionByHandle, listCollections } from "@lib/data/collections"
import { listCategories } from "@lib/data/categories"
import { listProducts } from "@lib/data/products"
import { listRegions } from "@lib/data/regions"
import { StoreCollection, StoreRegion } from "@medusajs/types"
import CollectionTemplate from "@modules/collections/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

import { getCanonicalUrl, getHreflangAlternates, paginationSEO, listingRobots } from "@lib/util/seo"
import BreadcrumbSchema from "@modules/common/components/breadcrumb-schema"
import ItemListSchema from "@modules/common/components/item-list-schema"

type Props = {
  params: Promise<{ handle: string; countryCode: string }>
  searchParams: Promise<{
    page?: string
    sortBy?: SortOptions
    q?: string
    tags?: string
    category_id?: string
    collection_id?: string
  }>
}

export const PRODUCT_LIMIT = 15

export async function generateStaticParams() {
  const { collections } = await listCollections({
    fields: "id,handle",
  })

  if (!collections) {
    return []
  }

  const countryCodes = await listRegions().then(
    (regions: StoreRegion[]) =>
      regions
        ?.map((r) => r.countries?.map((c) => c.iso_2))
        .flat()
        .filter(Boolean) as string[]
  )

  const collectionHandles = collections.map(
    (collection: StoreCollection) => collection.handle
  )

  const staticParams = countryCodes
    ?.map((countryCode: string) =>
      collectionHandles.map((handle: string | undefined) => ({
        countryCode,
        handle,
      }))
    )
    .flat()

  return staticParams
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const collection = await getCollectionByHandle(params.handle)

  if (!collection) {
    notFound()
  }

  const collectionTitle = collection.title || ""
  const isAbbCollection = params.handle.toLowerCase() === "abb"
  const brandDescriptions: Record<string, string> = {
    schneider: "Browse Schneider Electric products, including electrical protection and power distribution components.",
    abb: "Browse ABB products, including electrical protection and power distribution components.",
    siemens: "Browse Siemens products, including industrial electrical and automation components.",
    chsrme: "Browse Chsrme electrical protection and power distribution products.",
  }

  const handleLower = collectionTitle.toLowerCase()
  let description = `Browse ${collectionTitle} products from Toast Duck Store.`

  for (const [brand, desc] of Object.entries(brandDescriptions)) {
    if (handleLower.includes(brand)) {
      description = desc
      break
    }
  }

  if (isAbbCollection) {
    description = "Browse ABB circuit breakers and electrical components. Compare available models by type and specifications to find a suitable part for your application."
  }

  const collectionPath = `/collections/${params.handle}`
  const search = await props.searchParams
  const { query, suffix } = paginationSEO(search.page)
  const path = collectionPath + query
  const collectionUrl = getCanonicalUrl(path, params.countryCode)
  const alternates = await getHreflangAlternates(path)
  const copy = catalogPage("collections", params.handle)
  const title = copy?.heading ?? (isAbbCollection
    ? "ABB Circuit Breakers & Components"
    : `${collectionTitle} - Electrical Products`)
  if (copy) description = copy.description
  const socialTitle = `${title}${suffix} | Toast Duck Store`

  const metadata = {
    ...listingRobots(search),
    title: title + suffix,
    description: description,
    keywords: copy ? [copy.keyword] : [collectionTitle, "circuit breaker", "MCB", "miniature circuit breaker", "power distribution"],
    twitter: { card: "summary_large_image", title: socialTitle, description },
    openGraph: {
      title: socialTitle,
      description: description,
      url: collectionUrl,
      type: "website",
    },
    alternates: {
      canonical: collectionUrl,
      languages: alternates.languages,
    },
  } as Metadata

  return metadata
}

export default async function CollectionPage(props: Props) {
  const searchParams = await props.searchParams
  const params = await props.params
  const { sortBy, page, q, tags, category_id, collection_id } = searchParams

  const collection = await getCollectionByHandle(params.handle).then(
    (collection: StoreCollection) => collection
  )

  if (!collection) {
    notFound()
  }

  const listName = catalogPage("collections", params.handle)?.heading ?? collection.title
  const [{ response }, categories, { collections }] = await Promise.all([listProducts({
    countryCode: params.countryCode,
    queryParams: { collection_id: [collection.id], limit: 30, fields: "handle,title,thumbnail" } as any,
  }), listCategories({ limit: 100 }), listCollections({ limit: "100" })])

  return (
    <>
      <BreadcrumbSchema
        countryCode={params.countryCode}
        items={[
          { name: "Collections", url: "/store" },
          { name: listName || "" },
        ]}
      />
      <ItemListSchema
        items={response.products}
        listName={listName || "Collection"}
      />
      <CollectionTemplate
        collection={collection}
        page={page}
        sortBy={sortBy}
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
