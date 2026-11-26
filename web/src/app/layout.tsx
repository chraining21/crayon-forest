import type { Metadata, Viewport } from "next";
import { Huninn, Iansui, LXGW_WenKai_TC, Noto_Sans_TC } from "next/font/google";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { brand } from "@/lib/brand";
import "./globals.css";

// 中文字型用 unicode-range 切片，瀏覽器只下載用到的字，所以不預載。
const noto = Noto_Sans_TC({
  variable: "--font-noto",
  weight: ["400", "700"],
  subsets: ["latin"],
  preload: false,
});
const huninn = Huninn({
  variable: "--font-huninn",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});
const wenkai = LXGW_WenKai_TC({
  variable: "--font-wenkai",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});
const iansui = Iansui({
  variable: "--font-iansui",
  weight: "400",
  subsets: ["latin"],
  preload: false,
});

// 分享預覽圖要用完整網址：自己設定的網址 > Vercel 自動提供的正式網址 > 本機
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${brand.name}｜4～12 歲小班美術課`, template: `%s｜${brand.shortName}` },
  description: brand.description,
  openGraph: {
    title: brand.name,
    description: brand.description,
    locale: "zh_TW",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf6ec",
};

// 在畫面出來前套用上次選的風格，避免閃一下預設色。
const themeInit = `try{var t=localStorage.getItem('crayon-forest-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant-TW"
      data-theme={brand.defaultTheme}
      className={`${noto.variable} ${huninn.variable} ${wenkai.variable} ${iansui.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        {children}
        {brand.isDemo && <ThemeSwitcher />}
      </body>
    </html>
  );
}
