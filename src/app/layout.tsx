import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import GlobalHeader from "@/components/GlobalHeader";
import GlobalFooter from "@/components/GlobalFooter";
import { LabProvider } from "@/context/LabContext";
import LabTeamBar from "@/components/LabTeamBar";
import DeferredThirdParty from "@/components/DeferredThirdParty";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0a0c10",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "Random Pokemon Generator | Official #1 Pokémon Discovery Tool",
    template: "%s | Random Pokemon Generator",
  },
  description:
    "The most advanced Random Pokemon Generator! Generate random Pokémon across all 9 generations (Kanto #1 to Paldea #1025), fuse any two species, calculate IVs & catch rates, and build competitive teams.",
  keywords: [
    "random pokemon generator",
    "pokemon generator",
    "nuzlocke pokemon generator",
    "random pokemon picker",
    "pokemon team builder",
    "pokemon fusion generator",
    "pokemon stats database",
  ],
  authors: [{ name: "Random Pokemon Generator Team" }],
  creator: "Random Pokemon Generator",
  publisher: "Random Pokemon Generator",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://randompokemongenerator.info"),
  alternates: {
    canonical: "https://randompokemongenerator.info",
  },
  openGraph: {
    title: "Advanced Random Pokemon Generator",
    description:
      "The ultimate tool for generating random Pokémon across Gen 1–9. Perfect for Nuzlockes, teambuilding, fusions, and discovery.",
    url: "https://randompokemongenerator.info",
    siteName: "Random Pokemon Generator",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Random Pokemon Generator Preview",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Advanced Random Pokemon Generator",
    description: "The most advanced Random Pokemon Generator covering all 1,025 species.",
    images: ["/og-image.png"],
  },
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Random Pokemon Generator",
    url: "https://randompokemongenerator.info",
    logo: "https://randompokemongenerator.info/logo-v2.webp",
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="preconnect"
          href="https://sprites.pokemon-fusion-generator.org"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://sprites.pokemon-fusion-generator.org" />
        <link rel="preconnect" href="https://raw.githubusercontent.com" />
        <link rel="dns-prefetch" href="https://raw.githubusercontent.com" />
        <link rel="dns-prefetch" href="https://pokeapi.co" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link
          rel="sitemap"
          type="application/xml"
          href="https://randompokemongenerator.info/sitemap.xml"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${outfit.variable} font-sans antialiased`}>
        <LabProvider>
          <div className="min-h-screen flex flex-col bg-lab-bg text-lab-text">
            <GlobalHeader />
            <main className="flex-grow">{children}</main>
            <GlobalFooter />
            <LabTeamBar />
          </div>
        </LabProvider>
        <DeferredThirdParty />
      </body>
    </html>
  );
}
