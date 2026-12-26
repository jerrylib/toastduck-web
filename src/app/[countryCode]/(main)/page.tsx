import { Metadata } from "next"

import New from "@modules/home/components/new"
import Hot from "@modules/home/components/hot"
import { getCanonicalUrl, getHreflangAlternates } from "@lib/util/seo"

type Props = {
  params: Promise<{ countryCode: string }>
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const canonicalUrl = getCanonicalUrl("", params.countryCode)
  const alternates = await getHreflangAlternates("")

  return {
    title: "Industrial Electrical Supply & Parts",
    description:
      "Shop industrial electrical supplies from ABB, Schneider Electric and Siemens, including circuit breakers, contactors and automation equipment.",
    keywords: ["circuit breaker", "MCB", "Schneider Electric", "ABB", "Siemens", "power distribution", "electrical components", "industrial automation"],
    openGraph: {
      title: "Industrial Electrical Supply & Parts | Toast Duck Store",
      description: "Shop industrial electrical supplies from ABB, Schneider Electric and Siemens, including circuit breakers, contactors and automation equipment.",
      type: "website",
      url: canonicalUrl,
      images: [
        {
          url: "https://images.toastduck.com/IMG_2039_20191017-235429_1080x-01KPA9TZR3Y88K9ZN452VE0SEE.webp",
          width: 1080,
          height: 690,
          alt: "Toast Duck Store - Professional Power Distribution Components",
        },
      ],
    },
    alternates: {
      canonical: canonicalUrl,
      languages: alternates.languages,
    },
  }
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params
  const { countryCode } = params

  return (
    <>
      <New countryCode={countryCode} />
      <Hot countryCode={countryCode} />
    </>
  )
}
