"use server"

import { sdk } from "@lib/config"
import { sortProducts } from "@lib/util/sort-products"
import { HttpTypes } from "@medusajs/types"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import { getAuthHeaders, getCacheOptions } from "./cookies"
import { getRegion, retrieveRegion } from "./regions"

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
  regionId,
  revalidate,
}: {
  pageParam?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
  countryCode?: string
  regionId?: string
  /** 缓存时长（秒）；false 表示不缓存，缺省沿用 60 秒 */
  revalidate?: number | false
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> => {
  if (!countryCode && !regionId) {
    throw new Error("Country code or region ID is required")
  }

  const limit = queryParams?.limit || 12
  const _pageParam = Math.max(pageParam, 1)
  const offset = (_pageParam === 1) ? 0 : (_pageParam - 1) * limit;

  let region: HttpTypes.StoreRegion | undefined | null

  if (countryCode) {
    region = await getRegion(countryCode)
  } else {
    region = await retrieveRegion(regionId!)
  }

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("products")),
  }

  // 固定的 tag，用于手动清除缓存
  const fixedTags = ["products-list"]

  return sdk.client
    .fetch<{ products: HttpTypes.StoreProduct[]; count: number }>(
      `/store/products`,
      {
        method: "GET",
        query: {
          limit,
          offset,
          region_id: region?.id,
          fields:
            "*variants.calculated_price,+variants.inventory_quantity,+metadata,+tags",
          ...queryParams,
        },
        headers,
        ...(revalidate === false
          ? { cache: "no-store" as const }
          : {
              next: {
                ...next,
                revalidate: revalidate ?? 60,
                tags: [
                  ...(next.tags || []),
                  ...fixedTags,
                  "categories",
                  "collections",
                ],
              },
            }),
      }
    )
    .then(({ products, count }) => {
      const nextPage = count > offset + limit ? pageParam + 1 : null

      return {
        response: {
          products,
          count,
        },
        nextPage: nextPage,
        queryParams,
      }
    })
}

/**
 * 商品列表接口不返回 `inventory_quantity`，只有商品详情接口在显式要求
 * `+variants.inventory_quantity` 时才会对「开启库存管理」的变体返回数量。
 * 这里按商品 id 批量补全库存，供列表页做「有库存 / 无库存」判断。
 * 每个商品单独缓存（与列表同 tag），后台改动可通过 /api/revalidate 清理。
 */
const INVENTORY_FIELDS = [
  "*variants",
  "+variants.inventory_quantity",
  "+variants.manage_inventory",
  "+variants.allow_backorder",
].join(",")

type VariantStock = {
  id?: string
  manage_inventory?: boolean | null
  allow_backorder?: boolean | null
  inventory_quantity?: number | null
}

export const listVariantStock = async (
  productIds: string[],
  options: { revalidate?: number | false } = {}
): Promise<Record<string, VariantStock[]>> => {
  const { revalidate = 60 } = options

  const result: Record<string, VariantStock[]> = {}
  const queue = [...productIds]
  const concurrency = 10

  const worker = async () => {
    while (queue.length) {
      const id = queue.shift()

      if (!id) {
        break
      }

      // 后端偶发网络抖动，单个商品最多重试 2 次；仍失败则保留未知状态
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const { product } = await sdk.client
            .fetch<{ product: HttpTypes.StoreProduct }>(
              `/store/products/${id}`,
              {
                method: "GET",
                query: { fields: INVENTORY_FIELDS },
                ...(revalidate === false
                  ? { cache: "no-store" as const }
                  : {
                      next: {
                        revalidate,
                        tags: ["products-list", "inventory"],
                      },
                    }),
              }
            )

          result[id] = ((product?.variants ?? []) as VariantStock[]).map(
            (variant) => ({
              id: variant.id,
              manage_inventory: variant.manage_inventory,
              allow_backorder: variant.allow_backorder,
              inventory_quantity: variant.inventory_quantity,
            })
          )
          break
        } catch {
          if (attempt === 2) {
            console.warn("[inventory] failed", id)
          }
          await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)))
        }
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, queue.length) }, () => worker())
  )

  return result
}

