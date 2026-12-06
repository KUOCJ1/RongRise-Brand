# 榕耀管顧 Design System（Claude plugin／skill）

榕耀管顧（RongRise Consulting）的品牌與設計規範 v1.0（2026/11/29 凍結）。讓 Claude 在製作榕耀的網頁、簡報、文件與社群素材時，自動套用正確的色彩、字型、元件、標誌與文案語氣。

## 安裝

**Claude Code（plugin）**

```
/plugin marketplace add KUOCJ1/RongRise-Brand
/plugin install rongrise-design-system@rongrise
```

**只裝 skill（任何支援 Agent Skills 的工具）**：把 `plugins/rongrise-design-system/skills/rongrise-design-system/` 整個資料夾複製到工具的 skills 目錄。

**不支援 skill 的工具**：直接讀 `skills/rongrise-design-system/references/brand-book.md` 與 `assets/tokens.css`，或貼上 `SKILL.md` 當指示。

## 內容

- `skills/rongrise-design-system/SKILL.md`：觸發條件、硬規則、標誌選用、文案語氣
- `references/`：品牌書、元件規格
- `assets/`：`tokens.css`、`tokens.json`、`bundle.css`、元件預覽、標誌 SVG

## 已知缺口

橫式與直式字標 SVG（各 4 個色版）尚未收入，目前內含純圖示、小尺寸圖示與 favicon。

## 授權

品牌名稱、標誌與視覺資產屬榕耀管理顧問所有，保留所有權利。公開供查閱與用於製作榕耀官方產出，未經同意不得用於其他品牌或商業用途。
