import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TradesProvider } from "@/store/tradesStore";
import { SeedLoader } from "@/components/SeedLoader";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Options Tracker",
  description: "Track your options trading performance",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} h-full bg-gray-50 dark:bg-gray-950 antialiased`}>
        <TradesProvider>
          <SeedLoader />
          {children}
        </TradesProvider>
      </body>
    </html>
  );
}
