資料表格。外框用 `border`，圓角 `radius-lg`，底色 `surface-raised`。表頭底色 `surface`、文字 `heading`，表頭下方用 `border`；列與列之間用 `line`。

每張表都要有 `caption` 說明內容，表頭用 `th scope="col"`。數字欄靠右，用等寬數字（`.rr-num`）；次要說明用 `.rr-muted`。

狀態用 `.rr-status`：圓點加文字，顏色取自狀態色，不能只用顏色表達。不用斑馬紋。

手機上外層可以橫向捲動。超過 5 欄時，改成卡片列表。課程日期、價格這類內容要以實際資料為準。
