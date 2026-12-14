import { getBaseURL } from "@lib/util/env"
import { GA_MEASUREMENT_ID } from "@lib/config"
import { GoogleAnalytics } from "@next/third-parties/google"
import { Metadata } from "next"
import "styles/globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
  title: {
    default: "Toast Duck Store - ABB, Schneider & Siemens Electrical Products",
    template: "%s | Toast Duck Store",
  },
  description: "Shop ABB, Schneider Electric, Siemens and other electrical products, including circuit breakers, automation equipment and power distribution components.",
  keywords: ["circuit breaker", "MCB", "Schneider Electric", "ABB", "Siemens", "power distribution", "electrical components", "industrial automation"],
  authors: [{ name: "Toastduck International Business Co., Limited" }],
  creator: "Toast Duck",
  publisher: "Toast Duck Store",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.toastduck.com",
    siteName: "Toast Duck Store",
    title: "Toast Duck Store - ABB, Schneider & Siemens Electrical Products",
    description: "Shop ABB, Schneider Electric, Siemens and other electrical products, including circuit breakers, automation equipment and power distribution components.",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Toast Duck Store - ABB, Schneider and Siemens electrical products",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Toast Duck Store - ABB, Schneider & Siemens Electrical Products",
    description: "Shop ABB, Schneider Electric, Siemens and other electrical products, including circuit breakers, automation equipment and power distribution components.",
    images: ["/og-image.jpg"],
  },
}

export default function RootLayout(props: { children: React.ReactNode }) {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Toastduck International Business Co., Limited",
    alternateName: "多士達國際商務有限公司",
    url: "https://www.toastduck.com",
    logo: "https://www.toastduck.com/logo.png",
    description: "Shop ABB, Schneider Electric, Siemens and other electrical products, including circuit breakers, automation equipment and power distribution components.",
    sameAs: [],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      availableLanguage: ["English", "Chinese", "Danish"],
    },
    address: {
      "@type": "PostalAddress",
      addressCountry: "HK",
      addressLocality: "Hong Kong",
    },
  }

  return (
    <html lang="en" data-mode="light">
      <head>
        {/* Google Analytics 4 */}
        {GA_MEASUREMENT_ID && <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body>
        <main className="relative">{props.children}</main>
      </body>
    </html>
  )
}
