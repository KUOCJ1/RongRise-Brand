表單欄位。每個欄位用 `.rr-field` 包起來，由上而下是 `label`、輸入元件、說明或錯誤訊息。

輸入框、下拉選單、多行文字都用 `.rr-input`：
- 高度至少 44px。
- 字級 16px，避免手機自動放大。
- 邊框 `border-strong`，底色 `surface-raised`，圓角 `radius-md`。

各種狀態：
- **滑過：** 邊框加深成 `heading`。
- **焦點：** 加 2px `focus` 外框。
- **錯誤：** 設 `aria-invalid="true"`，邊框改成 2px `danger`。下方 `.rr-error` 用文字說明要怎麼改，並用 `aria-describedby` 連到欄位。
- **停用：** 底色 `surface`，文字 `ink-muted`。

必填欄位標紅色星號，按鈕旁寫「* 為必填」。label 一律放在欄位上方，不要用 placeholder 取代 label；placeholder 只放範例。桌面版兩欄，720px 以下改單欄。送出後整張表單的結果，用「提示框」元件（Alert）顯示。
