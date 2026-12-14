import { listProductsWithSort } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import Link from "next/link"
import ProductImage from "../product-image"

interface HotProps {
  countryCode?: string
}

const Hot = async ({ countryCode = "us" }: HotProps) => {
  // 获取区域信息
  const region = await getRegion(countryCode)

  if (!region) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
        <p className="text-gray-500">Loading failed</p>
      </div>
    )
  }

  // 获取产品数据（按销售数量排序）
  const {
    response: { products },
  } = await listProductsWithSort({
    page: 1,
    queryParams: {
      limit: 8,
    },
    sortBy: "sales_count",
    countryCode,
  })

  // 辅助函数：格式化价格（PC端完整格式）
  const formatPrice = (product: HttpTypes.StoreProduct) => {
    try {
      const { cheapestPrice } = getProductPrice({ product })

      if (!cheapestPrice) {
        return "Price unavailable"
      }

      return `${cheapestPrice.calculated_price}`
    } catch (error) {
      return "Price unavailable"
    }
  }

  // 辅助函数：格式化价格（移动端简短格式）
  const formatPriceShort = (product: HttpTypes.StoreProduct) => {
    try {
      const { cheapestPrice } = getProductPrice({ product })

      if (!cheapestPrice) {
        return "N/A"
      }

      const priceStr = cheapestPrice.calculated_price
      const priceWithoutDecimals = priceStr.replace(/\.\d+$/, "")
      return `${priceWithoutDecimals}+`
    } catch (error) {
      return "N/A"
    }
  }

  // 辅助函数：获取产品图片
  const getProductImage = (product: HttpTypes.StoreProduct) => {
    if (product.images && product.images.length > 0) {
      return product.images[0].url
    }
    return "https://images.toastduck.com/default-01KPA529T747DE7ZV6D72A56TX.png"
  }

  // 辅助函数：获取产品描述
  const getProductSubtitle = (product: HttpTypes.StoreProduct) => {
    return product.subtitle || (product.description ? product.description.substring(0, 50) + "..." : " ")
  }

  // 辅助函数：生成颜色选项（基于产品变体或默认颜色）
  const getProductColors = (product: HttpTypes.StoreProduct) => {
    // 如果产品有多个变体，可以基于变体生成颜色
    if (product.variants && product.variants.length > 1) {
      return product.variants.slice(0, 4).map((_, index) => {
        const colors = ["#000", "#e5e7eb", "#06b6d4", "#c084fc"]
        return colors[index] || "#000"
      })
    }

    // 默认颜色组合
    const defaultColors = [
      ["#000", "#e5e7eb", "#06b6d4"],
      ["#6366f1", "#e5e7eb", "#06b6d4", "#000"],
      ["#000", "#e5e7eb", "#06b6d4"],
      ["#e5e7eb", "#c084fc", "#fbbf24", "#f59e0b"]
    ]

    return defaultColors[Math.floor(Math.random() * defaultColors.length)]
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            {/* <h1 className="text-2xl
             font-bold text-gray-900">Hot Sales</h1> */}
          </div>
          <Link href={`/${countryCode}/store?sortBy=sales_count`} className="flex items-center text-gray-500 hover:text-gray-700 cursor-pointer">
            <span className="text-sm">View all</span>
            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg p-6 h-full flex flex-col justify-center items-center text-center">
              <div className="mb-4">
                {/* <h2 className="text-xl font-bold text-gray-900 mb-2">Hot Sales</h2> */}
                {/* <div className="w-8 h-1 bg-orange-500 mx-auto mb-4"></div> */}

                <ProductImage
                  src="https://images.toastduck.com/hot_sales-01KPA4FZHH6V31NZF0A85HQ9V5.jpg"
                  alt="hot sales"
                  className="w-48 h-60 object-cover rounded-lg"
                />
              </div>
              <div className="mt-10">
                <h2 className="text-xl font-bold text-gray-900 mb-2">Best sellers from trusted brands</h2>
                {/* <p className="text-sm text-gray-600">Best sellers from trusted brands</p> */}
                <div className="w-8 h-1 bg-orange-500 mx-auto mb-4"></div>
              </div>
            </div>
          </div>

          {/* Product grid */}
          <div className="lg:col-span-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product) => {
                const colors = getProductColors(product)
                const productImage = getProductImage(product)
                const subtitle = getProductSubtitle(product)
                const price = formatPrice(product)
                const priceShort = formatPriceShort(product)
                const conditionLabels = [
                  ...(product.tags?.some((tag) => tag.value === "second-hand") ? ["USED"] : []),
                  ...(product.tags?.some((tag) => tag.value === "refurbished") ? ["REFURBISHED"] : []),
                ]

                return (
                  <Link
                    key={product.id}
                    href={`/${countryCode}/products/${product.handle}`}
                    className="block"
                  >
                    <div className="bg-white rounded-lg border border-[#e7eaeb] p-4 hover:shadow-md transition-shadow duration-200 cursor-pointer h-full min-h-[360px] flex flex-col relative">
                      {/* Product image */}
                      {conditionLabels.length > 0 && (
                        <div className="absolute left-6 top-6 z-10 flex flex-wrap gap-1.5">
                          {conditionLabels.map((label) => (
                            <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-[#26363f]/95 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-white shadow-sm">
                              <span className="h-1.5 w-1.5 rounded-full bg-[#f0b35b]" aria-hidden="true" />
                              {label}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="mb-4 flex justify-center flex-shrink-0">
                        <ProductImage
                          src={productImage}
                          alt={product.title}
                          className="w-full aspect-square object-contain rounded-md bg-[#f6f7f6]"
                        />
                      </div>

                      {/* Product info */}
                      <div className="text-center flex-1 flex flex-col justify-between min-h-0">
                        <div>
                          <h3 className="font-medium text-gray-900 mb-2 text-sm line-clamp-2">{product.title}</h3>
                          <p className="text-xs text-gray-600 mb-3 line-clamp-2 leading-tight">{subtitle}</p>
                        </div>

                        <div className="flex-shrink-0">
                          {/* Color options */}
                          <div className="flex justify-center space-x-1 mb-3 hidden">
                            {colors.map((color, index) => (
                              <div
                                key={index}
                                className="w-4 h-4 rounded-full border border-gray-300"
                                style={{ backgroundColor: color }}
                              ></div>
                            ))}
                          </div>

                          {/* Price */}
                          <div className="flex justify-center items-center">
                            <span className="text-orange-500 font-semibold text-base lg:text-sm">
                              <span className="lg:hidden">{priceShort}</span>
                              <span className="hidden lg:inline">{price}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Hot

