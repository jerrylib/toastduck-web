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
    assert.equal(locs.length, 3 + 137 * (cc === "cn" ? 3 : 2))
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
