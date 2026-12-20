"use server"

import { sdk } from "@lib/config"
import { getAuthHeaders } from "./cookies"

export type ReviewPage = {
  reviews: {
    id: string
    first_name: string
    last_name: string
    rating: number
    content: string
    title?: string | null
    created_at: string
  }[]
  count: number
  average_rating: number
}

export async function getProductReviews(productId: string, offset = 0) {
  try {
    return await sdk.client.fetch<ReviewPage>(
      `/store/products/${encodeURIComponent(productId)}/reviews`,
      { query: { limit: 10, offset }, cache: "no-store" }
    )
  } catch {
    return null
  }
}

export async function getReviewedProducts(orderId: string) {
  try {
    const response = await sdk.client.fetch<{ reviewed_product_ids: string[] }>(
      "/store/reviews",
      {
        query: { order_id: orderId },
        headers: await getAuthHeaders(),
        cache: "no-store",
      }
    )
    return response.reviewed_product_ids
  } catch {
    return null
  }
}

export async function submitReview(
  orderId: string,
  productId: string,
  rating: number,
  content: string
): Promise<{ submitted: boolean } | { error: string }> {
  try {
    await sdk.client.fetch("/store/reviews", {
      method: "POST",
      headers: await getAuthHeaders(),
      body: { order_id: orderId, product_id: productId, rating, content },
      cache: "no-store",
    })
    return { submitted: true }
  } catch (error) {
    const status = (error as { status?: number }).status
    if (status === 409) return { submitted: false }
    if (status === 401)
      return { error: "Please sign in again to leave a review." }
    if (status === 400 || status === 404) {
      return {
        error: "Unable to review this item. Check your order and try again.",
      }
    }
    return { error: "Could not submit your review. Please try again." }
  }
}
