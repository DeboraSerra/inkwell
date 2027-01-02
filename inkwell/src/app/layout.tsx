import { Toasts } from "@/components/layout/Toasts";
import { SidebarProvider } from "@/components/ui/sidebar";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Metadata } from "next";
import { SITE_URL } from "@/config/site";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// What every page has unless it says otherwise. A shared link shows the page's own title and
// description, with the picture beside this file (opengraph-image.jpg, 1200x630).
export const metadata: Metadata = {
  title: "Inkwell",
  description: "Keep your TBR, your wishlist and every book you read, in a journal that fills itself as you go.",
  metadataBase: new URL(SITE_URL),
  // Only the pages that say otherwise are in search engines (F32f).
  robots: { index: false },
  openGraph: { siteName: "Inkwell", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang='en'
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className='min-h-full flex flex-col bg-slate-950'>
        <ToastProvider>
          <SidebarProvider>
            <TooltipProvider>{children}</TooltipProvider>
            <Toasts />
          </SidebarProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
