"use client"

import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import { useState } from "react"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
  productTitle?: string
  tags?: HttpTypes.StoreProduct["tags"]
}

export default function ImageGallery({ images, productTitle, tags }: ImageGalleryProps) {
  const [activeImage, setActiveImage] = useState(0)
  const currentImage = images[activeImage]
  const conditionLabels = [
    ...(tags?.some((tag) => tag.value === "second-hand") ? ["USED"] : []),
    ...(tags?.some((tag) => tag.value === "refurbished") ? ["REFURBISHED"] : []),
  ]

  return (
    <div className="w-full">
      <div className="relative aspect-square overflow-hidden rounded-lg border border-[#e8ecee] bg-[#f6f7f6]">
        {conditionLabels.length > 0 && (
          <div className="absolute left-4 top-4 z-10 flex flex-wrap gap-1.5">
            {conditionLabels.map((label) => (
              <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-[#26363f]/95 px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-white shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#f0b35b]" aria-hidden="true" />
                {label}
              </span>
            ))}
          </div>
        )}
        {currentImage?.url ? (
          <Image
            src={currentImage.url}
            priority
            alt={productTitle ? `${productTitle} - Image ${activeImage + 1}` : "Product image"}
            fill
            sizes="(max-width: 768px) 100vw, 40vw"
            className="object-contain p-8 sm:p-12"
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-[#89949a]">Image unavailable</div>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActiveImage(index)}
              aria-label={`View product image ${index + 1}`}
              aria-pressed={activeImage === index}
              className={`relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-md border bg-[#f6f7f6] ${activeImage === index ? "border-[#df493e] ring-1 ring-[#df493e]" : "border-[#e3e8ea]"}`}
            >
              <Image src={image.url} alt="" fill sizes="68px" className="object-contain p-2" />
            </button>
          ))}
        </div>
      )}
      <p className="mt-2 text-xs text-[#7c888e]">Product images · {activeImage + 1} / {images.length || 1}</p>
    </div>
  )
}
