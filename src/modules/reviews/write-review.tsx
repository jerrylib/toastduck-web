"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { submitReview } from "@lib/data/reviews"
import Modal from "@modules/common/components/modal"
import { Star } from "./stars"

type Props = {
  orderId: string
  productId: string
  title: string
  reviewed: boolean
}

export default function WriteReview({
  orderId,
  productId,
  title,
  reviewed,
}: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [submitted, setSubmitted] = useState<boolean | null>(null)
  const [error, setError] = useState("")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !rating || !text.trim()) return
    setBusy(true)
    setError("")
    try {
      const result = await submitReview(orderId, productId, rating, text.trim())
      if ("error" in result) {
        setError(result.error)
        return
      }
      setSubmitted(result.submitted)
      setOpen(false)
      router.refresh()
    } catch {
      setError("Could not submit your review. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  if (reviewed || submitted !== null) {
    return (
      <p role="status" className="mt-1 text-xs font-medium text-[#267055]">
        {submitted
          ? "Thank you! Your review is awaiting approval."
          : "Reviewed"}
      </p>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1 py-1 text-xs font-semibold text-[#bd3a31] hover:underline"
        aria-label={`Write a review for ${title}`}
      >
        Write a Review
      </button>
      <Modal isOpen={open} close={() => !busy && setOpen(false)} size="small">
        <Modal.Title>Write a Review</Modal.Title>
        <form
          onSubmit={handleSubmit}
          className="mt-3 space-y-5 overflow-y-auto text-sm text-[#172832]"
        >
          <p className="break-words text-[#526168]">{title}</p>
          <fieldset disabled={busy}>
            <legend className="font-semibold">Your rating</legend>
            <div className="flex w-fit" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((value) => (
                <label
                  key={value}
                  onMouseEnter={() => setHover(value)}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-4xl focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#526168]"
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="rating"
                    required
                    value={value}
                    checked={rating === value}
                    aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
                    onChange={() => {
                      setRating(value)
                      setHover(0)
                    }}
                    onKeyDown={() => setHover(0)}
                  />
                  <Star fill={(hover || rating) >= value ? 1 : 0} />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block font-semibold">
            Your review
            <textarea
              required
              rows={4}
              value={text}
              disabled={busy}
              placeholder="Share your experience with this product"
              onChange={(event) => setText(event.target.value)}
              className="mt-2 block w-full rounded-lg border border-[#cdd6da] p-3 text-base font-normal"
            />
          </label>
          {error && (
            <p role="alert" className="text-[#bd3a31]">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={!rating || !text.trim() || busy}
            className="w-full rounded-lg bg-[#df493e] py-3 font-semibold text-white hover:bg-[#b63b32] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Submitting…" : "Submit Review"}
          </button>
        </form>
      </Modal>
    </>
  )
}
