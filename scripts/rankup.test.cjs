const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const ts = require("typescript")

// Execute the actual TS modules with isolated browser and Medusa adapters.
function load(file, imports = {}, globals = {}) {
  const js = ts.transpile(fs.readFileSync("src/" + file, "utf8"), {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
    jsx: ts.JsxEmit.ReactJSX,
  })
  const exports = {}
  vm.runInNewContext(
    js,
    {
      exports,
      Response,
      ...globals,
      require(id) {
        assert.ok(id in imports, "Unexpected import " + id)
        return imports[id]
      },
    },
    { filename: file }
  )
  return exports
}

function analytics(enabled = true) {
  const events = []
  const timers = []
  const window = {
    gtag: (...args) => events.push(args),
    setTimeout: (callback) => timers.push(callback),
  }
  const api = load(
    "lib/analytics.ts",
    {
      "@lib/config": { GA_MEASUREMENT_ID: enabled ? "mock" : undefined },
    },
    { window }
  )
  return { api, window, events, timers }
}

const order = {
  id: "test",
  currency_code: "usd",
  total: 123.45,
  items: [{ unit_price: 123.45, quantity: 1 }],
}

test("purchase keeps fractional major units and uses the order currency", () => {
  const { api, events } = analytics()
  api.trackPurchase(order, { currency_code: "eur" })
  const [[, name, data]] = events
  assert.equal(name, "purchase")
  assert.equal(data.transaction_id, order.id)
  assert.equal(data.currency, "USD")
  assert.equal(data.value, 123.45)
  assert.equal(data.items[0].price, 123.45)
})

test("checkout and purchase exclude tax and shipping and reflect discounts", () => {
  const { api, events } = analytics()
  const discounted = {
    ...order,
    total: 25.85,
    item_total: 19.8,
    item_tax_total: 1.8,
    shipping_total: 6.05,
    shipping_tax_total: 0.55,
    tax_total: 2.35,
    items: [{ unit_price: 10, quantity: 2, total: 19.8, tax_total: 1.8 }],
  }
  api.trackBeginCheckout(discounted)
  api.trackPurchase(discounted)
  assert.deepEqual(
    events.map((e) => e[1]),
    ["begin_checkout", "purchase"]
  )
  for (const [, , data] of events) {
    assert.equal(data.value, 18)
    assert.equal(data.items[0].price, 9)
  }
  assert.equal(events[1][2].shipping, 5.5)
  assert.equal(events[1][2].tax, 2.35)
})

test("product events use the calculated price or matching currency", () => {
  const { api, events } = analytics()
  const prices = [
    { amount: 90, currency_code: "usd" },
    { amount: 1.125, currency_code: "kwd" },
  ]
  api.trackViewItem(
    {},
    { prices, calculated_price: { calculated_amount: 0, currency_code: "eur" } }
  )
  api.trackAddToCart({}, { prices }, 3, { currency_code: "kwd" })
  assert.equal(events[0][2].value, 0)
  assert.equal(events[0][2].currency, "EUR")
  assert.equal(events[1][2].value, 3.375)
  assert.equal(events[1][2].items[0].price, 1.125)
})

test("a repeated effect queues once per order even before gtag loads", () => {
  const { api, window, events, timers } = analytics()
  const { gtag } = window
  delete window.gtag
  const ref = { current: null }
  const Purchase = load(
    "modules/order/components/purchase-analytics/index.tsx",
    {
      react: { useEffect: (fn) => fn(), useRef: () => ref },
      "@lib/analytics": api,
    }
  ).default
  Purchase({ order })
  Purchase({ order: { ...order } })
  assert.equal(timers.length, 1)
  timers.shift()()
  assert.equal(events.length, 0)
  window.gtag = gtag
  timers.shift()()
  Purchase({ order })
  Purchase({ order: { ...order, id: "second" } })
  assert.deepEqual(
    events.map((e) => e[2].transaction_id),
    ["test", "second"]
  )
  assert.equal(timers.length, 0)
})

