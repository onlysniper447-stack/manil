import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Manil | Private payment memory on BNB Chain",
  description:
    "Private AI payment agent with encrypted local memory and shielded AnomaPay transfers on BNB Chain.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="manil-canvas min-h-screen text-[var(--text-primary)] selection:bg-[#7ec4ea]/30 selection:text-[#f3f4f6]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
