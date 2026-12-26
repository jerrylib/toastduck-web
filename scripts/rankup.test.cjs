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
