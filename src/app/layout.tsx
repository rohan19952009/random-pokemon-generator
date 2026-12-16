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
    default: "Random Pokémon Generator — Gen 1–9 Team & Nuzlocke Picker",
    template: "%s | Random Pokemon Generator",
  },
  description:
    "Generate random Pokémon across all 9 generations (#0001–#1025), roll Nuzlocke & balanced teams, check IVs & type weaknesses, and play browser Pokémon games.",
  keywords: [
    "random pokemon generator",
    "random pokemon picker",
    "random pokemon team generator",
    "nuzlocke pokemon generator",
    "pokemon stats database",
    "pokemon type calculator",
  ],
  authors: [{ name: "Random Pokemon Generator" }],
  creator: "Random Pokemon Generator",
  publisher: "Random Pokemon Generator",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://randompokemongenerator.info"),
  openGraph: {
    title: "Random Pokémon Generator — Gen 1–9 Team & Nuzlocke Picker",
    description:
      "Roll random Pokémon from Kanto (#1) to Paldea (#1025) by region, elemental type, starter, or legendary filters, and plan balanced teams.",
    url: "https://randompokemongenerator.info/",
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
    title: "Random Pokémon Generator — Gen 1–9 Team & Nuzlocke Picker",
    description:
      "Free browser Random Pokémon Generator covering all 1,025 Gen 1–9 species, Nuzlocke runs, and Pokédex tools.",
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
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://raw.githubusercontent.com" />
        <link rel="dns-prefetch" href="https://raw.githubusercontent.com" />
        <link rel="dns-prefetch" href="https://pokeapi.co" />
        <link rel="dns-prefetch" href="https://sprites.pokemon-fusion-generator.org" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link
          rel="sitemap"
          type="application/xml"
          href="https://randompokemongenerator.info/sitemap.xml"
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
