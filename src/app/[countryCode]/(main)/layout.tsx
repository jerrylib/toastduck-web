import { Metadata } from "next"

import { listCartOptions, retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import { getBaseURL } from "@lib/util/env"
import { StoreCartShippingOption } from "@medusajs/types"
import { sdk } from "@lib/config"
import CartMismatchBanner from "@modules/layout/components/cart-mismatch-banner"
import Footer from "@modules/layout/templates/footer"
import Nav from "@modules/layout/templates/nav"
import FreeShippingPriceNudge from "@modules/shipping/components/free-shipping-price-nudge"
import { Analytics } from "@vercel/analytics/next"
import WhatsAppFloat from "@modules/common/components/whatsapp-float"

type Props = {
  params: Promise<{ countryCode: string }>
  children: React.ReactNode
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const baseUrl = getBaseURL()

  // Fetch regions to generate hreflang for all country versions
  let languages: Record<string, string> = {}

  try {
    const { regions } = await sdk.client.fetch<{ regions: any[] }>("/store/regions", {
      cache: "force-cache",
    })

    for (const region of regions ?? []) {
      for (const country of region.countries ?? []) {
        const cc = country.iso_2?.toLowerCase()
        if (cc) {
          languages[cc] = `${baseUrl}/${cc}`
        }
      }
    }
  } catch (error) {
    // Fallback to current region if regions fetch fails
    const countryCode = params.countryCode.toLowerCase()
    languages[countryCode] = `${baseUrl}/${countryCode}`
  }

  // Add x-default for the default country (China).
  languages["x-default"] = `${baseUrl}/cn`

  return {
    metadataBase: new URL(baseUrl),
    alternates: {
      languages,
    },
  }
}

export default async function PageLayout(props: Props) {
  const { countryCode } = await props.params
  const customer = await retrieveCustomer()
  const cart = await retrieveCart()
  let shippingOptions: StoreCartShippingOption[] = []

  if (cart) {
    const { shipping_options } = await listCartOptions()

    shippingOptions = shipping_options
  }

  return (
    <>
      <Nav countryCode={countryCode} />
      {customer && cart && (
        <CartMismatchBanner customer={customer} cart={cart} />
      )}

      {cart && (
        <FreeShippingPriceNudge
          variant="popup"
          cart={cart}
          shippingOptions={shippingOptions}
        />
      )}
      {props.children}
      <WhatsAppFloat />
      <Footer />
      {/* add vercel analytics for tracking */}
      <Analytics />
    </>
  )
}