type ProductQueryParams = HttpTypes.FindParams &
  HttpTypes.StoreProductParams & { tag_id?: string | string[] }

/**
 * 前端筛选传的是 tag 的 value（如 ?tags=second-hand），Store API 只认 tag_id。
 * 这里把 value 翻译成 id，所有请求共用同一个缓存 tag，后台改完可统一清理。
 */
const resolveTagIds = async (values: string[]): Promise<string[]> => {
  const headers = {
    ...(await getAuthHeaders()),
  }
  const next = {
    ...(await getCacheOptions("product-tags")),
  }

  const groups = await Promise.all(
    values.map((value) =>
      sdk.client
        .fetch<{ product_tags: { id: string; value: string }[] }>(
          `/store/product-tags`,
          {
            method: "GET",
            query: { value, limit: 10 },
            headers,
            next: {
              ...next,
              revalidate: 300,
              tags: [...(next.tags || []), "product-tags"],
            },
          }
        )
        .then(({ product_tags }) =>
          (product_tags || [])
            .filter((tag) => tag.value === value)
            .map((tag) => tag.id)
        )
        .catch(() => [] as string[])
    )
  )

  return groups.flat()
}

/**
 * 排序 + 分页。
 *
 * - created_at / updated_at：Store API 支持 order，直接把排序和分页下推，
 *   覆盖全部商品，页码也是真分页（不再固定 offset 0 再切片）。
 * - price_asc / price_desc / sales_count：接口不支持这两种排序，只能取一个
 *   「较新」的池子在内存里排，count 按池子大小返回，避免翻出空白页。
 */
export const listProductsWithSort = async ({
  page = 1,
  queryParams,
  sortBy = "created_at",
  countryCode,
  tagValues,
  sortPoolSize = 500,
}: {
  page?: number
  queryParams?: ProductQueryParams
  sortBy?: SortOptions
  countryCode: string
  /** tag 的 value 列表，如 ["second-hand"] */
  tagValues?: string[]
  /** 价格 / 销量排序时的内存排序池大小 */
  sortPoolSize?: number
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: ProductQueryParams
}> => {
  const limit = queryParams?.limit || 12
  const pageNumber = Math.max(page, 1)

  const params: ProductQueryParams = { ...queryParams }

  if (tagValues?.length) {
    const tagIds = await resolveTagIds(tagValues)

    // 标签不存在或没有商品，直接返回空，省一次列表请求
    if (!tagIds.length) {
      return {
        response: { products: [], count: 0 },
        nextPage: null,
        queryParams,
      }
    }

    params.tag_id = tagIds
  }

  if (sortBy === "created_at" || sortBy === "updated_at") {
    const { response } = await listProducts({
      pageParam: pageNumber,
      queryParams: {
        ...params,
        order: params.order || `-${sortBy}`,
        limit,
      },
      countryCode,
    })

    const nextPage =
      response.count > pageNumber * limit ? pageNumber + 1 : null

    return { response, nextPage, queryParams }
  }

  // 价格 / 销量：拉一个较新的池子，在内存里排序，再按页切片
  const poolSize = Math.min(Math.max(sortPoolSize, limit), 1000)

  const {
    response: { products, count },
  } = await listProducts({
    pageParam: 1,
    queryParams: {
      ...params,
      order: params.order || "-updated_at",
      limit: poolSize,
    },
    countryCode,
  })

  const sortedProducts = sortProducts(products, sortBy)
  const offset = (pageNumber - 1) * limit
  const paginatedProducts = sortedProducts.slice(offset, offset + limit)

  // 只有池子里的商品是可翻到的，count 要按池子算
  const poolCount = Math.min(count, products.length)

  return {
    response: {
      products: paginatedProducts,
      count: poolCount,
    },
    nextPage: poolCount > pageNumber * limit ? pageNumber + 1 : null,
    queryParams,
  }
}
