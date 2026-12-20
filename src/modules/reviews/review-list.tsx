"use client"

import { useState } from "react"
import { getProductReviews, type ReviewPage } from "@lib/data/reviews"
import Stars from "./stars"

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export default function ReviewList({
  productId,
  initial,
}: {
  productId: string
  initial: ReviewPage | null
}) {
  const [page, setPage] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(!initial)

  async function loadMore() {
    setBusy(true)
    try {
      const current = page?.reviews ?? []
      const next = await getProductReviews(productId, current.length)
      if (!next) throw new Error()
      const seen = new Set(current.map((review) => review.id))
      setPage({
        ...next,
        reviews: [
          ...current,
          ...next.reviews.filter((review) => !seen.has(review.id)),
        ],
      })
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  if (page?.count === 0) {
    return <p className="text-sm text-[#526168]">No reviews yet.</p>
  }

  return (
    <div className="text-sm">
      {page && (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-xl">
              <Stars value={page.average_rating} />
            </span>
            <strong>{page.average_rating.toFixed(1)} out of 5</strong>
            <span className="text-[#526168]">
              Based on {page.count} {page.count === 1 ? "review" : "reviews"}
            </span>
          </div>
          {page.reviews.map((review) => (
            <article key={review.id} className="border-t border-[#e6eaec] py-5">
              <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={review.rating} />
                <span className="break-words font-semibold">
                  {review.first_name} {review.last_name}
                </span>
                <time
                  className="text-xs text-[#526168]"
                  dateTime={review.created_at}
                >
                  {dateFormat.format(new Date(review.created_at))}
                </time>
              </header>
              {review.title && (
                <h3 className="mt-3 break-words font-semibold">
                  {review.title}
                </h3>
              )}
              <p className="mt-2 max-w-3xl whitespace-pre-line break-words leading-6 text-[#344750]">
                {review.content}
              </p>
            </article>
          ))}
        </>
      )}
      {failed && (
        <p role="alert" className="mb-3 text-[#526168]">
          Could not load reviews.
        </p>
      )}
      {(!page || page.reviews.length < page.count) && (
        <button
          type="button"
          disabled={busy}
          onClick={loadMore}
          className="rounded-lg border border-[#cdd6da] px-5 py-2 font-semibold hover:bg-[#f6f8f9] disabled:opacity-50"
        >
          {busy ? "Loading…" : failed ? "Try Again" : "Load More"}
        </button>
      )}
    </div>
  )
}
