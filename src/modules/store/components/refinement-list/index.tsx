"use client"

import { HttpTypes } from "@medusajs/types"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { SortOptions } from "./sort-products"

type Chip = { value: string; label: string }

function FilterGroup({
  title,
  items,
  value,
  onChange,
  collapsible = false,
}: {
  title: string
  items: Chip[]
  value?: string
  onChange: (value: string) => void
  collapsible?: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const showToggle = collapsible && items.length > 6

  return (
    <section className="border-b border-[#edf0f1] py-3 first:pt-0 last:border-0">
      <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#7b878d]">{title}</h2>
      <div className={!expanded && showToggle ? "max-h-[76px] overflow-hidden" : ""}>
        <div className="flex flex-wrap gap-2">
          {items.map((item) => {
            const selected = (value ?? "") === item.value
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(selected ? "" : item.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                  selected
                    ? "border-[#df493e] bg-[#fff1ef] font-semibold text-[#b63b32]"
                    : "border-[#dfe4e6] bg-white text-[#394951] hover:border-[#aeb9bd] hover:bg-[#f8f9f9]"
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>
      {showToggle && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="mt-2 text-xs font-medium text-[#c84238] hover:text-[#a9322b]"
          aria-expanded={expanded}
        >
          {expanded ? "Show less ↑" : "Show more ↓"}
        </button>
      )}
    </section>
  )
}

const sortOptions: { value: SortOptions; label: string }[] = [
  { value: "created_at", label: "Newest first" },
  { value: "sales_count", label: "Best sellers" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
]

export default function RefinementList({
  sortBy,
  q,
  tags,
  categoryId,
  collectionId,
  categories = [],
  collections = [],
}: {
  sortBy: SortOptions
  search?: boolean
  q?: string
  tags?: string
  categoryId?: string
  collectionId?: string
  categories?: HttpTypes.StoreProductCategory[]
  collections?: HttpTypes.StoreCollection[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [searchValue, setSearchValue] = useState(q || "")
  const [filtersCollapsed, setFiltersCollapsed] = useState(false)

  const setQueryParams = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams)
    const scopedClear =
      !value &&
      ((name === "category_id" && pathname.includes("/categories/")) ||
        (name === "collection_id" && pathname.includes("/collections/")))
    if (scopedClear) params.set(name, "all")
    else if (value) params.set(name, value)
    else params.delete(name)
    params.delete("page")
    router.push(`${pathname}?${params.toString()}`)
  }

  const tagValue = tags?.split(",").filter(Boolean).includes("second-hand")
    ? "second-hand"
    : ""

  return (
    <div className="mb-6 rounded-lg border border-[#e2e7e9] bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h2 className="text-sm font-semibold text-[#182832]">Filter &amp; sort</h2>
          <button
            type="button"
            onClick={() => setFiltersCollapsed((collapsed) => !collapsed)}
            aria-expanded={!filtersCollapsed}
            aria-controls="store-filter-controls"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#526168] hover:text-[#df493e]"
          >
            {filtersCollapsed ? "Show filters" : "Hide filters"}
            <svg className={`h-3.5 w-3.5 transition-transform ${filtersCollapsed ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true">
              <path d="m5 7.5 5 5 5-5" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <button type="button" onClick={() => router.push(pathname)} className="text-xs font-medium text-[#c84238] hover:text-[#a9322b]">
          Clear all
        </button>
      </div>
      <div id="store-filter-controls" hidden={filtersCollapsed}>
      <FilterGroup
        title="Category"
        value={categoryId}
        onChange={(value) => setQueryParams("category_id", value)}
        collapsible
        items={[
          { value: "", label: "All categories" },
          ...categories.map((category) => ({ value: category.id, label: category.name })),
        ]}
      />
      <FilterGroup
        title="Collection"
        value={collectionId}
        onChange={(value) => setQueryParams("collection_id", value)}
        collapsible
        items={[
          { value: "", label: "All collections" },
          ...collections.map((collection) => ({ value: collection.id, label: collection.title })),
        ]}
      />
      <FilterGroup
        title="Availability"
        value={tagValue}
        onChange={(value) => setQueryParams("tags", value)}
        items={[
          { value: "", label: "All products" },
          { value: "second-hand", label: "Used products" },
        ]}
      />
      <FilterGroup
        title="Sort by"
        value={sortBy}
        onChange={(value) => setQueryParams("sortBy", value)}
        items={sortOptions}
      />
      <form
        className="flex flex-wrap items-center gap-2 pt-3"
        onSubmit={(event) => {
          event.preventDefault()
          setQueryParams("q", searchValue.trim())
        }}
      >
        <label htmlFor="store-product-search" className="sr-only">Search products</label>
        <input
          id="store-product-search"
          type="search"
          placeholder="Search products..."
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          className="h-9 min-w-[220px] flex-1 rounded-md border border-[#dfe4e6] px-3 text-sm outline-none focus:border-[#df493e]"
        />
        <button className="h-9 rounded-md bg-[#172832] px-4 text-xs font-semibold text-white hover:bg-[#273b46]" type="submit">
          Search
        </button>
      </form>
      </div>
    </div>
  )
}
