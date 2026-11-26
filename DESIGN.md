---
name: 蠟筆森林兒童美術
description: 像小孩用蠟筆畫在米色圖畫紙上的兒童美術教室網站
colors:
  paper: "#FBF6EC"
  paper-deep: "#F3EAD7"
  ink: "#3B2F2A"
  ink-soft: "#6B5B52"
  crayon: "#C2461F"
  crayon-deep: "#9E3615"
  leaf: "#5B8C3A"
  sky: "#4A90C2"
  card: "#FFFDF8"
  danger: "#B3261E"
typography:
  display:
    fontFamily: "Huninn, 'Noto Sans TC', sans-serif"
    fontSize: "2.25rem"
    fontWeight: 400
    lineHeight: 1.25
  heading:
    fontFamily: "Huninn, 'Noto Sans TC', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.3
  body:
    fontFamily: "'Noto Sans TC', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  small:
    fontFamily: "'Noto Sans TC', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  wobble: "255px 15px 225px 15px / 15px 225px 15px 255px"
  sm: "8px"
  md: "16px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.crayon}"
    textColor: "#FFFFFF"
    rounded: "{rounded.wobble}"
    padding: "12px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.crayon-deep}"
  button-secondary:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.wobble}"
    padding: "12px 24px"
    height: "48px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.wobble}"
    padding: "24px"
  input:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "48px"
---

# 蠟筆森林兒童美術 Design

## Overview
主題 A「蠟筆畫在紙上」（預設）：像小孩用蠟筆畫在米色圖畫紙上。溫暖、手作、有點不完美，但資訊清楚。前台（招生、報名）是 Persuade 模式：讓家長想報名；後台是 Operate 模式：清楚好掃讀，手繪感只留在細節（標題劃線、空狀態插畫），表格和表單保持規矩。

所有顏色、字體、裝飾都透過 CSS 變數由 `data-theme` 切換。展示站右下角有「換風格」按鈕，可切到另外兩套（見〈Alternate Themes〉），版面不變。

## Colors

### Primary
- `crayon` #C2461F：主要按鈕、連結、重點。白字在上面 5.0:1；在 paper 上當文字 4.65:1。
- `crayon-deep` #9E3615：hover、按下。

### Secondary
- `leaf` #5B8C3A、`sky` #4A90C2：只用於裝飾（蠟筆劃線、插畫、年齡組標籤底色塊），在 paper 上對比不足 4.5:1，**不可當內文文字色**。

### Neutral
- `paper` #FBF6EC 頁面底色；`paper-deep` #F3EAD7 區塊交替底色；`card` #FFFDF8 卡片。
- `ink` #3B2F2A 主文字（11.99:1）；`ink-soft` #6B5B52 次要文字（6.0:1）。

### Named Rules
- **裝飾色不寫字**：leaf、sky 只畫線和色塊。
- **錢用 ink**：價格、總額一律 ink 粗體，不用彩色。

## Typography
- 標題：粉圓 Huninn（Google Fonts），圓潤像小孩的字。
- 內文：Noto Sans TC。內文 16px 起，行高 1.7。
- 價格數字用 `font-variant-numeric: tabular-nums`。

### Hierarchy
display 36px（手機 28px）→ heading 24px → body 16px → small 14px（最小，只用於輔助說明）。

## Layout
手機優先，以 375px 設計，768px、1024px 往上加欄。內容最大寬 1080px。區塊間距 64px（手機 40px）。

## Elevation & Depth
卡片用 2px ink 手繪感 wobble 邊框，搭配往下偏移、帶模糊的暖棕色柔和陰影（`0 6px 18px rgb(59 47 42 / 0.10)`），不用零模糊的硬色塊影子。按鈕按下時往下沉 1px。

## Shapes
- `wobble` 不對稱圓角，做出手繪歪歪的框，用在卡片和按鈕。
- 輸入框用規矩的 8px 圓角，保持好填。
- 標題下方一條 SVG 蠟筆劃線（crayon 或 leaf），略微起伏。

## Components

### Buttons
主要按鈕 crayon 底白字，48px 高，wobble 框。次要按鈕 card 底、2px ink 邊框。

### Cards / Containers
課程卡：card 底、wobble 邊框、柔和陰影；上方插畫佔位、年齡組標籤、名稱、時段、「從 $【待填】起」、剩餘名額。

### Inputs / Fields
標籤在欄位上方（不只用 placeholder），錯誤訊息在欄位下方 danger 色，送出失敗聚焦第一個錯誤。

### Navigation
手機：頂部教室名＋漢堡選單，底部固定「我要報名」按鈕。桌機：頂部橫向選單。

### 方案選擇器（Signature）
像點手搖飲：方案用大塊可點選的卡片（單選），加購用勾選卡片，底部固定顯示即時總額。

## Do's and Don'ts

### Do:
- 用手繪 SVG 小插畫（蠟筆、畫筆、葉子）當裝飾和空狀態。
- 示範資料清楚標示【待填】或「示範」。
- 頁尾標「與 AI 協作完成」。

### Don't:
- 不用 emoji 當圖示。
- 不捏造價格、地址、評價、學生作品照片。
- 後台表格不加歪框和陰影，保持整齊。

## Alternate Themes
同一版面，只換 CSS 變數、字體與裝飾。

### B 森林繪本 `data-theme="storybook"`
- paper #F3F1E7、ink #2E3A2F、primary 森林綠 #3F6B4A（白字 OK、在底上 5.43:1）、accent 莓果紅 #B5485D（4.58:1）、芥末黃 #E2A93B 只當裝飾。
- 標題字：霞鶩文楷 TC（LXGW WenKai TC）；內文 Noto Sans TC。
- 裝飾：水彩暈染色塊取代蠟筆劃線；卡片用柔和圓角 16px。

### C 牛皮紙手作本 `data-theme="kraft"`
- paper #EFE3CF、ink #2B2B2B、primary 用加深番茄紅 #B83A26（4.51:1）；原番茄紅 #E2553D 與筆記本藍 #6C8EBF 只當裝飾。
- 標題字：芫荽 Iansui；內文 Noto Sans TC。
- 裝飾：紙膠帶貼角、拍立得框的作品圖、筆記本橫線底紋。