test("disabled analytics and blocked scripts do not retry indefinitely", () => {
  const disabled = analytics(false)
  disabled.api.trackPurchase(order)
  assert.equal(disabled.events.length + disabled.timers.length, 0)
  const { api, window, timers } = analytics()
  delete window.gtag
  api.trackPurchase(order)
  for (let i = 0; i < 10 && timers.length; i++) timers.shift()()
  assert.equal(timers.length, 0)
})

function maps(fetch) {
  const helpers = load("lib/sitemap.ts", {
    "@lib/config": { sdk: { client: { fetch } } },
  })
  const imports = {
    "@lib/sitemap": helpers,
    "@lib/util/env": { getBaseURL: () => "https://example.test" },
  }
  const route = load("app/sitemap/[countryCode]/route.ts", imports)
  return {
    index: load("app/sitemap.xml/route.ts", imports).GET,
    child: (countryCode) =>
      route.GET(null, { params: Promise.resolve({ countryCode }) }),
  }
}

const regions = {
  regions: [{ countries: [{ iso_2: "CN" }, { iso_2: "ca" }, { iso_2: "cn" }] }],
  count: 1,
}
test("the index deduplicates countries and unknown maps return 404", async () => {
  const { index, child } = maps(async () => regions)
  const xml = await (await index()).text()
  assert.equal(xml.match(/<loc>/g).length, 2)
  assert.match(xml, /sitemap-cn\.xml/)
  assert.equal((await child("xx")).status, 404)
})

test("all catalogue pages appear even when the server caps the page size", async () => {
  const { child } = maps(async (path, { query }) => {
    if (path === "/store/regions") return regions
    const key = path.slice(7).replace("-", "_")
    const count = 137
    const rows = Array.from({ length: count }, (_, i) => ({
      handle: "a&b-" + i,
    }))
    return {
      count,
      [key]: rows.slice(query.offset, query.offset + Math.min(60, query.limit)),
    }
  })
  for (const cc of ["ca", "cn"]) {
    const response = await child(cc)
    assert.equal(response.status, 200)
    const xml = await response.text()
    const locs = xml.match(/<loc>.*?<\/loc>/g)
    assert.equal(locs.length, (cc === "cn" ? 3 : 2) * 138)
    assert.equal(new Set(locs).size, locs.length)
    assert.match(xml, /categories\/a&amp;b-136/)
    assert.match(xml, /collections\/a&amp;b-136/)
    assert.equal(xml.includes("/products/a&amp;b-136"), cc === "cn")
  }
})

test("region outages and empty regions never produce successful empty XML", async () => {
  for (const fetch of [
    async () => {
      throw Error("offline")
    },
    async () => ({ regions: [], count: 0 }),
  ]) {
    const { index, child } = maps(fetch)
    for (const response of [await index(), await child("cn")]) {
      assert.equal(response.status, 503)
      assert.equal(response.headers.get("cache-control"), "no-store")
      assert.ok(response.headers.get("retry-after"))
    }
  }
})

test("incomplete pagination and upstream failures yield 503 instead of partial maps", async () => {
  for (const fail of [
    () => ({ collections: [], count: 101 }),
    () => {
      throw Error("offline")
    },
  ]) {
    const { child } = maps(async (path, { query }) => {
      if (path === "/store/regions") return regions
      if (path === "/store/collections")
        return query.offset
          ? fail()
          : { collections: [{ handle: "first" }], count: 101 }
      return { product_categories: [], count: 0 }
    })
    assert.equal((await child("ca")).status, 503)
  }
})

test("the origin robots policy allows public pages while excluding private routes", () => {
  const { rules, sitemap } = load("app/robots.ts").default()
  assert.equal(rules.userAgent, "*")
  assert.equal(rules.allow, "/")
  assert.ok(!rules.disallow.includes("/"))
  for (const path of [
    "/*/order",
    "/*/account",
    "/*/checkout",
    "/*/cart",
    "/admin/",
    "/api/",
  ])
    assert.ok(rules.disallow.includes(path))
  assert.equal(sitemap, "https://www.toastduck.com/sitemap.xml")
})

