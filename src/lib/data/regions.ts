"use server"

import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { HttpTypes } from "@medusajs/types"
import { getCacheOptions } from "./cookies"

export const listRegions = async () => {
  const next = {
    ...(await getCacheOptions("regions")),
  }

  return sdk.client
    .fetch<{ regions: HttpTypes.StoreRegion[] }>(`/store/regions`, {
      method: "GET",
      next,
      cache: "force-cache",
    })
    .then(({ regions }) => regions)
    .catch(medusaError)
}

export const retrieveRegion = async (id: string) => {
  const next = {
    ...(await getCacheOptions(["regions", id].join("-"))),
  }

  return sdk.client
    .fetch<{ region: HttpTypes.StoreRegion }>(`/store/regions/${id}`, {
      method: "GET",
      next,
      cache: "force-cache",
    })
    .then(({ region }) => region)
    .catch(medusaError)
}

const regionMap = new Map<string, HttpTypes.StoreRegion>()

export const getRegion = async (countryCode: string) => {
  const code = (countryCode || process.env.NEXT_PUBLIC_DEFAULT_REGION || "cn").toLowerCase()
  if (regionMap.has(code)) return regionMap.get(code)

  // Network failures must not be mistaken for a missing product (404).
  const regions = await listRegions()
  if (!regions?.length) throw new Error("No regions returned by the store")
  for (const region of regions) {
    for (const country of region.countries ?? []) {
      if (country.iso_2) regionMap.set(country.iso_2.toLowerCase(), region)
    }
  }
  return regionMap.get(code)
}
