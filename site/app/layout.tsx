import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { config, siteUrl } from "@/lib/config";
import { getT } from "@/lib/i18n-server";
import { Providers } from "@/components/kit/providers";
import { Toaster } from "@/components/ui/sonner";
import { isWaiting } from "@/lib/gate";
import { launchMetadata } from "@/components/launch/launch-view";

export async function generateMetadata(): Promise<Metadata> {
  if (await isWaiting()) return { metadataBase: new URL(siteUrl), applicationName: config.name, ...(await launchMetadata()) };
  const { t } = await getT();
  return {
    metadataBase: new URL(siteUrl),
    title: t("meta.title"),
    description: t("meta.description"),
    applicationName: config.name,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: config.name,
      title: t("meta.title"),
      description: t("meta.description"),
      url: "/",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: t("home.title") }],
    },
    twitter: { card: "summary_large_image", title: t("meta.title"), description: t("meta.description"), images: ["/og.png"] },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { locale, messages } = await getT();
  return (
    <html lang={locale}>
      <head>
        <link rel="preload" href="/fonts/figtree-latin.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <Providers locale={locale} messages={messages}>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
