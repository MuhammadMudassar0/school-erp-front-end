import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, Spectral } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/app-header";
import { AppMain } from "@/components/app-main";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth-context";

const bodyFont = IBM_Plex_Sans({
  variable: "--font-body",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const dataFont = IBM_Plex_Mono({
  variable: "--font-data",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const displayFont = Spectral({
  variable: "--font-display",
  weight: ["500", "600"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "School ERP",
  description: "Admissions and student records",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${dataFont.variable} ${displayFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <AppHeader />
          <AppMain>{children}</AppMain>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
