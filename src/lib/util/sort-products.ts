import { HttpTypes } from "@medusajs/types"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

interface MinPricedProduct extends HttpTypes.StoreProduct {
  _minPrice?: number
}

/**
 * Helper function to sort products by price until the store API supports sorting by price
 * @param products
 * @param sortBy
 * @returns products sorted by price
 */
export function sortProducts(
  products: HttpTypes.StoreProduct[],
  sortBy: SortOptions
): HttpTypes.StoreProduct[] {
  let sortedProducts = products as MinPricedProduct[]

  if (["price_asc", "price_desc"].includes(sortBy)) {
    // Precompute the minimum price for each product
    sortedProducts.forEach((product) => {
      if (product.variants && product.variants.length > 0) {
        const prices = product.variants
          // 该区域没有价格的变体不参与比价，否则会被当成 0 元排到最前面
          .map((variant) => variant?.calculated_price?.calculated_amount)
          .filter((amount): amount is number => typeof amount === "number")

        product._minPrice = prices.length ? Math.min(...prices) : Infinity
      } else {
        product._minPrice = Infinity
      }
    })

    // Sort products based on the precomputed minimum prices
    sortedProducts.sort((a, b) => {
      const aPrice = a._minPrice ?? Infinity
      const bPrice = b._minPrice ?? Infinity

      // 无价格的商品无论升降序都排最后，避免 Infinity - Infinity = NaN
      if (aPrice === Infinity && bPrice === Infinity) return 0
      if (aPrice === Infinity) return 1
      if (bPrice === Infinity) return -1

      return sortBy === "price_asc" ? aPrice - bPrice : bPrice - aPrice
    })
  }

  if (sortBy === "created_at") {
    sortedProducts.sort((a, b) => {
      return (
        new Date(b.created_at!).getTime() - new Date(a.created_at!).getTime()
      )
    })
  }

  if (sortBy === "updated_at") {
    sortedProducts.sort((a, b) => {
      return (
        new Date(b.updated_at!).getTime() - new Date(a.updated_at!).getTime()
      )
    })
  }

  if (sortBy === "sales_count") {
    sortedProducts.sort((a, b) => {
      const aSales = (a.metadata as Record<string, unknown>)?.sales_count as number | undefined
      const bSales = (b.metadata as Record<string, unknown>)?.sales_count as number | undefined
      const aCount = typeof aSales === "number" ? aSales : 0
      const bCount = typeof bSales === "number" ? bSales : 0
      return bCount - aCount // descending order (best sellers first)
    })
  }

  return sortedProducts
}
