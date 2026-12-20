import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/Toast";
import { SplashScreen } from "@/components/SplashScreen";
import { MotionProvider } from "@/components/MotionProvider";
import { PwaManager } from "@/components/PwaManager";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export const metadata: Metadata = {
  title: "Portal Kelas IF-04 | Jadwal Kuliah & Tugas",
  description:
    "Portal ringkas jadwal kuliah dan pelacak tugas mahasiswa IF-04 semester ganjil (mahasiswa baru).",
  applicationName: "Portal Kelas IF-04",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Portal IF-04",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var k="jadwal-kelas-theme",t=localStorage.getItem(k);var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plexSans.variable} ${plexMono.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-[#fafafa] dark:bg-[#09090b] text-[#09090b] dark:text-[#f4f4f5] text-sm antialiased selection:bg-emerald-500/20 selection:text-emerald-950 dark:selection:text-emerald-100">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:min-h-[44px] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-zinc-900 focus:text-white dark:focus:bg-zinc-100 dark:focus:text-zinc-900 focus:text-xs focus:font-semibold focus:shadow-lg"
        >
          Lewati ke konten utama
        </a>
        <ThemeProvider>
          <MotionProvider>
            <ToastProvider>
              <PwaManager />
              <SplashScreen />
              {children}
            </ToastProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
