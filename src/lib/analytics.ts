"use client"

import { GA_MEASUREMENT_ID } from "@lib/config"
import type { HttpTypes } from "@medusajs/types"

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

// Next initializes gtag after hydration. Wait for its config command before
// sending early events, and stop retrying if the script is blocked.
function sendEvent(name: string, payload: object) {
  if (typeof window === "undefined" || !GA_MEASUREMENT_ID) return

  let delay = 100
  const send = () => {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, payload)
    } else if (delay <= 12800) {
      window.setTimeout(send, delay)
      delay *= 2
    }
  }
  send()
}

// Medusa prices are already in major currency units. Only remove floating
// point noise, preserving fractional unit prices and non-USD currencies.
const amount = (value: number) => Number(value.toPrecision(15))

type PricedVariant = HttpTypes.StoreProductVariant & {
  prices?: { currency_code?: string; amount: number }[]
}

function trackProduct(
  name: "view_item" | "add_to_cart",
  product: HttpTypes.StoreProduct,
  variant: PricedVariant | undefined,
  quantity: number,
  region?: HttpTypes.StoreRegion
) {
  const calculated = variant?.calculated_price
  const currencyCode = calculated?.currency_code || region?.currency_code
  const fallback = currencyCode
    ? variant?.prices?.find(
        (p) => p.currency_code?.toUpperCase() === currencyCode.toUpperCase()
      )
    : variant?.prices?.[0]
  const currency = (
    currencyCode ||
    fallback?.currency_code ||
    "USD"
  ).toUpperCase()
  const price = calculated?.calculated_amount ?? fallback?.amount
  const item = {
    item_id: product.id,
    item_name: product.title,
    item_variant: variant?.title || variant?.id || "",
    price,
    currency,
    quantity,
  }

  sendEvent(name, {
    currency,
    value: price == null ? undefined : amount(price * quantity),
    items: [item],
  })
}

export const trackViewItem = (
  product: HttpTypes.StoreProduct,
  variant?: HttpTypes.StoreProductVariant,
  region?: HttpTypes.StoreRegion
) => trackProduct("view_item", product, variant, 1, region)

export const trackAddToCart = (
  product: HttpTypes.StoreProduct,
  variant: HttpTypes.StoreProductVariant,
  quantity = 1,
  region?: HttpTypes.StoreRegion
) => trackProduct("add_to_cart", product, variant, quantity, region)

function merchandise(
  source: HttpTypes.StoreCart | HttpTypes.StoreOrder,
  region?: HttpTypes.StoreRegion
) {
  const currency = (
    source.currency_code ||
    region?.currency_code ||
    "USD"
  ).toUpperCase()
  const items = (source.items ?? []).map((item) => ({
    item_id: item.product_id,
    item_name: item.product?.title || item.title,
    item_variant: item.variant?.title || "",
    price:
      item.total != null && item.tax_total != null && item.quantity > 0
        ? amount((item.total - item.tax_total) / item.quantity)
        : item.unit_price,
    currency,
    quantity: item.quantity,
  }))

  // GA4 value excludes tax and shipping and includes item discounts.
  const value =
    source.item_total != null && source.item_tax_total != null
      ? source.item_total - source.item_tax_total
      : items.length
      ? items.reduce((sum, item) => sum + item.price * item.quantity, 0)
      : (source.total ?? 0) - (source.tax_total ?? 0) - netShipping(source)
  return { currency, value: amount(value), items }
}

function netShipping(source: HttpTypes.StoreCart | HttpTypes.StoreOrder) {
  return amount((source.shipping_total ?? 0) - (source.shipping_tax_total ?? 0))
}

export const trackBeginCheckout = (
  cart: HttpTypes.StoreCart,
  region?: HttpTypes.StoreRegion
) => sendEvent("begin_checkout", merchandise(cart, region))

export const trackPurchase = (
  order: HttpTypes.StoreOrder,
  region?: HttpTypes.StoreRegion
) => {
  sendEvent("purchase", {
    transaction_id: order.id,
    ...merchandise(order, region),
    tax: order.tax_total ?? 0,
    shipping: netShipping(order),
  })
}
