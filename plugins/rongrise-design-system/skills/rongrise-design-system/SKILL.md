---
name: rongrise-design-system
description: 榕耀管顧（RongRise Consulting）品牌與設計規範 v1.0——色彩 token、字型、元件、標誌與文案語氣。只要製作、修改或審閱榕耀管顧／榕耀管理顧問的任何對外產出，就使用本 skill：官網與網頁、提案與簡報（PPTX／HTML）、Word／PDF 文件、社群圖卡、電子報、品牌審稿，即使使用者沒說「設計系統」或「品牌規範」。涉及 RongRise、榕耀、決策榕樹標誌、「管理為本・AI 為用」時也要使用。Use for any RongRise (榕耀管顧) branded deliverable, token lookup, logo choice or brand-voice check.
---

# 榕耀管顧 Design System（v1.0 凍結）

這個 skill 讓你做出來的東西長得、讀起來都像榕耀。規範已凍結（2026/11/29）：不新增識別色、不換字型、不改架構。需要微調色值時，改完要記錄並回報，不要自行定案。

## 開始前

1. 讀 `references/brand-book.md`：內容原則、色彩分工、字型、版面、標誌、圖像。這是規範的完整版，下面只是摘要。
2. 要寫 CSS／HTML 時，引入 `assets/tokens.css` 與 `assets/bundle.css`，用 `.rr-*` 類別與 `var(--token)`。元件細節看 `references/components.md`，可開啟的範例在 `assets/components/<名稱>/preview.html`。
3. 要取色值、字級、間距時，查 `assets/tokens.json`；每個 token 都有 usage 說明。
4. 要放標誌時，從 `assets/logos/` 挑，挑法見下方「標誌」。

## 硬規則

這幾條是品牌一致性的底線，原因都寫在後面，違反會讓成品被客戶一眼看出不對勁。

- **不和掄元混用。** 榕耀管理顧問（RongRise）與掄元管理顧問（LearnChamp）是兩家公司，名稱、英文名、品牌元素各自獨立。混用會讓客戶搞不清楚提案來自哪一家。
- **色彩一律取 token，不寫死色碼。** 這樣深底版才能靠 `data-theme="dark"` 自動切換，品牌微調時也只改一處。頁尾固定深底是唯一例外。
- **亮綠 `brand-sprout` 只做小面積焦點。** 深底才可排短標；亮底不排亮綠字、不排小字，因為對比不足。
- **榕金 `brand-gold` 用於細線與圖形。** 不排內文；作為字色只限 24px 以上標題。
- **狀態色**（danger、success、warning、info）只用在表單、提示框與系統訊息，並一定搭配文字或圖示，不能只靠顏色。
- **字型只用 Noto Sans TC**（內文與無襯線標題）；官網首屏與課程頁大標可改用 Noto Serif TC，同頁只選一套標題字型，h2 以下一律無襯線。兩者都是開源字型。不用 Inter、IBM Plex Sans TC、Playfair Display。
- **間距以 4px 為基數**；按鈕與標籤用 `radius-pill`，卡片用 `radius-lg`。簡報 16:9（1920×1080），四邊安全距 80px。
- **舊的「靛藍版」2.0 與 2026/10 人形標誌已停用**，不要沿用任何舊色票或舊標誌。

## 標誌

主標誌是「決策榕樹」。選檔的原則：

- 深底用 `reverse`，亮底用 `color`，彩色底或照片上用 `mono-white`，單色印刷用 `mono-green`。
- 顯示高度低於 32px 換 `mark-small`；favicon 用 `favicon-color`／`favicon-reverse`。
- 周圍留白至少樹冠高度的一半；不拉伸、不改色、不加陰影、不旋轉、不拆開重組。
- 本 skill 內含純圖示 `mark`、`mark-small`、`favicon` 共 10 個 SVG。橫式 `horizontal`、直式 `stacked` 的字標檔（各 4 個色版）尚未收進來；需要時請使用者提供，沒有檔案就用純文字「榕耀管顧」，不要自己畫或近似重製標誌。

## 文案語氣

- 台灣繁體中文。對企業客戶用「您」，社群與課堂可用「你」。
- 標語：「管理為本・AI 為用」（Management First. AI in Service.）。
- 內容順序：管理情境 → 問題診斷 → 管理原則 → AI 的適用位置 → 人的責任與流程 → 成效檢視 → 下一步。
- 避免用詞：全面賦能、AI 顛覆一切、一站式解方、保證成功、零風險、效率翻倍。
- 數字、案例、引言與資格要可追溯；沒有來源就標「待確認」。對外文件不提其他客戶名稱。
- 圖像取向：清楚的資訊層級、抽象資料流、少量 AI 節點；不要機器人主視覺、賽博龐克霓虹、虛構數據或儀表板。

## 套用到不同產出

- **網頁／HTML：** 引入 token 與 bundle，手機斷點 720px。
- **簡報／PPTX：** 封面用 `brand-midnight` 底、橫式反白標誌、標題上方一條 `brand-gold` 短線（見 `references/components.md` 的 SlideCover）；色值與字級照 `tokens.json`。
- **Word／PDF：** 亮底版，標題用 `heading`、正文用 `ink`、底色 `surface`。
- **審稿：** 對照上面的硬規則逐條檢查，回報違規處與建議改法。

規範沒寫到的情況，不要自己發明新色、新字型或新元件。照最接近的既有 token 做，並說明你的取捨。
