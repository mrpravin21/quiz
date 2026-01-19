// app/layout.tsx
import type { Metadata } from "next";
import { MantineProvider } from "@mantine/core";
import { Sora, Inter } from "next/font/google"; // Import fonts
import "@mantine/core/styles.css";
import "./globals.css"; // Ensure globals are imported

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lumina Quiz",
  description: "Premium AI Quiz Experience",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sora.variable} ${inter.variable}`}>
      <body>
        <MantineProvider>     {children}</MantineProvider>

      </body>
    </html>
  );
}