// Render the actual catalog copy and Next metadata, with no store connection.
test("all 40 search targets match the visible heading, metadata and structured data", async () => {
  const React = require("react")
  const { renderToStaticMarkup } = require("react-dom/server")
  const render = (component, props) =>
    renderToStaticMarkup(React.createElement(component, props))
  const catalog = load("lib/util/catalog-seo.ts")
  const origin = "https://example.test"
  const env = { getBaseURL: () => origin }
  const regions = {
    listRegions: async () => [
      { countries: [{ iso_2: "ca" }, { iso_2: "cn" }] },
    ],
    getRegion: async () => ({ currency_code: "cad" }),
  }
  const seo = load("lib/util/seo.ts", {
    "@lib/data/regions": regions,
    "./env": env,
  })
  const empty = { default: () => null }
  let record
  const deps = {
    react: React,
    "react/jsx-runtime": require("react/jsx-runtime"),
    "next/navigation": { notFound: () => assert.fail("missing record") },
    "@lib/util/catalog-seo": catalog,
    "@lib/util/seo": seo,
    "@lib/util/env": env,
    "@lib/data/regions": regions,
    "@lib/data/products": {
      listProducts: async () => ({ response: { products: [record] } }),
    },
    "@lib/data/categories": {
      getCategoryByHandle: async () => record,
      listCategories: async () => [],
    },
    "@lib/data/collections": {
      getCollectionByHandle: async () => record,
      listCollections: async () => ({ collections: [] }),
    },
    "@modules/reviews/product-reviews": { ReviewSummary: () => null },
    "@modules/common/components/localized-client-link": { default: "a" },
    "@modules/store/components/refinement-list": empty,
    "@modules/store/templates/paginated-products": empty,
    "@modules/skeletons/templates/skeleton-product-grid": empty,
    "@modules/common/components/breadcrumb-schema": empty,
    "@modules/products/templates": empty,
  }
  const productSchema = load(
    "modules/products/components/product-schema/index.tsx",
    deps
  ).default
  const itemList = load(
    "modules/common/components/item-list-schema/index.tsx",
    deps
  ).default
  deps["@modules/products/components/product-schema"] = {
    default: productSchema,
  }
  deps["@modules/common/components/item-list-schema"] = { default: itemList }
  const csv = fs.readFileSync(
    ".rankup/toastduck-keywords-2026-12-26.csv",
    "utf8"
  )
  const targets = csv
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const fields = line.split('","')
      const [, , section, handle] = new URL(fields[5]).pathname.split("/")
      return { section, handle, keyword: fields[2] }
    })
  assert.equal(targets.length, 40)
  const titles = new Set(),
    descriptions = new Set()
  for (const section of ["products", "categories", "collections"]) {
    const isProduct = section === "products"
    const isCategory = section === "categories"
    const template = isProduct
      ? "products/templates/product-info"
      : section + "/templates"
    const body = load("modules/" + template + "/index.tsx", deps).default
    deps["@modules/" + template] = { default: body }
    const segment = isCategory ? "[...category]" : "[handle]"
    const route = load(
      "app/[countryCode]/(main)/" + section + "/" + segment + "/page.tsx",
      deps
    )
    for (const { handle, keyword } of targets.filter(
      (t) => t.section === section
    )) {
      record = {
        id: "test",
        handle,
        title: handle,
        name: handle,
        variants: [
          {
            sku: "PART",
            calculated_price: {
              calculated_amount: 12.34,
              currency_code: "cad",
            },
          },
        ],
      }
      const props = {
        params: Promise.resolve({
          handle,
          category: [handle],
          countryCode: "ca",
        }),
        searchParams: Promise.resolve({}),
      }
      const meta = await route.generateMetadata(props)
      const page = await route.default(props)
      const html = render(
        body,
        isProduct ? { product: record } : page.props.children[2].props
      )
      const h1 = html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]
      assert.ok(h1 && meta.title.startsWith(h1), handle)
      assert.ok(html.includes(meta.description), handle)
      assert.equal(meta.keywords[0], keyword)
      assert.equal(meta.openGraph.description, meta.description)
      assert.equal(meta.twitter.title, meta.openGraph.title)
      const url =
        origin + "/" + (isProduct ? "cn" : "ca") + "/" + section + "/" + handle
      assert.equal(meta.alternates.canonical, url)
      const schema = page.props.children[1]
      const json = JSON.parse(
        schema.type(schema.props).props.dangerouslySetInnerHTML.__html
      )
      assert.equal(json.name, h1)
      if (isProduct) {
        assert.equal(json.description, meta.description)
        assert.equal(json.offers.price, 12.34)
        assert.equal(meta.title.endsWith(" Price"), keyword.endsWith(" price"))
        record.variants = []
        const unpriced = await route.generateMetadata(props)
        assert.equal(unpriced.title, h1)
      } else {
        const next = await route.generateMetadata({
          ...props,
          searchParams: Promise.resolve({ page: "2" }),
        })
        assert.equal(next.alternates.canonical, url + "?page=2")
        assert.equal(next.alternates.languages["en-CA"], url + "?page=2")
        assert.ok(next.title.endsWith("Page 2"))
      }
      titles.add(meta.title)
      descriptions.add(meta.description)
    }
  }
  assert.equal(titles.size, 40)
  assert.equal(descriptions.size, 40)
  assert.equal(
    catalog.productName({ handle: "unlisted", title: "Original" }),
    "Original"
  )
  assert.equal(catalog.catalogPage("collections", "abb"), undefined)
  assert.equal(catalog.catalogPage("categories", "circuit-breaker"), undefined)
})

