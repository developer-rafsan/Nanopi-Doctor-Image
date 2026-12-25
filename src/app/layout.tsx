import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { ThemeProvider } from "@/hooks/use-theme";
import { FilesProvider } from "@/contexts/files-context";
import { ConfigProvider } from "@/contexts/config-context";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: {
    default: "doctor-image — Free Image Processing & Compression",
    template: "%s | doctor-image",
  },
  description:
    "Convert, compress, resize, crop, and optimize images entirely on your own server. 100% open-source, privacy-first image processing with Sharp.",
  keywords: [
    "image converter",
    "image compressor",
    "resize image",
    "webp",
    "avif",
    "image processing",
    "open source",
    "running on Vercel",
  ],
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className={`${GeistSans.variable} ${GeistMono.variable} flex min-h-full flex-col`}>
        <ThemeProvider>
          <ConfigProvider>
            <FilesProvider>
              <Navbar />
              <main className="flex-1">{children}</main>
              <Footer />
            </FilesProvider>
          </ConfigProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
