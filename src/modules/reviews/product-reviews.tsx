import { cache } from "react"
import { getProductReviews } from "@lib/data/reviews"
import ReviewList from "./review-list"
import Stars from "./stars"

const firstPage = cache((id: string) => getProductReviews(id))

export async function ReviewSummary({ productId }: { productId: string }) {
  const page = await firstPage(productId)
  if (!page?.count) return null

  return (
    <a
      href="#reviews"
      className="mt-2 inline-flex items-center gap-2 text-sm text-[#526168] hover:underline"
    >
      <Stars value={page.average_rating} />
      <span>
        {page.average_rating.toFixed(1)} ({page.count}{" "}
        {page.count === 1 ? "review" : "reviews"})
      </span>
    </a>
  )
}

export default async function ProductReviews({
  productId,
}: {
  productId: string
}) {
  const page = await firstPage(productId)
  return (
    <section
      id="reviews"
      className="mt-10 scroll-mt-28 border-t border-[#e6eaec] pt-6 text-[#172832]"
    >
      <h2 className="mb-4 text-lg font-semibold">Customer Reviews</h2>
      <ReviewList key={productId} productId={productId} initial={page} />
    </section>
  )
}