test("11 markets publish only one copy of each SKU and the CNY list", async () => {
  const countries = "ae bd ca cn eg my ng ph sg th us".split(" ")
  let productRequests = 0
  const { child } = maps(async (path, { query }) => {
    if (path === "/store/regions")
      return {
        regions: [{ countries: countries.map((iso_2) => ({ iso_2 })) }],
        count: 1,
      }
    const key = path.slice(7).replace("-", "_")
    if (key !== "products") return { [key]: [], count: 0 }
    productRequests++
    assert.equal(query.order, "id")
    const count = 5182
    return {
      count,
      products: Array.from(
        { length: Math.min(query.limit, count - query.offset) },
        (_, n) => ({ handle: "part-" + (query.offset + n) })
      ),
    }
  })
  const locs = []
  for (const country of countries) {
    const res = await child(country)
    assert.equal(res.status, 200)
    const xml = await res.text()
    locs.push(...Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]))
  }
  assert.equal(productRequests, 52)
  assert.equal(locs.filter((url) => url.includes("/products/")).length, 5182)
  assert.equal(new Set(locs).size, locs.length)
  assert.ok(
    locs
      .filter((url) => url.includes("/products"))
      .every((url) => url.includes("/cn/products"))
  )
  assert.equal(locs.filter((url) => url.endsWith("/products")).length, 1)
})

test("duplicate handles, changes in count and a missing primary market fail closed", async () => {
  for (const second of [
    { handle: "a", count: 2 },
    { handle: "b", count: 3 },
    { handle: "", count: 2 },
  ]) {
    const { child } = maps(async (path, { query }) => {
      if (path === "/store/regions") return regions
      if (path === "/store/products")
        return query.offset
          ? { products: [{ handle: second.handle }], count: second.count }
          : { products: [{ handle: "a" }], count: 2 }
      return { [path.slice(7).replace("-", "_")]: [], count: 0 }
    })
    assert.equal((await child("cn")).status, 503)
  }
  const { index } = maps(async () => ({
    regions: [{ countries: [{ iso_2: "ca" }] }],
    count: 1,
  }))
  assert.equal((await index()).status, 503)
})

