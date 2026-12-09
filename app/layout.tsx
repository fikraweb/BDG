import type { Metadata } from "next";
import { BRAND_NAME } from "@/lib/company";
import "./globals.css";
import "./bdg-theme.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://by-bdg.com"),
  title: `${BRAND_NAME} | البوابة`,
  description: "بوابة BDG للطلبات والوثائق.",
  robots: { index: false, follow: false },
  icons: {
    icon: { url: "/images/bdg-logo.webp", type: "image/webp", sizes: "384x384" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar">
      <body className="antialiased">{children}</body>
    </html>
  );
}
