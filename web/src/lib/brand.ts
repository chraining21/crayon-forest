// 招牌：交件時由開發者設定，老闆不在後台改。換一個客人就改這份檔。

export type ThemeId = "crayon" | "storybook" | "kraft";

export const brand = {
  name: "蠟筆森林兒童美術",
  shortName: "蠟筆森林",
  tagline: "讓孩子用自己的顏色，畫出看見的世界",
  description:
    "4～12 歲的小班制兒童美術教室。線上選課、報名、繳費，一次完成；上課提醒和繳費通知直接傳到家長的 LINE。",
  defaultTheme: "crayon" as ThemeId,
  isDemo: true,
};

export const themes: { id: ThemeId; label: string; hint: string }[] = [
  { id: "crayon", label: "蠟筆畫", hint: "米色圖畫紙上的蠟筆" },
  { id: "storybook", label: "森林繪本", hint: "安靜的水彩繪本" },
  { id: "kraft", label: "手作本", hint: "牛皮紙和紙膠帶" },
];

export const ageGroups = {
  toddler: { label: "幼兒班", range: "4～6 歲", min: 4, max: 6 },
  kids: { label: "兒童班", range: "7～12 歲", min: 7, max: 12 },
} as const;
