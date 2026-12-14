"use client"

import { useState } from "react"

const AVAILABLE_TAGS = [
  { value: "second-hand", label: "Used Products" },
]

type ProductFilterProps = {
  q?: string
  tags?: string
  setQueryParams: (name: string, value: string) => void
}

const ProductFilter = ({ q, tags, setQueryParams }: ProductFilterProps) => {
  const [searchValue, setSearchValue] = useState(q || "")
  const selectedTags = tags ? tags.split(",") : []

  const handleSearch = () => {
    setQueryParams("q", searchValue.trim())
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const handleTagChange = (tagValue: string, checked: boolean) => {
    let newTags: string[]
    if (checked) {
      newTags = [...selectedTags, tagValue]
    } else {
      newTags = selectedTags.filter((t) => t !== tagValue)
    }
    setQueryParams("tags", newTags.join(","))
  }

  return (
    <div className="flex flex-col gap-4">
      <span className="text-base-semi">Filter</span>
      <input
        type="text"
        placeholder="Search products..."
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-[80%] border border-gray-200 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-gray-400"
      />
      <div className="flex flex-col gap-2">
        {AVAILABLE_TAGS.map((tag) => (
          <label
            key={tag.value}
            className={`flex w-full items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors cursor-pointer ${
              selectedTags.includes(tag.value)
                ? "border-[#df493e] bg-[#fff3f1] font-medium text-[#a9322b]"
                : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50"
            }`}
          >
            <input
              type="checkbox"
              checked={selectedTags.includes(tag.value)}
              onChange={(e) => handleTagChange(tag.value, e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#df493e] focus:ring-[#df493e]"
            />
            <span className="flex-1">{tag.label}</span>
            {selectedTags.includes(tag.value) && (
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#df493e]">Active</span>
            )}
          </label>
        ))}
      </div>
    </div>
  )
}

export default ProductFilter
