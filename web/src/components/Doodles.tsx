import type { Course } from "@/lib/types";

/** 標題底線：三套風格各一種，CSS 依 data-theme 顯示對應的那條 */
export function Underline() {
  return (
    <>
      <svg className="underline underline-crayon" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 9c22-5 41-4 62-2s38 3 58-1 41-5 74-1" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" opacity=".85" />
        <path d="M8 11c30-3 55-2 85-1s60 0 100-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".45" />
      </svg>
      <svg className="underline underline-storybook" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
        <ellipse cx="60" cy="8" rx="58" ry="5" fill="currentColor" opacity=".25" />
        <ellipse cx="130" cy="7" rx="66" ry="4" fill="currentColor" opacity=".2" />
      </svg>
      <svg className="underline underline-kraft" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 7h196" stroke="currentColor" strokeWidth="2.5" strokeDasharray="10 7" strokeLinecap="round" />
      </svg>
    </>
  );
}

/** 課程插畫：用手繪感 SVG 當佔位圖，之後可換成教室實拍 */
export function CourseArt({ art, label }: { art: Course["art"]; label: string }) {
  const common = {
    viewBox: "0 0 240 150",
    role: "img" as const,
    "aria-label": `${label} 示意插畫（佔位圖）`,
    className: "course-art",
  };
  const stroke = {
    fill: "none",
    stroke: "var(--ink)",
    strokeWidth: 3,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (art) {
    case "crayon":
      return (
        <svg {...common}>
          <path d="M30 120c40-30 70 10 110-20s60-10 80-30" fill="none" stroke="var(--deco-3)" strokeWidth="14" strokeLinecap="round" opacity=".55" />
          <path d="M20 70c30-20 60 15 95-5s55-25 100 5" fill="none" stroke="var(--deco-2)" strokeWidth="12" strokeLinecap="round" opacity=".45" />
          <g transform="rotate(-25 120 75)">
            <rect x="70" y="62" width="90" height="22" rx="4" fill="var(--primary)" />
            <path d="M160 62l22 11-22 11z" fill="var(--primary-deep)" />
            <rect x="92" y="62" width="10" height="22" fill="var(--card)" opacity=".6" />
            <rect x="70" y="62" width="90" height="22" rx="4" {...stroke} />
          </g>
          <circle cx="190" cy="40" r="6" fill="var(--deco-1)" />
          <circle cx="50" cy="35" r="4" fill="var(--deco-3)" />
        </svg>
      );
    case "clay":
      return (
        <svg {...common}>
          <ellipse cx="120" cy="128" rx="80" ry="10" fill="var(--ink)" opacity=".08" />
          <path d="M70 120c-10-40 20-70 55-70s60 25 50 70z" fill="var(--deco-3)" />
          <circle cx="95" cy="52" r="14" fill="var(--deco-3)" />
          <circle cx="150" cy="52" r="14" fill="var(--deco-3)" />
          <path d="M70 120c-10-40 20-70 55-70s60 25 50 70z" {...stroke} />
          <circle cx="105" cy="85" r="4" fill="var(--ink)" />
          <circle cx="140" cy="85" r="4" fill="var(--ink)" />
          <path d="M115 100q8 7 16 0" {...stroke} />
          <circle cx="95" cy="98" r="6" fill="var(--primary)" opacity=".35" />
          <circle cx="152" cy="98" r="6" fill="var(--primary)" opacity=".35" />
        </svg>
      );
    case "watercolor":
      return (
        <svg {...common}>
          <circle cx="80" cy="70" r="42" fill="var(--deco-2)" opacity=".35" />
          <circle cx="130" cy="85" r="38" fill="var(--deco-1)" opacity=".3" />
          <circle cx="165" cy="60" r="30" fill="var(--deco-3)" opacity=".4" />
          <path d="M40 120c30-12 60 8 90-4s50-10 75 2" fill="none" stroke="var(--deco-2)" strokeWidth="6" strokeLinecap="round" opacity=".6" />
          <g transform="rotate(35 175 95)">
            <rect x="150" y="90" width="70" height="8" rx="3" fill="var(--ink)" />
            <path d="M150 88c-14 0-22 4-26 6 4 2 12 6 26 6z" fill="var(--primary)" />
          </g>
        </svg>
      );
    case "sketch":
      return (
        <svg {...common}>
          <ellipse cx="128" cy="128" rx="60" ry="8" fill="var(--ink)" opacity=".1" />
          <path d="M120 50c-25-12-55 5-52 38 3 30 28 45 52 35 24 10 49-5 52-35 3-33-27-50-52-38z" {...stroke} fill="var(--card)" />
          <path d="M120 50c0-12 4-20 12-26" {...stroke} />
          <path d="M126 36c10-8 24-6 30 2-10 6-22 6-30-2z" fill="var(--deco-1)" />
          <path d="M140 70c14 8 20 22 18 36M146 66c8 6 12 12 14 20" stroke="var(--ink)" strokeWidth="1.5" opacity=".5" fill="none" />
          <path d="M150 112l20-6M154 118l20-6M158 124l18-5" stroke="var(--ink)" strokeWidth="1.5" opacity=".4" />
        </svg>
      );
    case "collage":
      return (
        <svg {...common}>
          <rect x="40" y="30" width="70" height="60" fill="var(--deco-2)" opacity=".5" transform="rotate(-6 75 60)" />
          <circle cx="150" cy="65" r="34" fill="var(--deco-3)" opacity=".6" />
          <path d="M90 80l40 50H50z" fill="var(--deco-1)" opacity=".55" />
          <rect x="130" y="95" width="70" height="30" fill="var(--primary)" opacity=".4" transform="rotate(5 165 110)" />
          <path d="M40 30h70v60H40z" {...stroke} transform="rotate(-6 75 60)" strokeDasharray="6 6" />
          <rect x="62" y="22" width="40" height="12" fill="var(--card)" opacity=".8" transform="rotate(-10 82 28)" />
        </svg>
      );
  }
}

/** 首頁主視覺：一張畫架上的畫 */
export function HeroArt() {
  return (
    <svg viewBox="0 0 360 320" role="img" aria-label="畫架上的蠟筆畫（示意插畫）" className="hero-art">
      <path d="M100 300l50-230M260 300l-50-230M180 60v240" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      <rect x="70" y="40" width="220" height="170" rx="6" fill="var(--card)" stroke="var(--ink)" strokeWidth="4" />
      <path d="M90 180c30-40 60-20 90-50s60-10 90-40" fill="none" stroke="var(--deco-1)" strokeWidth="12" strokeLinecap="round" opacity=".7" />
      <circle cx="235" cy="85" r="24" fill="var(--deco-3)" opacity=".9" />
      <path d="M235 50v-8M235 128v-8M200 85h-8M278 85h-8M210 60l-6-6M266 116l-6-6M260 60l6-6M210 110l-6 6" stroke="var(--deco-3)" strokeWidth="4" strokeLinecap="round" />
      <path d="M100 190l30-45 22 28 18-20 35 37z" fill="var(--deco-2)" opacity=".55" />
      <path d="M95 150c10-6 18-4 24 2" fill="none" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
      <rect x="66" y="205" width="228" height="12" rx="4" fill="var(--ink)" />
      <g transform="rotate(-18 300 270)">
        <rect x="262" y="262" width="70" height="16" rx="3" fill="var(--primary)" stroke="var(--ink)" strokeWidth="3" />
        <path d="M332 262l16 8-16 8z" fill="var(--primary-deep)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <g transform="rotate(12 40 280)">
        <rect x="10" y="272" width="60" height="16" rx="3" fill="var(--deco-1)" stroke="var(--ink)" strokeWidth="3" />
        <path d="M70 272l14 8-14 8z" fill="var(--deco-1)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