test("only verified product aliases redirect and real missing items stay 404", async () => {
  const products = new Map()
  const route = load("app/[countryCode]/(main)/products/[handle]/page.tsx", {
    "react/jsx-runtime": require("react/jsx-runtime"),
    "next/navigation": {
      notFound() {
        throw Error("404")
      },
      permanentRedirect(url) {
        throw Error("308 " + url)
      },
    },
    "@lib/data/products": {
      listProducts: async ({ queryParams }) => ({
        response: {
          products: [products.get(queryParams.handle)].filter(Boolean),
        },
      }),
    },
    "@lib/data/regions": { getRegion: async () => ({}) },
    "@lib/util/seo": { getCanonicalUrl: (p) => "/cn" + p },
    "@lib/util/catalog-seo": load("lib/util/catalog-seo.ts"),
    "@modules/products/templates": {},
    "@modules/products/components/product-schema": {},
    "@modules/common/components/breadcrumb-schema": {},
  })
  const get = (handle) =>
    route.generateMetadata({
      params: Promise.resolve({ countryCode: "bd", handle }),
    })
  await assert.rejects(get("ATV610D15N4"), /404/)
  products.set("atv610d15n4", { handle: "atv610d15n4", title: "drive" })
  await assert.rejects(get("ATV610D15N4"), /308 \/bd\/products\/atv610d15n4/)
  assert.equal(
    (await get("atv610d15n4")).alternates.canonical,
    "/cn/products/atv610d15n4"
  )
  const series = { handle: "tesys-d-series", variants: [] }
  products.set(series.handle, series)
  await assert.rejects(get("LC1D326M7C"), /404/)
  series.variants.push({ sku: "LC1D326M7C" })
  await assert.rejects(get("LC1D326M7C"), /308 \/bd\/products\/tesys-d-series/)
  products.set("LC1D326M7C", { handle: "LC1D326M7C", title: "original" })
  assert.equal((await get("LC1D326M7C")).title, "original")
})

test("an upstream region failure cannot turn a valid product into a 404", async () => {
  const api = load("lib/data/regions.ts", {
    "@lib/config": {
      sdk: {
        client: {
          fetch: async () => {
            throw Error("upstream unavailable")
          },
        },
      },
    },
    "./cookies": { getCacheOptions: async () => ({}) },
    "@lib/util/medusa-error": {
      default: (error) => {
        throw error
      },
    },
  })
  await assert.rejects(api.getRegion("cn"), /upstream unavailable/)
})

test("RMB pages retain page numbers on the cn canonical and exclude filters", async () => {
  const seo = load("lib/util/seo.ts", {
    "@lib/data/regions": {},
    "./env": { getBaseURL: () => "https://example.test" },
  })
  const route = load("app/[countryCode]/(main)/products/page.tsx", {
    "react/jsx-runtime": require("react/jsx-runtime"),
    "@lib/util/seo": seo,
    "@modules/price-list/templates": {},
  })
  const meta = (searchParams) =>
    route.generateMetadata({ params: { countryCode: "us" }, searchParams })
  const clean = await meta({ page: "2" })
  assert.equal(
    clean.alternates.canonical,
    "https://example.test/cn/products?page=2"
  )
  assert.equal(clean.alternates.languages, undefined)
  assert.equal(clean.robots, undefined)
  for (const key of [
    "q",
    "stock",
    "category",
    "collection",
    "sortBy",
    "tags",
    "category_id",
    "collection_id",
  ]) {
    assert.equal((await meta({ [key]: "x" })).robots.index, false)
  }
})

test("rendered primary pagination includes link targets and keeps filtered views interactive", () => {
  const React = require("react")
  const { renderToStaticMarkup } = require("react-dom/server")
  let path = "/cn/store",
    search = "page=2"
  const { Pagination } = load(
    "modules/store/components/pagination/index.tsx",
    {
      "react/jsx-runtime": require("react/jsx-runtime"),
      "@medusajs/ui": { clx: () => "" },
      "next/link": {
        default: ({ href, children }) =>
          React.createElement("a", { href }, children),
      },
      "next/navigation": {
        useRouter: () => ({}),
        usePathname: () => path,
        useSearchParams: () => new URLSearchParams(search),
      },
    },
    { URLSearchParams }
  )
  const html = () =>
    renderToStaticMarkup(
      React.createElement(Pagination, { page: 2, totalPages: 8 })
    )
  assert.match(html(), /href="\/cn\/store"/)
  assert.match(html(), /href="\/cn\/store\?page=3"/)
  assert.doesNotMatch(html(), /page=1"/)
  search = "q=mcb&page=2"
  assert.match(html(), /<button/)
  path = "/bd/store"
  search = "page=2"
  assert.doesNotMatch(html(), /href=/)
})
