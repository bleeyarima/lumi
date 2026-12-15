import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/fraunces";
import { CartProvider } from "@/components/CartProvider";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getSettings } from "@/lib/data";
import { siteUrl } from "@/lib/format";
import { getUser } from "@/lib/supabase/server";
import "./globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Lumi's Spark | Fashion, Kitchen & Household in Nigeria", template: "%s | Lumi's Spark" },
  description: "Shop women's fashion, accessories, kitchen and household essentials from Lumi's Spark. Prices in Naira, delivery arranged across Nigeria.",
  openGraph: { siteName: "Lumi's Spark", locale: "en_NG", type: "website" },
};
export const viewport: Viewport = { themeColor: "#fbf7ef" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, user] = await Promise.all([getSettings(), getUser()]);
  return (
    <html lang="en-NG">
      <body>
        <CartProvider userId={user?.id ?? null}>
          <Header announcement={s.announcement} />
          <main className="min-h-[60vh]">{children}</main>
          <Footer s={s} />
        </CartProvider>
      </body>
    </html>
  );
}
