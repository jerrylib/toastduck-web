"use client"

import { useEffect, useRef } from "react"
import { HttpTypes } from "@medusajs/types"
import { trackPurchase } from "@lib/analytics"

type PurchaseAnalyticsProps = {
  order: HttpTypes.StoreOrder
  region?: HttpTypes.StoreRegion
}

export default function PurchaseAnalytics({
  order,
  region,
}: PurchaseAnalyticsProps) {
  const queuedOrder = useRef<string | null>(null)

  useEffect(() => {
    if (order?.id && queuedOrder.current !== order.id) {
      trackPurchase(order, region)
      queuedOrder.current = order.id
    }
  }, [order, region])

  return null
}
