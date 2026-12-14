import { Suspense } from "react"

import { listCategories } from "@lib/data/categories"
import { listRegions } from "@lib/data/regions"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import SideMenu from "@modules/layout/components/side-menu"

type NavProps = {
  countryCode?: string
}

export default async function Nav({ countryCode }: NavProps) {
  const [regions, categories] = await Promise.all([
    listRegions().then((result: StoreRegion[]) => result),
    listCategories({ limit: 100 }),
  ])
  const topCategories = categories
    .filter((category) => !category.parent_category_id)
    .slice(0, 5)

  return (
    <div className="sticky top-0 z-50 bg-white">
      <div className="bg-[#172832]">
        <div className="content-container flex min-h-[34px] items-center justify-between gap-3 text-[11px] text-white/85">
          <span>Global industrial electrical supply <span className="mx-1.5 text-white/40">|</span> ABB · Schneider Electric</span>
        </div>
      </div>

      <header className="border-b border-[#e9edef]">
        <div className="content-container flex min-h-[76px] items-center gap-4 sm:gap-7">
          <div className="shrink-0">
            <SideMenu regions={regions} />
          </div>
          <LocalizedClientLink
            href="/"
            className="shrink-0 text-[21px] font-bold tracking-tight text-[#172832] sm:text-2xl"
            aria-label="ToastDuck home"
            data-testid="nav-store-link"
          >
            Toast<span className="text-[#df493e]">Duck</span>
          </LocalizedClientLink>

          <form action={`/${countryCode || "us"}/store`} method="get" className="flex h-10 min-w-0 flex-1 overflow-hidden rounded-md border border-[#d9dfe1] focus-within:border-[#bdc6c9]">
            <label htmlFor="header-store-search" className="sr-only">Search products</label>
            <input
              id="header-store-search"
              name="q"
              type="search"
              placeholder="Search products, part numbers or keywords"
              className="min-w-0 flex-1 px-3 text-xs text-[#27363e] outline-none sm:px-4 sm:text-sm"
            />
            <button type="submit" aria-label="Search" className="flex w-11 shrink-0 items-center justify-center bg-[#df493e] text-white transition hover:bg-[#c83d34] sm:w-[76px] sm:text-xs sm:font-semibold">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4.5 4.5"/></svg>
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>

          <div className="flex shrink-0 items-center gap-3 text-xs text-[#34434b] sm:gap-5">
            <LocalizedClientLink href="/account" className="inline-flex items-center gap-1.5 whitespace-nowrap hover:text-[#df493e]" data-testid="nav-account-link">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="8" r="3.25" />
                <path d="M5.5 20a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">Account</span>
            </LocalizedClientLink>
            <Suspense fallback={<LocalizedClientLink href="/cart" className="whitespace-nowrap">Cart (0)</LocalizedClientLink>}>
              <CartButton />
            </Suspense>
          </div>
        </div>
      </header>
    </div>
  )
}
