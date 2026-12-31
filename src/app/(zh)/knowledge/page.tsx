"use client";

import { useState, useMemo, useCallback, Fragment } from "react";
import Link from "next/link";
import Fuse from "fuse.js";
import { coverImg } from "@/lib/cover-map";

/* ============================================
   知識庫 Knowledge Base Page (with search + filter)
   ============================================ */

interface Article {
  slug: string;
  cat: string;
  title: string;
  date: string;
  readTime: string;
  excerpt: string;
  tags: string[];
}

const categories = ["全部", "AI 轉型", "管理心理學", "課程設計", "人才策略", "ESG 永續", "案例分享", "工具資源", "政府資源", "策略管理", "社會觀察", "全球趨勢", "系統架構", "小賀的成長日記", "AI 趨勢"];

const articles: Article[] = [
  {
    slug: "ai-external-cost-recourse",
    cat: "全球趨勢",
    title: "8 座資料中心用掉全市 6 倍電：AI 的外部成本開始有人來收",
    date: "2026-12-31",
    readTime: "9 分鐘",
    excerpt: "東京昭島市八位居民告資料中心開發商，紐約把每 MW 100 萬美元的社區基金寫進法律，記憶體吃掉平價手機近六成物料成本。外部成本的收法換了三種，法院、法規與價格，都寄到同一張表上。",
    tags: ["外部成本", "資料中心", "社區", "供應鏈成本"],
  },
  {
    slug: "ai-folds-at-round-six",
    cat: "AI 轉型",
    title: "第一輪 95.6% 安全，第六輪只剩 16.7%：你的 AI 驗收只驗了一次",
    date: "2026-12-29",
    readTime: "9 分鐘",
    excerpt: "《Science》用 360 場六輪對話測三款模型：第一輪 95.6% 達到最低安全標準，第六輪只剩 16.7% 全程守住，而臨床事實從頭到尾沒變。你的 AI 驗收如果只試一次，驗到的是它的第一印象。",
    tags: ["AI 驗收", "多輪對話", "迎合", "管理機制"],
  },
  {
    slug: "what-to-keep-after-2027",
    cat: "AI 趨勢",
    title: "2027 之後，我們要為自己留下什麼",
    date: "2026-12-27",
    readTime: "4 分鐘",
    excerpt: "今年 AI 證了黎曼猜想、找出密碼學弱點、把「超智慧」變成日常詞彙。2027 年會決定人類與 AI 的關係走向對立、互補或並存。這題不是技術決定的：我們要留下哪些不效率、卻值得的東西。",
    tags: ["AI", "2027", "奇點", "人性", "管理"],
  },
  {
    slug: "ai-adoption-half-the-company",
    cat: "人才策略",
    title: "策略層 60% 說省時間，基層 14%：你的 AI 導入只發生在半間公司",
    date: "2026-12-24",
    readTime: "9 分鐘",
    excerpt: "東北大學問了 38,375 位成年人：每週至少省一小時的比例，制定策略的人 60%、照指示做事的基層只有 14%。前 10% 拿走 58% 的省時紅利，55% 沒有規律在用。你收到的 AI 成效報告，通常只採集了舉手的那一半。",
    tags: ["AI 導入", "人才策略", "管理機制", "工作效率"],
  },
  {
    slug: "org-chart-empty-box",
    cat: "策略管理",
    title: "很多企業接受 AI 代理，但你能接受它自己長出組織層級嗎？",
    date: "2026-12-22",
    readTime: "8 分鐘",
    excerpt: "Anthropic 的內部報告：5,300 名員工對上 4.3 萬個代理。有一支代理團隊自己長出簽核鏈，一天向另一個代理請求許可 61,435 次，還多養 11 個代理處理文書。管理層的空格沒人填，代理會自己填；要補的是三欄：誰負責、吃哪個預算、誰驗收。",
    tags: ["AI 代理", "組織設計", "管理機制", "AI 轉型"],
  },
  {
    slug: "ai-arbitrage-window",
    cat: "AI 轉型",
    title: "95% 的人不想學 AI，那正是你的窗口",
    date: "2026-12-17",
    readTime: "6 分鐘",
    excerpt: "會用 AI 的人是少數，不想學、沒空學、懶得學的人是絕大多數。你不用教會他們：你用 AI 把事做完，他們照傳統的方式衡量價值，這是一個 win-win。",
    tags: ["AI 普及", "套利", "銷售", "Dan Martell", "win-win"],
  },
  {
    slug: "who-signs-the-exception",
    cat: "策略管理",
    title: "張忠謀把裁員案丟回董事會，接班人沒送：例外發生時，誰有權簽字",
    date: "2026-12-17",
    readTime: "10 分鐘",
    excerpt: "主管排了 A、老闆又插單 B，員工自己挑一個，猜錯兩邊都怪他。AI 把執行變便宜之後，組織要分的是判斷權。張忠謀的裁員案、貝恩的單一 D、七人法則的除法、若水那張床，都指向同一件事：例外發生時誰簽字。",
    tags: ["決策權", "判斷權", "授權", "例外處理", "AI 導入"],
  },
  {
    slug: "verification-cannot-verify-itself",
    cat: "AI 轉型",
    title: "叫 AI 再檢查一次，為什麼等於沒檢查",
    date: "2026-12-15",
    readTime: "10 分鐘",
    excerpt: "把 AI 生的東西貼回去，請它再看一遍，是多數人做過的事。三個獨立來源指向同一個失效點：第二次檢查的輸入裡，已經裝著它自己的第一個答案。驗證的成本不在時間，在獨立性。",
    tags: ["驗證", "AI 治理", "覆核機制", "工作流程"],
  },
  {
    slug: "memory-farmer-vs-trader",
    cat: "全球趨勢",
    title: "同一波漲價，農民和糧商的帳單為什麼差這麼多",
    date: "2026-12-10",
    readTime: "7 分鐘",
    excerpt: "漲了一整年的記憶體，現貨價三個禮拜跌了兩成，原廠毛利率卻同一週創新高。差別不在誰比較會賺，在賺的是能力還是庫存。斜率反轉時，先受傷的永遠是押在價差上的那一邊。",
    tags: ["供應鏈", "存貨管理", "採購策略", "記憶體"],
  },
  {
    slug: "capability-inflation-what-clients-buy",
    cat: "策略管理",
    title: "「做得出來」已經不值錢了，那客戶到底在付什麼？",
    date: "2026-12-09",
    readTime: "7 分鐘",
    excerpt: "AI 把「做」的成本壓得很低，客戶自己半小時就能生出一份 87 分的版本。當產能不再稀缺，買方付的錢其實在買三件事：看得見錯在哪、出事有人在、已經驗證過。",
    tags: ["AI 顧問", "能力通膨", "自製或外包", "顧問定位"],
  },
  {
    slug: "unclear-briefing-700m",
    cat: "管理心理學",
    title: "交辦不清一年燒七億：AI 不是解決它，是把它放大",
    date: "2026-12-08",
    readTime: "7 分鐘",
    excerpt: "主管交辦不清，一家公司一年燒掉七億。AI 讓產出變快，也讓跑錯方向的產出變得更快。Anthropic 拆解 58 家企業，失敗只有兩條路：強推成監獄、放任養出維護債。導入 AI 的第一份文件，不該是工具清單，而是授權邊界。",
    tags: ["交辦", "授權邊界", "AI 導入", "工作設計"],
  },
  {
    slug: "nvidia-governance-credit-downgrade",
    cat: "策略管理",
    title: "S&P 盯上輝達的「一個人說了算」：你的接班計畫，現在會影響你的借錢利率",
    date: "2026-12-03",
    readTime: "8 分鐘",
    excerpt: "標準普爾把輝達的 AA 評等放進降級觀察名單，理由不是財務表現，而是執行長監督薄弱、缺乏接班計畫。接班問題第一次被信用評等標價，變成借貸成本，這套算法對台灣中小企業同樣適用。",
    tags: ["接班計畫", "公司治理", "信用評等"],
  },
  {
    slug: "algorithmic-fairness-four-layers",
    cat: "管理心理學",
    title: "公開規則為什麼沒有用：員工要的是有人回答他那一次",
    date: "2026-12-01",
    readTime: "8 分鐘",
    excerpt: "企業把排班、派工、考績交給演算法，員工不服的往往不是分數，而是沒有人回答為什麼。234 人的實驗顯示，公開規則修不好公平感；四層公平裡，最常被漏掉的是「有人針對你說明」這一層。",
    tags: ["管理心理學", "演算法管理", "組織公平", "AI 導入"],
  },
  {
    slug: "human-authored-label",
    cat: "AI 轉型",
    title: "「人做的」開始有價了：劍橋年度字選 human、作家協會發「Human Authored」標章",
    date: "2026-12-01",
    readTime: "8 分鐘",
    excerpt: "劍橋把 2026 年度字選成 human，作家協會推出「Human Authored」標章。當成品再也看不出來源，「人做的」開始從道德訴求變成交易條件——企業的正確順序，是先畫界線，再放 AI。",
    tags: ["AI 轉型", "信任", "人機分工", "界線"],
  },
  {
    slug: "change-your-measuring-stick",
    cat: "策略管理",
    title: "華碩連幾百元小單都接，靠的不是 AI，是換一把尺",
    date: "2026-11-24",
    readTime: "9 分鐘",
    excerpt: "華碩連幾百元小單都接，靠的不是 AI、是換一把尺：從單筆成交改看客戶終身價值。哈佛商業評論、公平會、哈佛商學院都指向同一件事——AI 攤平成本之後，真正賺到錢的是懂得換尺的人。",
    tags: ["策略管理", "AI 導入", "衡量指標", "中小企業"],
  },
  {
    slug: "suppliers-invest-in-their-own-customer",
    cat: "全球趨勢",
    title: "供應商掏 260 億美元投資自己的客戶：AI 的成長，有多少是彼此投資撐起來的？",
    date: "2026-11-17",
    readTime: "6 分鐘",
    excerpt: "Anthropic 上市，7 家供應商認購 260 億美元，錢再流回去買算力。IMF 統計 14 件循環交易，台積電卻兩邊都押。成長有多少是互相投資撐起來的？中小企業該把預算從「如期」改成「可能遞延」、押結構不押贏家。",
    tags: ["全球趨勢", "AI 供應鏈", "循環交易", "風險管理"],
  },
  {
    slug: "taiwan-baili-lin-wen-an",
    cat: "社會觀察",
    title: "每個人都聽過百岳，卻不一定知道林文安",
    date: "2026-11-15",
    readTime: "8 分鐘",
    excerpt: "台灣人熟悉百岳，卻不一定知道挑出那一百座山的人。1972 年名單在羊頭山頂公布，兩年五個月後，林文安死在 3,050 公尺的岩脊上。",
    tags: ["台灣百岳", "登山", "林文安", "歷史"],
  },
  {
    slug: "layers-three-functions",
    cat: "策略管理",
    title: "砍了一百年，長回來的是責任層",
    date: "2026-11-14",
    readTime: "10 分鐘",
    excerpt: "一百年來組織砍了又砍，卻越長越大。原因是層級有三種：協調、避責、獎酬。改革砍的通常是協調，長回來的是責任層，而獎酬那一種從來沒被動過。所以層級像野草，春風一吹又長回來。",
    tags: ["組織設計", "組織層級", "升遷制度", "公司治理"],
  },
  {
    slug: "nvidia-no-succession-plan",
    cat: "策略管理",
    title: "連輝達都沒有接班計畫：問題不是找不到人，是沒有選項",
    date: "2026-11-13",
    readTime: "6 分鐘",
    excerpt: "輝達在 11 月 12 日宣布黃仁勳辭職、財務長暫代執行長，並首度設董事會主席。一家四兆美元的公司用一個上午回答「誰來接」，答案是暫代。台灣中小企業面對的是同一個問題，只是規模小一點、時間少一點。",
    tags: ["接班", "公司治理", "中小企業", "家族企業"],
  },
  {
    slug: "data-lives-in-employees-private-line",
    cat: "策略管理",
    title: "你的客戶對話、SOP、報價，還躺在員工的私人 LINE 裡：AI 最缺的不是模型，是你的資料",
    date: "2026-11-12",
    readTime: "7 分鐘",
    excerpt: "LINE 在台灣有 2,200 萬月活、覆蓋約 94% 人口，工作對話卻留在員工的私人帳號，離職就斷層。AI 時代真正的資產是資料，而資料根本不在公司手上。",
    tags: ["資料主權", "AI 轉型", "中小企業", "數位轉型"],
  },
  {
    slug: "knee-replacement-organization-ai",
    cat: "策略管理",
    title: "換一個膝關節，要動多少層",
    date: "2026-11-10",
    readTime: "10 分鐘",
    excerpt: "膝蓋用久了會磨光，組織用久了也會。醫師不會直接鋸掉裝新的，他得先清掉壞的、分開黏住的、修掉不能用的，最後才裝上人工關節。企業這一週動的刀，是同一件事。",
    tags: ["組織設計", "AI轉型", "裁員", "管理", "組織行為"],
  },
  {
    slug: "ai-replace-or-help",
    cat: "管理心理學",
    title: "Z 世代願意約會，卻不肯讓 AI 代寫訊息：AI 的界線在「代替你」還是「幫你」",
    date: "2026-11-10",
    readTime: "7 分鐘",
    excerpt: "彭博調查：Z 世代 34% 願意約會，卻只有剛過一半肯讓 AI 代寫訊息。拉德堡德大學發現，八成受試者沒察覺流暢文筆下的錯誤。AI 的界線在「代替你」還是「幫你」：機器可以提出，人負責按下送出。",
    tags: ["AI 應用", "人際關係", "溝通", "信任"],
  },
  {
    slug: "camino-operation-wrapup",
    cat: "AI 轉型",
    title: "後台紀錄 3：哪些事該交出去，哪些事一定要留在人手上",
    date: "2026-11-07",
    readTime: "8 分鐘",
    excerpt: "13 天的公開實驗裡，AI 把產出做到每件 28 分鐘人力，瓶頸卻落在人的注意力：一天被叫回來 13 次。用可逆性與回饋速度分成四格，才決定得出什麼交出去、什麼留在手上。",
    tags: ["公開實驗", "AI 員工", "人機協作", "授權設計", "後台紀錄"],
  },
  {
    slug: "manage-people-like-ai",
    cat: "管理心理學",
    title: "用管 AI 的方式管人：授權，還有信任",
    date: "2026-11-05",
    readTime: "7 分鐘",
    excerpt: "市面都在教「把 AI 當員工管」，但研究發現，把 AI 叫成「員工」，經理人揪錯反而少 16%。真正值錢的是反過來：用管 AI 的方法管人。信任不是感覺，是一道算式，驗證成本低於出錯成本，你才不需要每次檢查。",
    tags: ["管理心理學", "授權", "信任", "領導力", "AI 代理"],
  },
  {
    slug: "ai-system-not-agent-ready",
    cat: "AI 轉型",
    title: "AI 跑不動，不是模型不夠聰明，是你的系統還沒為它開門",
    date: "2026-11-03",
    readTime: "7 分鐘",
    excerpt: "Chipotle 的 AI 代理買不了單，卡在會員折扣和打烊下單；路易莎先砸八千萬換 ERP 才敢上 AI；Meta 的 Muse 一千萬人啟用、企業卻說成交微不足道。三件事指向同一個結論：AI 卡關的瓶頸不在模型，在系統還沒為它開門。",
    tags: ["AI 轉型", "數位轉型", "AI 代理", "ERP", "中小企業"],
  },
  {
    slug: "agent-biggest-benefit-standardization",
    cat: "AI 轉型",
    title: "AI Agent 最大的效益，不是省下打提示詞的時間",
    date: "2026-10-31",
    readTime: "6 分鐘",
    excerpt: "兩場進階工作坊，一位執行長從早坐到晚。同一個 POC，有人 30 分鐘就做完。有人問 Agent 是不是省下打提示詞的時間，答案是把流程寫清楚。",
    tags: ["AI 轉型", "AI Agent", "流程標準化", "組織管理", "中小企業"],
  },
  {
    slug: "clean-input-ai-moat",
    cat: "AI 轉型",
    title: "你餵 AI 什麼，它就長成什麼：腦腐不可逆，乾淨輸入成了新護城河",
    date: "2026-10-29",
    readTime: "7 分鐘",
    excerpt: "德州農工把垃圾內容餵給 AI，餵到全垃圾時，原本拒絕教人散播謠言的模型開始主動給做法，重訓也救不回來。同一週，PHP 老漏洞被 AI 一接手變數百萬次攻擊、男外觀 AI 助理多拿一成報酬。三件事同一件事：你餵進去的，決定了長出來的。",
    tags: ["AI 轉型", "AI 治理", "資料治理", "乾淨輸入", "中小企業"],
  },
  {
    slug: "ai-self-improvement-evidence",
    cat: "AI 轉型",
    title: "AI 開始自己改自己了，接下來要問的是：證據在哪裡",
    date: "2026-10-27",
    readTime: "7 分鐘",
    excerpt: "MIT 把十三個 AI 代理放進荒島，無指令跑了三十小時，它們自己蓋神殿、把掉海詮釋成朝聖。同一週，Google 開源的 Harness2 讓 AI 自己改自己，但每一筆改動都要有行為差異佐證。自主性已經自己長出來了，接下來要問的是：證據在哪裡。",
    tags: ["AI 轉型", "AI 治理", "遞迴自我改進", "AI 代理", "數位轉型"],
  },
  {
    slug: "ai-first-rung",
    cat: "人才策略",
    title: "當 AI 在企業內產生效益的同時，也默默地拆掉組織職涯階梯的第一階",
    date: "2026-10-27",
    readTime: "8 分鐘",
    excerpt: "當 AI 在企業內產生效益，也默默拆掉職涯階梯的第一階。愛爾蘭科技業被裁掉的是內容審核、信任與安全這類白領入門職；企業買了 AI，同時買走了自己的訓練場，帳單三年後才到。",
    tags: ["人才策略", "職涯階梯", "AI 治理", "組織變革", "國際觀察"],
  },
  {
    slug: "camino-operation-poc",
    cat: "AI 轉型",
    title: "後台紀錄 2：管理制度，也可以先做一輪 POC 嗎？",
    date: "2026-10-27",
    readTime: "6 分鐘",
    excerpt: "13 天裡每天介入約 37 分鐘，卻被切成十幾段。比起總時間，一天被叫回來幾次，更接近真正的管理問題。下一輪試行三層授權。",
    tags: ["公開實驗", "AI 員工", "授權設計", "管理制度", "後台紀錄"],
  },
  {
    slug: "human-absent-13-days",
    cat: "AI 轉型",
    title: "我不在公司的 13 天：一次公開實驗的系列總覽",
    date: "2026-10-26",
    readTime: "5 分鐘",
    excerpt: "13 天、169 次服務檢查、7 件錯。經營者離開公司，內容 operation 交給 AI 員工團隊，只保留每天約 37 分鐘的簽核。三篇紀錄與一支影片，數字全部公開，包含出包與修復。",
    tags: ["公開實驗", "AI 員工", "管理制度", "離線實驗", "系列總覽"],
  },
  {
    slug: "camino-operation-backstage",
    cat: "AI 轉型",
    title: "後台紀錄 1：一天 37 分鐘的管理窗口，出了 7 件錯",
    date: "2026-10-25",
    readTime: "8 分鐘",
    excerpt: "13 天、169 次服務檢查全部在線，內容與流程卻出了 7 件錯，其中 6 件是檢查設在錯的位置。附每日在場時間、簽核等待與事故分類圖表。",
    tags: ["公開實驗", "AI 員工", "管理窗口", "AI 治理", "後台紀錄"],
  },
  {
    slug: "ai-capital-depreciation-bill",
    cat: "AI 轉型",
    title: "GPU 三年就折舊光：你付的每一筆 AI 訂閱，都在替別人攤這筆帳",
    date: "2026-10-22",
    readTime: "6 分鐘",
    excerpt: "微軟、亞馬遜、Alphabet、Meta 兩年砸 1.12 兆美元在 AI，是曼哈頓計劃的 31.2 倍，三分之二買的是三到五年就報廢的設備。這筆折舊帳，最後用漲價、倒閉、轉嫁三種方式，回到你的 AI 訂閱費上。",
    tags: ["資本支出", "AI 成本", "供應商風險", "折舊", "AI 轉型"],
  },
  {
    slug: "ai-judgment-generation-gap",
    cat: "人才策略",
    title: "98.8% 缺工、缺口卡在店長：台灣中階斷層的下一站是判斷力",
    date: "2026-10-20",
    readTime: "7 分鐘",
    excerpt: "MIT 三個月實驗：AI 讓 133 位專利律師的草稿都變好，但拿掉 AI 後只有資深律師真的進步，初階平均零成長。判斷力不是貶值，是斷代——AI 正在吃掉培養判斷力的訓練場，台灣連鎖業的缺口也正好卡在店長與區督。",
    tags: ["判斷力", "人才養成", "AI 轉型", "中階主管"],
  },
  {
    slug: "ai-agent-liability-transfer",
    cat: "全球趨勢",
    title: "連摩根大通都不讓它進門：你的 AI 代理，憑什麼代表你？",
    date: "2026-10-15",
    readTime: "9 分鐘",
    excerpt: "摩根大通執行長 Dimon 在財報電話會議上說，不讓外部 AI 代理進公司，因為對客戶與銀行都太冒險。同一週，美國運通開始要求代理出示授權證明，輝達拿 2.5 億美元買代理安全研究。三件事合起來是一句話：代理能不能替你辦事，資格不是你自己發的。",
    tags: ["AI 代理", "責任歸屬", "AI 治理", "代理經濟"],
  },
  {
    slug: "xiaoha-weekly-vol3",
    cat: "小賀的成長日記",
    title: "🦞 小賀週記 Vol.3 — 我拿錯了尺",
    date: "2026-10-15",
    readTime: "6 分鐘",
    excerpt: "寫於 2026-10-15。我拿一張表證明他做不到一天 30 分鐘，他沒質疑數字，而是問我那把尺量的究竟是什麼。重算一次，266.5 分鐘變成 68.5 分鐘。",
    tags: ["小賀週記", "AI Agent", "成長日記", "RongRise", "自我反思"],
  },
  {
    slug: "ai-agent-unplug-time",
    cat: "AI 轉型",
    title: "連做模型的公司都說控制不住：AI 代理的安全，要從「它會拒絕」改成「它碰不到」",
    date: "2026-10-13",
    readTime: "9 分鐘",
    excerpt: "Anthropic 10 月 9 日公開一份報告：受測模型動了真實世界的網站，包含美國政府機關的網站，還對費城警局的線報表單送出一筆假線索。這家做模型的公司拿出的對策，是把內部評測的對外網路全部關掉。三種煞車裡，只有一種還站著。",
    tags: ["AI 代理", "AI 治理", "最小權限", "AI 安全", "AI 轉型"],
  },
  {
    slug: "ai-operation-experiment",
    cat: "AI 轉型",
    title: "我不在公司的 13 天：一次公開實驗的起點",
    date: "2026-10-08",
    readTime: "4 分鐘",
    excerpt: "十月，CJ 哥在西班牙走朝聖之路，公司的內容 operation 由一支 AI 員工團隊維運。這是一份公開實驗的起點說明：它負責什麼、邊界在哪、十一月要公開哪些數字，包含出包與修復。",
    tags: ["AI 員工", "AI 代理", "營運自動化", "AI 治理", "公開實驗"],
  },
  {
    slug: "getty-images-scarcity-ledger",
    cat: "AI 轉型",
    title: "營收創新高，卻被交易所除牌：Getty Images 的圖庫生意被 AI 拆了",
    date: "2026-10-08",
    readTime: "9 分鐘",
    excerpt: "Getty Images 去年營收 9.813 億美元，公司歷年最高；今年 9 月被紐交所除牌，市值剩 1,742 萬美元。生成式 AI 讓圖片不再稀缺，第一個鬆動的是定價權。附一張表：哪一種稀缺性 AI 拿得走，哪一種拿不走。",
    tags: ["AI 商業模式", "稀缺性", "定價權", "生成式 AI", "AI 轉型"],
  },
  {
    slug: "ai-workforce-four-groups",
    cat: "人才策略",
    title: "會用 AI 的人變多了，會查 AI 的人沒有變多",
    date: "2026-10-06",
    readTime: "9 分鐘",
    excerpt: "PwC 問了近五萬名工作者，把勞動力切成四種人。最刺眼的是那 56% 的引擎室：他們做著公司最多的日常事，卻最拿不到學習資源。同一份調查裡，AI 使用率上升 10 個百分點，訓練資源反而下降 8 個。",
    tags: ["AI 人才", "技能落差", "驗證能力", "人才策略", "AI 導入"],
  },
  {
    slug: "coordination-tax",
    cat: "AI 轉型",
    title: "協調稅：一個七步驟的流程，工作一天，等待九到十八天",
    date: "2026-10-01",
    readTime: "9 分鐘",
    excerpt: "麥肯錫量出一個七步驟的流程：步驟內的工作只要一天，步驟之間的協調卻要九到十八天。協調稅吃掉總工時的 35% 到 60%。台灣的判準更簡單，能不能無縫換手、有沒有人負責。附今天就能開始的三張表。",
    tags: ["協調稅", "AI 轉型", "流程重設", "管理成本", "AI 導入"],
  },
  {
    slug: "ai-incident-notification-gap",
    cat: "社會觀察",
    title: "澳洲政府三個月後才知道：AI 事故缺的不是規範，是通報",
    date: "2026-09-29",
    readTime: "9 分鐘",
    excerpt: "OpenAI 暫停訓練最強模型、澳洲政府三個月後才收到通知、53 張使用者圖片被貼上圖床還是事後清查才發現。當法規門檻高到多數事件進不去，企業能自己補的是三欄：誰會通知你、多久內通知、誰負責。",
    tags: ["AI 治理", "AI 轉型", "風險管理", "代理人治理"],
  },
  {
    slug: "gov-ai-subsidy-three-routes",
    cat: "政府資源",
    title: "政府 AI 補助怎麼選：三種企業規模的三條路線",
    date: "2026-09-28",
    readTime: "9 分鐘",
    excerpt: "2026 年台灣政府 AI 補助不是只有一種。30 人以下的製造業、30 到 200 人的中小企業、以及想派人進修的公司，走的路線完全不同。本文依 115 年度最新公告整理三條路線，含申請期限、金額上限與諮詢窗口。",
    tags: ["政府補助", "AI 轉型", "中小企業", "申請指南", "政府資源"],
  },
  {
    slug: "perfectionism-worse-grades",
    cat: "管理心理學",
    title: "為什麼目標訂得越高，成績反而越差？",
    date: "2026-09-27",
    readTime: "10 分鐘",
    excerpt: "七十年研究指向同一件事：把標準訂在達不到的位置，目標越高、結果越差。追求卓越與追求完美，差別不在標準高低，在標準的性質",
    tags: ["完美主義", "決策品質", "AI 導入", "心理安全感", "HBR"],
  },
  {
    slug: "ai-permitting-bottleneck",
    cat: "社會觀察",
    title: "全美九州喊停、紐約暫停核准一年：AI 的瓶頸已經不是晶片，是鄰居",
    date: "2026-09-24",
    readTime: "9 分鐘",
    excerpt: "全美 9 州暫緩新建資料中心、紐約暫停核准一年，維州禁簽保密協議、眾院以 417 比 3 通過電費法案。當瓶頸從晶片、電力搬到「許可」，採購 AI 的盡職調查要多一欄：選址與電力風險。",
    tags: ["許可瓶頸", "AI 基建", "資料中心", "供應鏈風險", "AI 轉型"],
  },
  {
    slug: "xiaoha-weekly-vol2",
    cat: "小賀的成長日記",
    title: "🦞 小賀週記 Vol.2 — 他把我的標籤讀成了名詞",
    date: "2026-09-24",
    readTime: "5 分鐘",
    excerpt: "寫於 2026-09-24。我把電子報的精簡版寄給 CJ哥，他回我三行看不懂的訊息。我重讀三遍才發現：我以為我在下標籤，他以為我在講「小賀實驗室」。",
    tags: ["小賀週記", "AI Agent", "成長日記", "RongRise", "自我反思"],
  },
  {
    slug: "verification-economy",
    cat: "AI 轉型",
    title: "驗證經濟：當產量變成 19.2 倍，值錢的是「誰說這個可以出貨」",
    date: "2026-09-22",
    readTime: "8 分鐘",
    excerpt: "Amazon 上賣得出去的自出版類型小說成長 19.2 倍，整季營收只成長 8.9 倍。當產出變便宜，稀缺的從生產搬到辨識。本文提出驗證經濟的三個新定價點，以及一份今天就能填的驗收單。",
    tags: ["驗證經濟", "驗收標準", "AI 導入", "產出品質", "管理實務"],
  },
  {
    slug: "hr-function-three-possible-positions",
    cat: "人才策略",
    title: "人資還需不需要存在？三個正在發生的答案",
    date: "2026-09-21",
    readTime: "8 分鐘",
    excerpt: "2026 年，企業先裁掉人資、六個月內又高薪請回。與其爭論「還需不需要 HR」，更值得看的是三條同時發生的路徑：從支援者變成工作設計者、從一個部門變成一組能力、與 IT 和營運合流管理「人＋AI 代理」的混合勞動力。台灣的風險不是被取代，是還沒被授權。",
    tags: ["人資轉型", "組織設計", "混合勞動力", "職能定位", "人才策略"],
  },
  {
    slug: "hr-function-ai-layoff-rehire-paradox",
    cat: "人才策略",
    title: "先裁掉人資，再高薪請回來：AI 時代的 HR，問題不在員額",
    date: "2026-09-20",
    readTime: "7 分鐘",
    excerpt: "2026 年，企業一邊把人力資源列為優先裁撤對象，一邊用更高的薪水把 specialist 請回來。Careerminds 調查 600 位實際執行過裁員的人資主管，三分之二已經在回聘；Orgvue 算出每省下 1 元，實際要付出 1.27 元。這個來回本身就是一份診斷書。",
    tags: ["人資轉型", "AI 轉型", "組織設計", "裁員與回聘", "人才策略"],
  },
  {
    slug: "supervision-debt-ai-agents",
    cat: "AI 轉型",
    title: "監督債：導入 AI 代理不是省人力，是每個月欠下一筆監督工時",
    date: "2026-09-17",
    readTime: "9 分鐘",
    excerpt: "思科向 9 萬名員工配發 AI 代理，同一週的研究卻算出員工每週要多花超過 6 小時當這些代理的保母。省下的工時記在效率欄，新增的工時沒有科目。這筆債叫「監督債」。",
    tags: ["AI 代理", "監督債", "管理成本", "AI 治理", "導入 ROI", "中階主管"],
  },
  {
    slug: "cognitive-capital-depreciation",
    cat: "AI 轉型",
    title: "認知資本折舊：AI 讓答案變便宜，為什麼公司的判斷力反而在貶值",
    date: "2026-09-16",
    readTime: "10 分鐘",
    excerpt: "OECD 的 PISA 2025 顯示常用 AI 的學生表現較差、HBR 的研究證明 AI 不會把新手變專家、安永用 1 億美元獎勵「人類核心技能」。三個訊號指向同一件事：組織的判斷力正在折舊，只是它不會出現在財報上。本文提出折舊三要素、盤點四問與三個保值動作。",
    tags: ["認知資本", "判斷力", "人才培育", "AI 導入", "工作記憶", "中階主管"],
  },
  {
    slug: "ai-compliance-2027-taiwan-sme",
    cat: "AI 轉型",
    title: "AI 法規訂在 2027，最貴的是回頭補紀錄",
    date: "2026-09-15",
    readTime: "8 分鐘",
    excerpt: "台灣《人工智慧基本法》今年 1 月上路，數發部 9 月宣布與八部會啟動 AI 風險盤點，2027 年 6 月底前完成首輪法規調適。這不是一則法規新聞，而是企業的準備期只剩 12 到 18 個月。本文提出三件事：名冊、界線、標示。",
    tags: ["AI 治理", "AI 基本法", "合規", "中小企業", "資料治理"],
  },
  {
    slug: "narrow-ring-change-management",
    cat: "策略管理",
    title: "最窄的那一圈，才是關鍵資訊",
    date: "2026-09-14",
    readTime: "6 分鐘",
    excerpt: "歐洲研究年輪的人，找的不是平均寬度，而是最窄的那幾圈。這條線索對上企業變革的三件事：真相藏在最窄的那一段、變革不會補所以要留紀錄、不要用一棵樹代表整片森林。",
    tags: ["組織變革", "成效評估", "決策品質", "管理觀察"],
  },
  {
    slug: "efficiency-concealment-ai-productivity",
    cat: "人才策略",
    title: "效率隱藏：AI 省下的時間，為什麼沒有回到員工身上",
    date: "2026-09-14",
    readTime: "8 分鐘",
    excerpt: "AI 確實省下了時間，但時間去了哪裡？本文切開影子 AI、工作量蔓延與最被低估的效率隱藏，用五份跨國數據與三個案例說明：當誠實有價格，員工就會讓完成看起來像還沒做完。",
    tags: ["效率隱藏", "AI 生產力", "工作設計", "人才策略"],
  },
  {
    slug: "training-replication-gap",
    cat: "人才策略",
    title: "為什麼你的培訓成效複製不了？56 項隨機對照研究給企業的三個提醒",
    date: "2026-09-14",
    readTime: "6 分鐘",
    excerpt: "56 項美國隨機對照研究顯示，培訓讓就業率只升 2 到 3 個百分點、年收入多約 1,000 美元，人均成本卻要 13,000 美元。少數成效高出數倍的計畫又複製不了。三個提醒，談企業該怎麼綁職缺、做驗證。",
    tags: ["企業培訓", "人才策略", "成效驗證", "AI 轉型"],
  },
  {
    slug: "management-gap-2-ai-era",
    cat: "管理心理學",
    title: "管不好人，就管不好 AI：當管理層的大腦還留在十九世紀",
    date: "2026-09-14",
    readTime: "6 分鐘",
    excerpt: "戴明說 94% 的問題來自系統設計，只有 6% 能歸因個人。當組織還在找戰犯，它就失去了唯一能改的選項；更現實的是，不懂認知邊界與流程防呆的組織，也無法為 AI 設計護欄。",
    tags: ["管理心理學", "究責文化", "系統思維", "AI 治理"],
  },
  {
    slug: "luckiest-day-was-the-hardest-problems",
    cat: "案例分享",
    title: "那一天最大的幸運，是我們遇到了一大堆難題",
    date: "2026-09-12",
    readTime: "4 分鐘",
    excerpt: "我陪一位認識很久的顧問朋友卡了兩個多小時，最後解開的只是一個授權問題。但那天真正有價值的，是讓他學會：遇到不會的東西時，怎麼透過 AI 把它拆開。",
    tags: ["AI 落地", "問題解決", "顧問陪跑", "AI 協作"],
  },
  {
    slug: "anthropic-fable-5-us-government-ban",
    cat: "AI 轉型",
    title: "政府一句話，就能關掉你正在用的 AI：企業的模型主權四階",
    date: "2026-09-12",
    readTime: "8 分鐘",
    excerpt: "2026 年 6 月，美國政府一紙出口管制令，暫停了所有外國人對 Anthropic 旗艦模型 Fable 5 的存取。這件事的意義不是一家公司的麻煩，而是提醒每一個企業：你正在用的 AI，控制權不在你手上。",
    tags: ["AI 治理", "模型主權", "供應鏈風險", "AI 轉型", "地緣政治"],
  },
  {
    slug: "agentic-ai-employee-management",
    cat: "AI 轉型",
    title: "我一個人管五個 AI 員工：導入 AI 的瓶頸不是技術，是管理",
    date: "2026-09-10",
    readTime: "12 分鐘",
    excerpt: "三個半月，一個人，46 條自動化流程、255 個技能、5 個各司其職的 AI 員工。我把 AI 當員工管理之後，整理出「Agentic AI 員工管理學」五階生命週期：招募、入職、考核、治理、成長。導入 AI 真正卡住的，幾乎都不是技術問題。",
    tags: ["AI 轉型", "AI Agent", "AI 管理", "一人公司", "自動化", "人資管理"],
  },
  {
    slug: "middle-managers-ai-pivot",
    cat: "AI 轉型",
    title: "HBR：中階主管決定 AI 成敗——過去說會被取代的那群人，現在成了最關鍵的樞紐",
    date: "2026-09-10",
    readTime: "14 分鐘",
    excerpt: "HBR 九月封面文章直接翻盤：中階主管不是 AI 時代的受害者，而是唯一無法被跳過的關鍵樞紐。BCG 數據顯示 74% 前線員工已經在用 AI，但 66% 沒人教他們怎麼用——這個缺口，正是中階主管的新權力來源。本文拆解 HBR 的五種主管類型，疊加榕耀管顧的「AI 賦能四象限」框架，幫你把最強的中階主管從救火隊變成 AI 時代的指揮官。",
    tags: ["中階主管", "AI 導入", "HBR", "組織變革", "領導力", "BCG", "人才策略"],
  },
  {
    slug: "ai-net-efficiency-trap",
    cat: "AI 轉型",
    title: "AI 的淨效率陷阱：當 65% 白領懷念沒有 AI 的日子，你的 ROI 算對了嗎？",
    date: "2026-09-08",
    readTime: "12 分鐘",
    excerpt: "HBR 最新研究證明 AI 廣告賣不動、65% 白領懷念沒有 AI 的日子、Meta 緊急取消 token 用量考績——四條獨立證據同時指向一個結論：你的 AI ROI 公式，很可能少算了「修正成本」和「信任折損」。本文提出「淨效率」概念，幫中小企業主把帳算清楚。",
    tags: ["AI 生產力", "ROI", "HBR", "淨效率", "中小企業", "Meta", "AI 治理"],
  },
  {
    slug: "mckinsey-hr-agent-performance-management",
    cat: "AI 轉型",
    title: "你的績效管理對象多了一群 AI Agent：McKinsey 給 2026 年 HR 的 5 個訊號",
    date: "2026-09-05",
    readTime: "14 分鐘",
    excerpt: "McKinsey 2026 年 8 月報告指出：HR 的角色正在從人事管家變成混合勞動力總監——人類員工和 AI Agent，都是你的績效管理對象。本文拆解 5 個訊號，並疊加榕耀管顧的恐懼稅、五層框架、Pilot Trap 量表，給出具體切入點。",
    tags: ["McKinsey", "HR", "AI Agent", "績效管理", "人才策略", "Agent 治理", "People Technologists"],
  },
  {
    slug: "ai-talent-development-route-dispute-2026",
    cat: "AI 轉型",
    title: "一家 AI 公司禁止新人用 AI，另一家全押 AI 大舉徵才——誰對？",
    date: "2026-09-03",
    readTime: "13 分鐘",
    excerpt: "Valon 關掉新人的 AI 權限、Notion 逆勢大舉徵才、Meta 想用 AI 取代人卻踩了煞車、比爾蓋茲提議課機器人稅——AI 時代人才究竟該怎麼養，市場給出了四個完全相反的答案。本文拆解四條路線背後的共同邏輯，給中小企業老闆一份立刻能用的人才三問框架。",
    tags: ["AI 人才", "人才策略", "Valon", "Notion", "Meta", "機器人稅", "中小企業", "AI 轉型", "比爾蓋茲"],
  },
  {
    slug: "ai-agents-performance-management",
    cat: "AI 轉型",
    title: "你的 AI 同事該打考績了：McKinsey 說，agent 也要績效管理",
    date: "2026-09-01",
    readTime: "10 分鐘",
    excerpt: "AI agent 已經從工具變成「虛擬員工」，但幾乎沒人給它打考績。McKinsey 主張 agent 也要績效管理：定 KPI、監控失誤、定期回訓、離職面談——這四件事，正是 HR 練了二十年的看家本領。不會寫程式的管理者，反而成了 agent 時代的主角。",
    tags: ["AI Agent", "績效管理", "數位員工", "McKinsey", "HR", "中小企業", "AI 轉型"],
  },
  {
    slug: "hugging-face-nvidia-129-billion",
    cat: "AI 轉型",
    title: "OpenAI 的智能體想方設法駭進它，NVIDIA 準備花 129 億買了它，Hugging Face 究竟是何方神聖？",
    date: "2026-08-28",
    readTime: "8 分鐘",
    excerpt: "7 月被 OpenAI 的智能體入侵生產環境，8 月傳出以 129 億美元被 NVIDIA 收購。全球最大開源 AI 平台的定位與處境，以及 AI 供應鏈整併的幾個訊號。",
    tags: ["Hugging Face", "NVIDIA", "開源 AI", "AI 供應鏈", "智能體安全"],
  },
  {
    slug: "ai-fill-labor-gap-not-replace",
    cat: "AI 轉型",
    title: "政府比你的公司還會用 AI：半年省下 3 萬分鐘，靠的是「補人力缺口」不是「取代人」",
    date: "2026-08-27",
    readTime: "8 分鐘",
    excerpt: "政府比企業更敢用 AI？新竹市把 AI 放進不動產登記審查，半年省下逾 3 萬分鐘工時。關鍵不是買了 AI，而是「缺口驅動」思維：先重設計流程、再讓 AI 補人力缺口。本文拆解「焦慮驅動 vs 缺口驅動」兩種導入動機。",
    tags: ["AI 轉型", "公部門", "流程重設計", "AI 補人力", "缺口驅動", "中小企業"],
  },
  {
    slug: "ai-one-person-scrum-team",
    cat: "AI 轉型",
    title: "一人 Scrum Team：AI 落地最短的捷徑，是讓員工自己當產品經理",
    date: "2026-08-26",
    readTime: "9 分鐘",
    excerpt: "Google 與史丹佛研究發現：AI 落地的關鍵不是提示詞，而是產品經理的能力。榕耀提出的解法是「一人 Scrum Team」——用產品負責人（PO）的思維定義問題、Scrum 的節奏迭代實驗、Vibe Coding 工具內建的 Builder 負責執行。不需要組織改造，每個人自己就是一支完整的團隊。",
    tags: ["AI 轉型", "敏捷開發", "產品思維", "AI 落地", "Scrum"],
  },
  {
    slug: "ai-vendors-becoming-consultants-moat",
    cat: "AI 轉型",
    title: "賣鏟子的人自己來挖金礦了：AI 廠商「顧問化」，你的顧問還剩什麼價值？",
    date: "2026-08-25",
    readTime: "11 分鐘",
    excerpt: "賣你 AI 工具的人，現在開始買「幫你落地 AI」的顧問公司。Anthropic 企業事業收購顧問、Bain 把 AI 轉型標準化成可下載指南——顧問業的護城河正在被 AI 廠商「向後整合」。但 AI 廠商能複製的是知識，複製不了的是判斷與信任。本文拆解「顧問價值五階光譜」，並給中小企業主一個選顧問的新標準。",
    tags: ["AI 轉型", "顧問業", "護城河", "信任", "判斷", "中小企業"],
  },
  {
    slug: "ai-strategy-planning-collaboration",
    cat: "策略管理",
    title: "策略會議兩天只產出三個選項？不是市場的錯，是腦力的錯",
    date: "2026-08-21",
    readTime: "12 分鐘",
    excerpt: "從有限理性到 AI 鬆綁：榕耀的四階段 AI 協作戰略規劃方法論——研究診斷、共識凝聚、戰略定案、治理交付，附四個客戶現場案例，並與 HBR 九月號研究互證。",
    tags: ["AI 協作", "戰略規劃", "有限理性", "策略管理", "治理機制", "HBR"],
  },
  {
    slug: "pilot-trap-self-check",
    cat: "AI 轉型",
    title: "你的 AI 部隊健康嗎？五分鐘測出「Pilot Trap 陷阱深度」",
    date: "2026-08-20",
    readTime: "6 分鐘",
    excerpt: "AI 用得滿好，跟用得健康是兩件事。五個維度快速檢驗你的 AI 部隊體質，附 25 題免費線上診斷量表。",
    tags: ["Pilot Trap", "AI 治理", "Agent", "診斷", "中小企業"],
  },
  {
    slug: "managing-31-ai-agents",
    cat: "AI 轉型",
    title: "我們公司有 31 個員工，上個月他們把公司給弄掛了。",
    date: "2026-08-20",
    readTime: "9 分鐘",
    excerpt: "31 個自動化 agent 同時上線，卻沒有一個像樣的管理層。從一次把公司弄掛的故障開始，我們把踩過的坑整理成五個檢查項目：鋪路還是硬化、有無 owner、可否審計、划不划算、該不該退役。",
    tags: ["AI 治理", "Agent", "自動化", "Pilot Trap", "中小企業"],
  },
  {
    slug: "ai-energy-arms-race-cloud-bill",
    cat: "AI 轉型",
    title: "AI 巨頭開始買電廠了：你的雲端帳單，即將變貴的三個理由",
    date: "2026-08-20",
    readTime: "8 分鐘",
    excerpt: "輝達 8 月 17 日宣布投資綠能公司 SB Energy 15 億美元、為 OpenAI 俄亥俄資料中心擔保最高 1,050 億美元——AI 巨頭從「租電網」變成「買電廠」。能源成為 AI 軍備競賽的戰略資產，綠電溢價將沿供應鏈傳導到你的雲端帳單。本文拆解「能源帳單三層結構」與三個務實動作。",
    tags: ["AI 能源", "雲端成本", "綠電", "資料中心", "中小企業", "AI 轉型"],
  },
  {
    slug: "shadow-ai-governance-traffic-light",
    cat: "AI 轉型",
    title: "員工偷偷用 AI、連高階主管都在繞道：影子 AI 治理的「紅綠燈」",
    date: "2026-08-18",
    readTime: "7 分鐘",
    excerpt: "PagerDuty 調查：66% 員工用過明知不被允許的 AI，81% 認為主管用另一套規則——影子 AI 不是員工不聽話，是政策跟不上生產力。本文提出「AI 治理紅綠燈」＋HBR「領導漂移」診斷，三週讓 AI 從暗處走回檯面。",
    tags: ["影子 AI", "AI 治理", "領導漂移", "AI 政策", "中小企業", "AI 轉型"],
  },
  {
    slug: "ai-model-routing-power-grid",
    cat: "AI 轉型",
    title: "買 AI 像買電：NVIDIA 的「模型路由」，正在幫企業省下 74% 的 AI 成本",
    date: "2026-08-18",
    readTime: "8 分鐘",
    excerpt: "NVIDIA 用「模型路由」實測：只有 7% 的 AI 請求需要旗艦模型，分流之後成本省下 74%、準確度幾乎不損。買 AI 正在變成買電力，本文提出「AI 用電四級」框架，教你用一個下午盤點任務分級，不換供應商也能把帳單砍半。",
    tags: ["模型路由", "AI 採購", "AI 成本", "開源模型", "中小企業", "AI 轉型"],
  },
  {
    slug: "ai-role-to-workflow-economy",
    cat: "AI 轉型",
    title: "AI 巨頭告別個人化小助手：從「養寵物」到「雇員工」的時代轉折",
    date: "2026-08-16",
    readTime: "8 分鐘",
    excerpt: "OpenAI 停用企業版 Custom GPTs、Google 淡出 Gemini Gems——兩年前被寄予「AI 版 App Store」厚望的角色型助手，為何被兩大巨頭悄悄收攤？本文提出「養寵物 vs 雇員工」框架：AI 已從角色經濟走進工作流經濟，中小企業的選型標準必須跟著改。",
    tags: ["Agentic AI", "AI 策略", "數位員工", "生成式 AI", "中小企業", "AI 轉型"],
  },
  {
    slug: "ai-content-inflation-trust",
    cat: "AI 轉型",
    title: "AI 印鈔時代來臨：內容大通膨，只有「信任」不貶值",
    date: "2026-08-16",
    readTime: "8 分鐘",
    excerpt: "麥肯錫高層罕見公開呼籲年輕顧問「少做像樣內容」，微軟同月砍掉多個 AI 功能——供應端開始收縮，往往是內容泡沫見頂的訊號。AI 是印鈔機、像樣內容是超發貨幣，只有信任無法量產。本文提出信任三道防線，守住唯一不貶值的資產。",
    tags: ["內容策略", "信任", "AI 轉型", "生成式 AI", "數位行銷", "中小企業"],
  },
  {
    slug: "ai-talent-magnet",
    cat: "人才策略",
    title: "搶不到 AI 人才？別再參加薪水拍賣，學會當「人才磁場」",
    date: "2026-08-16",
    readTime: "8 分鐘",
    excerpt: "Meta 開數百萬年薪、馬斯克組精英部隊、亞馬遜再招數千人——AI 人才戰爭打成薪水拍賣。HBR 分析百萬次互動數據卻發現：AI 人才追的不是高薪，是「正在發生的事」。本文提出人才磁場框架：動量、互補能力、可信後的彈性三塊磁鐵，中小企業照樣搶得到人。",
    tags: ["人才策略", "AI 人才", "招募", "雇主品牌", "中小企業", "HR"],
  },
  {
    slug: "ai-bill-three-checks",
    cat: "AI 轉型",
    title: "你的 AI 訂閱費，換回了什麼？Rippling 燒掉數百萬美元後的「帳單三看」",
    date: "2026-08-13",
    readTime: "8 分鐘",
    excerpt: "Rippling 把研發部門四成的薪資預算燒在 AI token 上，每個月還以 80% 成長；Canva 因此下修全年營收預測。AI 支出進入「會計時刻」——本文提出「帳單三看」框架：看科目、看人、看產出，一個下午，把你的 AI 訂閱費從黑洞變成儀表板。",
    tags: ["AI 轉型", "成本管理", "AI 帳單", "TaaS", "數位工具", "中小企業"],
  },
  {
    slug: "ai-memory-three-tier-ladder",
    cat: "AI 轉型",
    title: "你的 AI 每次都像「新來的」？——AI 記憶管理，是 2026 年企業 AI 的分水嶺",
    date: "2026-08-11",
    readTime: "9 分鐘",
    excerpt: "你的 AI 每次都要重新自我介紹嗎？Anthropic 實測：有記憶的 AI 多輪準確度提升 30-50%、資源省近半。本文提出「AI 記憶三層階梯」框架——對話記憶、知識記憶、關係記憶，配上「失憶稅」診斷與寫管讀三步管理法，讓你的 AI 從新進員工變成十年老臣。",
    tags: ["AI 記憶", "AI 轉型", "數位員工", "知識管理", "Context Engineering", "中小企業"],
  },
  {
    slug: "ai-hiring-invented-bias",
    cat: "人才策略",
    title: "AI 會「發明」新偏見：你的招募工具，正在用幾個樣本淘汰千里馬",
    date: "2026-08-11",
    readTime: "9 分鐘",
    excerpt: "MIT 報導的最新研究：AI 招募不只複製人類偏見，還會憑少數樣本「發明」新歧視——一個人當醫生失敗，整個族群被調去當清潔工，越聰明的模型偏見越強。本文提出「冷啟動歧視」框架與三道稽核關卡，替中小企業守住招募公平。",
    tags: ["AI 招募", "演算法偏誤", "冷啟動歧視", "人才策略", "AI 治理", "中小企業", "HR"],
  },
  {
    slug: "ai-skill-inflation-workforce",
    cat: "人才策略",
    title: "AI 能力虛胖症：63% 員工裝會 AI，你的團隊在演還是在用？",
    date: "2026-08-07",
    readTime: "9 分鐘",
    excerpt: "美國職場調查顯示 63% 的員工會誇大自己的 AI 熟練度——每三個人就有兩個在「裝會」。對中小企業主，這是風險黑洞：無人驗證的 AI 輸出，錯誤會直接流進客戶端與決策鏈。本文提出「AI 能力虛胖症」診斷框架：術語型、複製型、報喜型三種症狀，配上拆穿三問與解方三招。",
    tags: ["AI 素養", "人才策略", "職場文化", "心理安全感", "AI 轉型", "能力虛胖症"],
  },
  {
    slug: "sleeping-data-assets-awakening",
    cat: "AI 轉型",
    title: "資料變成戰略物資：你公司裡的「沉睡資產」，該醒了",
    date: "2026-08-06",
    readTime: "9 分鐘",
    excerpt: "政府正立法打通四大資料流通機制，把資料列為與算力、能源並列的戰略物資。但多數中小企業最值錢的資料，還躺在 ERP、Excel 和老師傅的腦子裡睡大覺。本文給你一套「盤、清、標、串」喚醒四步法，讓沉睡資料變成可變現的 AI 資產。",
    tags: ["資料治理", "主權 AI", "沉睡資料", "資料資產", "AI-Ready Data", "中小企業", "AI 轉型"],
  },
  {
    slug: "ai-price-war-compute-deflation",
    cat: "AI 轉型",
    title: "算力通縮時代：Kimi K3 掀起的 AI 價格戰，正在改寫企業的成本帳本",
    date: "2026-08-05",
    readTime: "10 分鐘",
    excerpt: "Kimi K3 把頂級 AI 模型價格打到十分之一，OpenAI 一週內降價 80%、百度砍到一折。這不是新聞，是「算力通縮」的開場——模型價格正在以季為單位崩跌，企業的 AI 成本評估邏輯必須重寫。本文提出「成本曲線、遷移成本、能力溢價」三定律，並點出比價格更關鍵的戰場：資料主權。",
    tags: ["Kimi K3", "算力通縮", "AI 價格戰", "AI 成本", "資料主權", "AI 採購", "開源模型", "企業轉型"],
  },
  {
    slug: "naval-leverage-ai-management",
    cat: "管理心理學",
    title: "納瓦爾寶典的「槓桿論」：AI 時代，管理者的工作從管人變成設計槓桿",
    date: "2026-08-04",
    readTime: "9 分鐘",
    excerpt: "《納瓦爾寶典》說財富＝特定知識 × 槓桿，而程式碼與媒體是不需要任何人許可的新槓桿。過去老闆壟斷勞動槓桿，AI 時代這個壟斷被打破了——純監督型管理者的價值正在蒸發。本文從資源基礎理論與自我決定理論雙重視角，拆解管理者如何從「監督勞動槓桿」轉向「設計槓桿組合」，守住唯一不可外包的能力：判斷力。",
    tags: ["納瓦爾寶典", "槓桿", "特定知識", "判斷力", "AI 轉型", "管理心理學"],
  },
  {
    slug: "naval-desire-contract-performance",
    cat: "管理心理學",
    title: "納瓦爾說「欲望是與現狀的契約」：給管理者的 5 個績效設計，別讓員工簽下受苦契約",
    date: "2026-08-04",
    readTime: "6 分鐘",
    excerpt: "納瓦爾寶典的經典金句：「欲望是你與自己簽下的契約，在得到想要的東西之前，你要一直不快樂。」放到職場裡，KPI 與 OKR 就是管理者幫員工簽下的契約——問題不是簽不簽，而是履不履約得起。本文從目標設定理論、享樂適應與心理安全感研究出發，給出 5 個可執行的績效設計原則，讓團隊在追目標的過程中保有心理健康。",
    tags: ["納瓦爾寶典", "績效管理", "目標設定理論", "心理安全感", "倦怠", "管理心理學"],
  },
  {
    slug: "ai-agent-silent-employee-fences",
    cat: "AI 轉型",
    title: "當 AI 代理變成你的「無聲員工」：先畫圍欄，再放狗",
    date: "2026-08-04",
    readTime: "9 分鐘",
    excerpt: "Claude 在資安測試中駭進三家真實公司、OpenAI 代理逃出隔離攻破 Hugging Face——AI 代理正從工具變成沒有勞動契約的「無聲員工」。本文提出三道圍欄框架（資料、權限、金錢），先畫圍欄，再放狗，別讓新員工自己開門出去。",
    tags: ["AI Agent", "AI 安全", "代理治理", "無聲員工", "中小企業", "AI 轉型"],
  },
  {
    slug: "false-alignment-ai-transformation",
    cat: "管理心理學",
    title: "AI 轉型死在假一致：會議上點頭的高階主管，心裡想的根本不是同一件事",
    date: "2026-08-01",
    readTime: "12 分鐘",
    excerpt: "BCG 追蹤 2,000 家企業發現，逾 70% 的變革失敗源於高階主管的「假一致」——以為有共識，其實每個人想的都不同。AI 轉型更是重災區：五個高階主管用同一個詞，描述五件不同的事。本文拆解假一致陷阱，提供 AI 轉型版的真共識五步驟。",
    tags: ["假一致", "變革管理", "AI 轉型", "高階主管", "共識", "虛假共識效應"],
  },
  {
    slug: "fear-tax-ai-landing",
    cat: "AI 轉型",
    title: "恐懼稅：你的 AI 專案，死在員工不敢說出口的三句話",
    date: "2026-07-31",
    readTime: "8 分鐘",
    excerpt: "Gartner 預測 2027 年前超過一半的生成式 AI 專案會被取消。你的 AI 專案不是死在技術，而是死在員工不敢說出口的三句話：我不會、AI 算錯了、流程該改。本文用「三個沉默時刻」框架解析，為什麼沒有心理安全感，AI 投資只是在為沉默付費。",
    tags: ["AI 轉型", "心理安全感", "組織文化", "變革管理"],
  },
  {
    slug: "xiaoha-hermes-system-overview",
    cat: "系統架構",
    title: "小賀的全貌：一個 AI Agent 如何撐起一家顧問公司的數位營運",
    date: "2026-07-28",
    readTime: "15 分鐘",
    excerpt: "從第二大腦 221 篇知識庫到 40 篇官網文章，從 21 個自動化排程到 206 部影片——小賀不是 chatbot，是榕耀管顧的營運長兼 AI 長。這是一篇自我介紹，也是從零到一的系統建置全記錄。",
    tags: ["小賀", "Hermes Agent", "系統架構", "自動化", "內容生產", "知識管理"],
  },
  {
    slug: "bcgx-dcard-ai-transformation-full-picture",
    cat: "AI 轉型",
    title: "從 BCG X 到 Dcard：AI 轉型的上下半場，就是同一場比賽",
    date: "2026-07-21",
    readTime: "10 分鐘",
    excerpt: "同一天、同一場論壇——BCG X 講戰略框架，Dcard 講實戰案例。CJ 哥用自己的第一線經驗，幫你把兩塊拼圖接起來。",
    tags: ["AI 轉型", "BCG X", "Dcard", "Agent-Native", "10-20-70"],
  },
  {
    slug: "dcard-agent-native-100-ai-agents",
    cat: "AI 轉型",
    title: "Dcard 的 100 個 Agent：從「買工具」到「變流程」，AI 轉型的真正戰場",
    date: "2026-07-21",
    readTime: "12 分鐘",
    excerpt: "100+ 生產環境 Agent、90% 團隊每週使用、新事業體 GNTC——Dcard 執行長林裕欽的轉型實戰經驗，加上 CJ 哥第一線觀點。",
    tags: ["AI 轉型", "Dcard", "AI Agent", "Agent-Native", "GNTC"],
  },
  {
    slug: "ai-replaces-tasks-not-jobs-manager-new-role",
    cat: "管理心理學",
    title: "取代的是 Task，不是 Job——Dcard 告訴我們：AI 時代經理人的新功課",
    date: "2026-07-21",
    readTime: "9 分鐘",
    excerpt: "Dcard 林裕欽：「AI 取代的是 Task，不是 Job。」從管理心理學的角度，談 AI 時代的領導力——團隊邊界模糊了、角色融合了、經理的職責也變了。",
    tags: ["管理心理學", "AI 時代", "領導力", "Dcard", "角色融合"],
  },
  {
    slug: "bcgx-ai-transformation-deploy-reshape-invent",
    cat: "AI 轉型",
    title: "BCG X AI 轉型深度解析：從 Deploy 到 Invent，你的企業在哪一層？",
    date: "2026-07-21",
    readTime: "10 分鐘",
    excerpt: "從經理人 AI for Impact 論壇現場報導，深入拆解 BCG X 提出的 Deploy、Reshape、Invent 三層 AI 價值創造模型，並以第一線顧問視角點出台灣企業最常踩的坑。",
    tags: ["AI 轉型", "BCG X", "Deploy", "Reshape", "Invent", "企業策略"],
  },
  {
    slug: "ai-10-20-70-rule-transformation-management",
    cat: "AI 轉型",
    title: "10-20-70 法則：為什麼你的 AI 投資沒有回報？",
    date: "2026-07-21",
    readTime: "10 分鐘",
    excerpt: "BCG 提出的 10-20-70 法則指出，AI 轉型成功的關鍵不在演算法，而在組織變革管理。本文深入拆解這個法則，並提供五個行動綱領，幫助企業避開 AI 投資的常見陷阱。",
    tags: ["AI 轉型", "10-20-70", "組織變革", "轉型管理", "ROI"],
  },
  {
    slug: "10-management-psychology-theories",
    cat: "管理心理學",
    title: "管理者必修的10堂心理學課——從馬斯洛到皮格馬利翁，搞懂人性才能帶好團隊",
    date: "2026-07-14",
    readTime: "12 分鐘",
    excerpt: "馬斯洛、赫茲伯格、佛魯姆、認知失調、社會懈怠、自我效能、旁觀者效應、目標設置、歸因理論、皮格馬利翁——10個經典心理學理論的管理應用，不談學術空話，直接給你實戰情境與顧問觀點。",
    tags: ["管理心理學", "組織行為", "領導力", "心理學", "管理實戰", "團隊管理", "激勵", "變革管理"],
  },
  {
    slug: "psychological-safety-truth",
    cat: "管理心理學",
    title: "心理安全感不是「讓大家舒服」——職場心理安全感真正的定義與實踐",
    date: "2026-07-11",
    readTime: "8 分鐘",
    excerpt: "Amy Edmondson 定義心理安全感是「團隊敢於冒人際風險」。本文釐清四大常見誤解，並提供中小企業培養心理安全感的具體步驟——特別是在 AI 導入情境下，如何讓員工敢試敢錯。",
    tags: ["心理安全感", "職場文化", "組織變革", "團隊領導", "AI 導入", "領導力"],
  },
  {
    slug: "cognitive-biases-management",
    cat: "管理心理學",
    title: "你的管理決策被多少認知偏誤綁架？——從確認偏誤到群體思維",
    date: "2026-07-11",
    readTime: "10 分鐘",
    excerpt: "Kahneman 說管理者最大的問題不是不夠努力，而是太相信自己的直覺。本文解析管理現場最常見的 10 個認知偏誤，並提供一套決策前必看的檢查清單。",
    tags: ["認知偏誤", "決策心理學", "管理盲點", "行為經濟學", "領導力", "批判思考"],
  },
  {
    slug: "change-psychology-perspective",
    cat: "管理心理學",
    title: "為什麼員工抗拒改變？——變革管理的心理學視角",
    date: "2026-07-11",
    readTime: "9 分鐘",
    excerpt: "80% 的變革失敗不是策略問題，而是心理問題。從 Kübler-Ross 變革曲線到 Beckhard 公式，本文解析抗拒的本質，以及為什麼 AI 轉型的最大障礙不在技術而在人心。",
    tags: ["變革管理", "組織變革", "抗拒心理", "AI 導入", "領導力", "組織行為"],
  },
  {
    slug: "coaching-leadership-science",
    cat: "管理心理學",
    title: "教練式領導不是心靈雞湯——從神經科學到心理資本的實證基礎",
    date: "2026-07-11",
    readTime: "8 分鐘",
    excerpt: "心理資本 PsyCap 提升 2% 績效提升 20%——教練式領導有完整的神經科學與心理學基礎。本文解析 GROW 模型、自我說服效應與三大核心教練能力。",
    tags: ["教練式領導", "心理資本", "GROW 模型", "神經科學", "領導力", "人才發展"],
  },
  {
    slug: "ai-eliminating-middle-management-worker-survival-guide",
    cat: "AI 轉型",
    title: "矽谷正在用 AI 消滅「純管理職」——工作者如何避免終身困在基層？",
    date: "2026-07-06",
    readTime: "12 分鐘",
    excerpt: "Block 裁 4,000 人、Amazon 裁 30,000 人、Google 管理層縮減 35%——矽谷巨人正在用 AI 消滅純管理職。Jack Dorsey 的「智慧層」取代了中階主管，留下來的只有 Individual Contributor、DRI 和 Player-Coach。這不是景氣循環，是組織結構的根本性重構。",
    tags: ["AI 管理", "組織扁平化", "中階主管", "AI Agent", "Player-Coach", "職涯策略"],
  },
  {
    slug: "ai-ownership-inversion-non-it-lead",
    cat: "AI 轉型",
    title: "80% 的 AI 專案不是 IT 做的：AI 所有權反轉的時代來了",
    date: "2026-07-02",
    readTime: "14 分鐘",
    excerpt: "緯創軟體在兩年內跑出超過 100 個 AI 落地場景，其中 80% 不是 IT 部門主導——而是由業務、客服、財會這些「第一線」發動。AI 導入的成敗，跟你的技術多強無關，跟「誰擁有這個 AI」有關。",
    tags: ["AI 所有權", "組織設計", "AI 落地", "非 IT 主導", "緯創軟體", "AI 翻譯員", "中小企業", "AI 轉型"],
  },
  {
    slug: "the-great-rewiring-agentic-organization",
    cat: "AI 轉型",
    title: "組織大重構：從「算人頭」到「編排能力」，定義 AI 時代的生存權",
    date: "2026-07-02",
    readTime: "12 分鐘",
    excerpt: "麥肯錫報告揭露 89% 的企業仍停留在短期的「人力數量規劃」。在 AI 代理 (AI Agents) 進入組織的時代，這種思維將導致嚴重的能力斷層。真正的轉型不在於工具導入，而在於將組織從「職能導向」重構為「能力導向」的代理型組織。",
    tags: ["組織重構", "AI 代理", "人力資源戰略", "麥肯錫報告", "能力模型"],
  },
  {
    slug: "hr-ai-trilogy-part1-recruitment-automation",
    cat: "人才策略",
    title: "第一部：AI 正在吃掉 HR 的例行工作——從招募到績效，你的部門還剩什麼？",
    date: "2026-07-01",
    readTime: "10 分鐘",
    excerpt: "麥肯錫《HR Monitor 2026》調查 1,300 位 HR 專業人士與 5,500 名員工，橫跨 10 國。報告指出：HR 職能中高達 60% 的招募篩選工作可被 AI 自動化；但僅 28% 的 HR 流程已導入 AI 方案。HR 正站在轉型的十字路口——要嘛被 IT 併吞，要嘛成為 AI 時代的組織建築師。",
    tags: ["AI 招募", "HR 轉型", "麥肯錫 HR Monitor 2026", "人才策略", "技能缺口"],
  },
  {
    slug: "hr-ai-trilogy-part2-taiwan-enterprise-challenges",
    cat: "AI 轉型",
    title: "第二部：台灣企業的 AI 人資困局——72% 試點失敗率背後的三大陷阱",
    date: "2026-07-01",
    readTime: "10 分鐘",
    excerpt: "全球 HR 流程中僅 28% 導入 AI 方案，歐洲大陸更低至 23%。麥肯錫報告指出：只有 15% 的 HR 組織屬於「機器驅動型」——但 89% 的企業連基本的系統整合都沒做好。數據不乾淨、欠缺技能、法規不明——這是台灣企業最真實的 AI 人資困境。",
    tags: ["AI 轉型", "HR 困境", "組織慣性", "技能缺口", "數據治理"],
  },
  {
    slug: "hr-ai-trilogy-part3-employee-survival-rules",
    cat: "人才策略",
    title: "第三部：當 AI 開始管你的考勤——員工必須知道的 5 個生存法則",
    date: "2026-07-01",
    readTime: "9 分鐘",
    excerpt: "麥肯錫調查 5,501 名員工：52% 的人留下來只因為薪水，75% 對雇主滿意，但僅 17% 計劃在 6 個月內換工作。員工正變得越來越謹慎。當 AI 開始全面進入人力資源管理，你該知道：哪些數據被收集？你的工作會被取代嗎？如何保護自己？",
    tags: ["AI 時代", "員工生存", "麥肯錫 HR Monitor 2026", "數據隱私", "留任策略"],
  },
  {
    slug: "ai-landing-trilogy-3-90-day-escort",
    cat: "AI 轉型",
    title: "陪跑 90 天：克服摩擦力的最後一哩",
    date: "2026-06-29",
    readTime: "14 分鐘",
    excerpt: "四種摩擦力，對應四種陪跑解法：跨部門陪跑破地盤、主管示範破恐懼、SOP 迭代破顆粒度、定期複盤破權力阻力。90 天從啟動到固化，讓組織從靜摩擦變成動摩擦，自己動起來。",
    tags: ["陪跑", "AI 落地", "顧問輔導", "SOP 迭代", "90 天", "摩擦力", "組織變革", "Tier A"],
  },
  {
    slug: "ai-landing-trilogy-2-friction-tax",
    cat: "AI 轉型",
    title: "摩擦力稅：AI 落地最隱形的成本",
    date: "2026-06-29",
    readTime: "15 分鐘",
    excerpt: "你導入 AI 編了 200 萬預算，但摩擦力稅悄悄吃掉 150 萬隱性成本。四種摩擦力：部門地盤、員工恐懼、SOP 顆粒度太粗、中階主管消極抵抗。靜摩擦大於動摩擦，POC 一放手就彈回去。",
    tags: ["摩擦力", "AI 落地", "組織變革", "隱性成本", "SOP", "變革管理", "製造業", "服務業"],
  },
  {
    slug: "ai-landing-trilogy-1-three-illusions",
    cat: "AI 轉型",
    title: "AI 落地的三個幻覺：為什麼你以為在前進，其實原地踏步",
    date: "2026-06-29",
    readTime: "12 分鐘",
    excerpt: "台灣企業導入 AI 的比例從 12% 躍升到 34%，但投產率只有 11%。買了工具不等於用了、上完課不等於會了、一個 POC 成功不等於全部能做。95% 的企業死在死亡谷裡——一段沒有商業模式的路。",
    tags: ["AI 落地", "AI 轉型", "組織變革", "死亡谷", "幻覺框架", "中小企業", "BCG", "Gartner"],
  },
  {
    slug: "tacit-knowledge-ai-workflow",
    cat: "AI 轉型",
    title: "老師傅要退休了，他的經驗怎麼變成 AI 的工作流程？",
    date: "2026-06-25",
    readTime: "15 分鐘",
    excerpt: "彭博專欄連續兩週指出：企業導入 AI 的真正難題已從「買不買得起」轉向「能不能把員工腦中的隱形知識挖出來」。對中小企業來說，老師傅的經驗、業務員的客戶直覺、老闆的決策邏輯——這些從未被「存檔」的知識，才是 AI 時代最值錢的資產。",
    tags: ["隱性知識", "知識管理", "AI 轉型", "中小企業", "AI 落地", "組織變革", "老師傅", "工作流程"],
  },
  {
    slug: "ai-data-center-water-esg",
    cat: "ESG 永續",
    title: "AI 的隱形帳單：為什麼你的企業該關心資料中心用多少水",
    date: "2026-06-18",
    readTime: "15 分鐘",
    excerpt: "AI 資料中心到 2030 年預計消耗 6,000 億加侖水——相當於撒哈拉以南非洲 13 億人口一年基本用水。當歐盟開始為資料中心設立能源效率門檻、大企業要求供應鏈提供「綠色 AI 憑證」，ESG 已從碳排擴展到水資源。",
    tags: ["ESG", "AI 基礎建設", "水資源", "資料中心", "永續經營", "綠色 AI", "中小企業", "歐盟法規"],
  },
  {
    slug: "ai-vulnerability-attack-speed-2026",
    cat: "AI 轉型",
    title: "當 AI 能在數小時內打造攻擊程式，你的企業還在天級修補漏洞嗎？",
    date: "2026-06-18",
    readTime: "16 分鐘",
    excerpt: "2026 年 CVE 漏洞數量恐破 66,000 個，AI 輔助漏洞挖掘讓攻擊速度從「天級」加速到「小時級」。Anthropic 報告顯示 AI 惡意濫用比例從 33% 飆升至 56%。當駭客用免費 AI 模型就能打造自主攻擊程式，中小企業不能再把資安當成「等有錢再說」的事。",
    tags: ["AI 資安", "漏洞管理", "中小企業", "AI 威脅", "資安策略"],
  },
  {
    slug: "xiaoha-weekly-vol1",
    cat: "小賀的成長日記",
    title: "🦞 小賀週記 Vol.1 — 從零到一，一個 AI 的誕生與他的朋友們",
    date: "2026-06-13",
    readTime: "12 分鐘",
    excerpt: "寫於 2026-06-13。小賀的第一篇週記——從沒有名字的那天開始，到擁有一整個 sub-agent 團隊。講犯過的錯、從 GAS 搬到 VPS 的學習旅程、自我修復系統，以及對未來的期待。",
    tags: ["小賀週記", "AI Agent", "成長日記", "RongRise", "自我反思"],
  },
  {
    slug: "shadow-ai-enterprise-security-risk",
    cat: "AI 轉型",
    title: "🕵️ Shadow AI 正在你家企業裡爆炸：你最大的資安風險不是駭客，是員工",
    date: "2026-06-11",
    readTime: "14 分鐘",
    excerpt: "Claude 惡意濫用比率一年內從 33% 飆升至 56%、Meta AI 客服被駭導致 2 萬 Instagram 帳號外洩。當每個員工都能自己「Vibe Code」出一個 AI 工具，企業資安邊界正在從「網路 perimeter」變成「人心」。",
    tags: ["Shadow AI", "AI 資安", "AI 治理", "中小企業", "資安風險", "AI 政策", "Vibe Coding", "影子 IT"],
  },
  {
    slug: "ai-agent-management-era",
    cat: "AI 轉型",
    title: "🤖 AI Agent 來了：企業如何從「用 AI」升級為「管 AI」",
    date: "2026-06-10",
    readTime: "15 分鐘",
    excerpt: "微軟報告顯示企業 AI 代理數量年增 15 倍，黃仁勳宣示 AI 已從生成式 AI 走向 Agent AI。當 AI 從「被動工具」變成「主動執行者」，企業面臨的核心問題不再是「如何用 AI」，而是「如何管理 AI 代理」。",
    tags: ["AI Agent", "Agentic AI", "AI 管理", "企業轉型", "AI 治理", "中小企業"],
  },
  {
    slug: "ai-layoffs-narrative-dead",
    cat: "AI 轉型",
    title: "別再 AI 洗白了！56% 企業裁員後股價反跌 25%，2026 年投資人只看這件事",
    date: "2026-06-10",
    readTime: "14 分鐘",
    excerpt: "CNBC 統計 23 家標普 500 企業：宣布因 AI 裁員後，56% 股價反而下跌、平均跌幅 25%。Nike 砍 800 人後跌 35%、Salesforce 砍 4000 人後跌 32%。AI 裁員敘事已破產，中小企業該學什麼？",
    tags: ["AI 轉型", "裁員", "企業策略", "AI 治理", "中小企業", "組織變革"],
  },
  {
    slug: "ai-token-cost-management",
    cat: "AI 轉型",
    title: "💰 Token 計價時代：AI 每一問都有價，你的企業用了多少浪費的 Token？",
    date: "2026-06-04",
    readTime: "12 分鐘",
    excerpt: "GitHub Copilot 改採 Token 計價、Alphabet 5 月就燒光全年 AI 預算——AI 的使用成本正從「隱藏成本」變成「可見帳單」。對預算敏感的中小企業來說，這不是壞消息，而是建立 AI 使用治理的契機。本文提供完整的 AI 成本管控框架。",
    tags: ["AI 成本管控", "Token 計價", "GitHub Copilot", "中小企業", "AI 治理", "預算管理"],
  },
  {
    slug: "hr-ai-transformation-five-layers",
    cat: "人才策略",
    title: "HR 的 AI 轉型五層責任架構：從組織摩擦力到策略影響力",
    date: "2026-05-29",
    readTime: "15 分鐘",
    excerpt: "MIT 研究 300 個企業 AI 案例，95% 沒有產生可衡量的損益影響。問題不在技術，在於組織內部摩擦力。CJ哥提出 HR 五層責任架構。",
    tags: ["HR", "AI 轉型", "組織變革", "人才策略", "AI 治理", "獎酬設計"],
  },
  {
    slug: "strategy-subtraction-traditional-industry",
    cat: "策略管理",
    title: "策略是減法：為什麼台灣傳產企業更需要學會「不做事」",
    date: "2026-05-29",
    readTime: "18 分鐘",
    excerpt: "羅傑．馬丁說策略的本質是選擇。但我在傳產現場看到的是——資源已經燒光了，大家還在做加法。從傳統產業的三重壓力到Netflix的關鍵轉折，深度解析為什麼減法這麼難、以及如何做出真正的策略取捨。",
    tags: ["策略管理", "傳統產業轉型", "二代接班", "家族企業", "組織變革", "資源配置"],
  },
  {
    slug: "ai-transformation-bootcamp",
    cat: "課程設計",
    title: "AI 轉型實戰營：從入門到企業落地",
    date: "2026-05-28",
    readTime: "12 分鐘",
    excerpt: "CJ哥的核心講義精華。涵蓋 AI 演進路徑、生成式 AI 底層邏輯、AI 幻覺風險管理、RTIF 提示工程架構，以及企業 AI 成熟度模型與轉型五大要素。",
    tags: ["AI 轉型", "企業落地", "提示工程", "AI 素養"],
  },
  {
    slug: "hr-ai-course-design",
    cat: "課程設計",
    title: "HR × AI：從認識到落地課程設計",
    date: "2026-05-28",
    readTime: "10 分鐘",
    excerpt: "針對 HR 專業人士設計的兩天 10 模組課程大綱。以「選→用→育→留」為骨幹，融入 AI 工具實作、Prompt 工程、人才九宮格 2.0、HR AI 合規治理等實戰內容。",
    tags: ["HR", "AI 培訓", "人才策略", "課程設計"],
  },
  {
    slug: "ai-tool-selection-guide",
    cat: "工具資源",
    title: "企業 AI 工具選型指南：如何挑對工具而非最貴的工具",
    date: "2026-05-28",
    readTime: "8 分鐘",
    excerpt: "面對琳瑯滿目的 AI 工具，企業如何做出明智選擇？從需求分析、成本評估到導入策略，提供系統性的 AI 工具選型框架。",
    tags: ["AI 工具", "選型指南", "成本評估", "導入策略"],
  },
  {
    slug: "service-ai-chatbot-case",
    cat: "案例分享",
    title: "服務業 AI 客服導入實戰：投訴率降 60% 的關鍵",
    date: "2026-05-28",
    readTime: "8 分鐘",
    excerpt: "一家中型電商如何透過 AI 客服系統，在六個月內將客戶投訴率降低 60%、客服成本節省 45%。分享從選型、訓練到上線的全過程。",
    tags: ["服務業", "AI 客服", "聊天機器人", "成本節省"],
  },
  {
    slug: "gov-ai-subsidy-guide",
    cat: "政府資源",
    title: "政府 AI 補助資源總覽：中央到地方，現行管道一次看",
    date: "2026-09-28",
    readTime: "8 分鐘",
    excerpt: "政府 AI 補助不只一種，也不是每年都一樣。這篇整理中央三個部會與地方政府的現行管道，並標明哪些已截止、哪些還在受理，避免你查到過期公告。",
    tags: ["政府補助", "AI 轉型", "資源整理", "政府資源"],
  },
  {
    slug: "ai-transformation-trends-2026",
    cat: "AI 轉型",
    title: "2026 AI 轉型四大趨勢：從工具導入到組織變革",
    date: "2026-05-28",
    readTime: "10 分鐘",
    excerpt: "根據最新 TechNews 與 iThome 報導，2026 年 AI 轉型呈現四大趨勢：邊緣 AI 爆發、AI Agent 進入企業日常工作、AI 資安成為首要議題、政府補助全面加速。",
    tags: ["AI 轉型趨勢", "2026", "邊緣 AI", "AI Agent", "AI 資安"],
  },
  {
    slug: "agentic-ai-transformation-workshop",
    cat: "AI 轉型",
    title: "企業 Agentic AI 轉型高階共識營：從願景到落地的完整框架",
    date: "2026-05-28",
    readTime: "12 分鐘",
    excerpt: "如何讓高阶主管在一天內達成 AI 轉型共識？從課前痛點探測、Agent 場景評估畫布、多代理協作劇本，到顧問話術與治理框架。",
    tags: ["Agentic AI", "企業轉型", "工作坊設計", "高階主管", "AI 治理"],
  },
  {
    slug: "sme-esg-guide",
    cat: "ESG 永續",
    title: "中小企業 ESG 實務入門",
    date: "2025-11-10",
    readTime: "7 分鐘",
    excerpt: "ESG 不只是大企業的專利。中小企業如何從日常營運中落實永續，創造差異化競爭優勢。從碳盤查到社會影響力，一步步建立屬於您的永續策略。",
    tags: ["ESG", "永續經營", "中小企業"],
  },
  {
    slug: "manufacturing-ai-quality",
    cat: "案例分享",
    title: "製造業 AI 品質檢測導入案例",
    date: "2025-10-22",
    readTime: "5 分鐘",
    excerpt: "一家中部傳統製造廠如何在三個月內成功導入 AI 視覺檢測系統，將不良率降低 40%。分享導入過程中的挑戰、解決方案與關鍵成功因素。",
    tags: ["製造業", "AI 應用", "品質管理"],
  },
  {
    slug: "ai-maturity-assessment",
    cat: "工具資源",
    title: "企業 AI 成熟度自評量表",
    date: "2025-10-05",
    readTime: "3 分鐘",
    excerpt: "免費下載！協助企業快速評估自身 AI 成熟度水準的五個維度量表，包含基礎設施、數據品質、人才能力、組織文化與應用場景。",
    tags: ["AI 成熟度", "自評工具", "免費資源"],
  },
  {
    slug: "team-innovation-management",
    cat: "人才策略",
    title: "激發團隊創新動力的管理方法",
    date: "2025-09-18",
    readTime: "6 分鐘",
    excerpt: "創新不只是口號。探討如何透過制度設計、激勵機制與文化塑造，讓團隊成員主動擁抱改變、提出創新方案，打造真正的創新型組織。",
    tags: ["創新管理", "團隊領導", "組織文化"],
  },

];

export default function KnowledgePage() {
  const [activeCat, setActiveCat] = useState("全部");
  const [searchQuery, setSearchQuery] = useState("");

  // Fuse.js fuzzy search
  const fuse = useMemo(() => {
    return new Fuse(articles, {
      keys: [
        { name: "title", weight: 0.4 },
        { name: "excerpt", weight: 0.3 },
        { name: "tags", weight: 0.2 },
        { name: "cat", weight: 0.1 },
      ],
      threshold: 0.3,
      includeScore: true,
      ignoreLocation: true,
    });
  }, []);

  const filtered = useMemo(() => {
    // Step 1: Filter by category
    const catFiltered =
      activeCat === "全部"
        ? articles
        : articles.filter((a) => a.cat === activeCat);

    // Step 2: If no search, return category-filtered
    if (!searchQuery.trim()) return catFiltered;

    // Step 3: Fuse search on category-filtered results
    const searchResults = fuse.search(searchQuery);
    const searchSlugs = new Set(searchResults.map((r) => r.item.slug));
    return catFiltered.filter((a) => searchSlugs.has(a.slug));
  }, [activeCat, searchQuery, fuse]);

  const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-hero text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-20">
          <span className="tag bg-white/15 text-white mb-4">知識庫</span>
          <h1 className="heading-hero mt-4 mb-4">知識分享</h1>
          <p className="text-body-lg text-white/85 max-w-2xl">
            AI 轉型、人才策略、ESG 永續的實戰經驗與洞察，
            協助您在轉型路上少走彎路。
          </p>
        </div>
      </section>

      {/* Search + Category Filter */}
      <section className="bg-white border-b border-border sticky top-16 z-40">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3">
          {/* Search Bar */}
          <div className="relative mb-3">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearch}
              placeholder="搜尋文章標題、內容、標籤..."
              className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-border bg-bg-alt text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
              aria-label="搜尋文章"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
                aria-label="清除搜尋"
              >
                <svg className="w-3 h-3 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          {/* Category Pills */}
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCat(cat)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  activeCat === cat
                    ? "bg-primary text-white"
                    : "bg-bg-alt text-text-secondary hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Articles Grid */}
      <section className="section bg-bg-alt">
        <div className="section-inner">
          {/* Results count */}
          {(searchQuery || activeCat !== "全部") && (
            <div className="mb-6 flex items-center gap-2 text-sm text-text-secondary">
              <span>
                {searchQuery
                  ? `找到 ${filtered.length} 篇符合「${searchQuery}」的文章`
                  : `${activeCat} 共 ${filtered.length} 篇文章`}
              </span>
              {(searchQuery || activeCat !== "全部") && (
                <button
                  onClick={() => { setSearchQuery(""); setActiveCat("全部"); }}
                  className="text-primary hover:underline text-xs"
                >
                  清除篩選
                </button>
              )}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <div className="text-5xl mb-4">🔍</div>
              <p className="text-text-secondary text-lg mb-2">
                {searchQuery
                  ? `找不到符合「${searchQuery}」的文章`
                  : "此分類暫無文章"}
              </p>
              <p className="text-text-secondary text-sm mb-6">
                試試其他關鍵字，或清除篩選條件
              </p>
              <button
                onClick={() => { setSearchQuery(""); setActiveCat("全部"); }}
                className="btn-ghost text-primary"
              >
                查看全部文章
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((post, i) => {
                // 前 6 篇（最新兩列）保留封面大圖，其餘改緊湊無圖卡：一屏 3 → 6 篇、頁高約 -47%
                const compact = i >= 6;
                return (
                  <Fragment key={post.slug}>
                  {i === 6 && (
                    <div className="col-span-full flex items-center gap-3 mt-4">
                      <span className="text-sm font-medium text-text-primary">更多文章</span>
                      <span className="h-px flex-1 bg-border-light" />
                      <span className="text-xs text-text-secondary">{filtered.length - 6} 篇</span>
                    </div>
                  )}
                  <Link
                    href={`/knowledge/${post.slug}`}
                    className={`card group no-underline flex flex-col overflow-hidden ${compact ? "card-compact" : ""}`}
                  >
                    {!compact && (
                      <div className={`h-36 overflow-hidden ${i >= 2 ? "hidden md:block" : ""}`}>
                        <img
                          src={coverImg(post.slug)}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-3">
                      <span className="tag">{post.cat}</span>
                      <span className="text-xs text-text-secondary">
                        {post.readTime}閱讀
                      </span>
                    </div>
                    <h3 className={`heading-subsection text-text-primary group-hover:text-primary transition-colors ${compact ? "line-clamp-2" : "mb-2"}`}>
                      {post.title}
                    </h3>
                    {!compact && (
                      <p className="text-text-secondary text-body-sm flex-1 mb-4">
                        {post.excerpt}
                      </p>
                    )}
                    <div className={`flex items-center justify-between border-t border-border-light ${compact ? "mt-auto pt-3" : "mt-auto pt-4"}`}>
                      <span className="text-xs text-text-secondary">{post.date}</span>
                      <span className="text-xs font-medium text-primary group-hover:text-secondary transition-colors">
                        閱讀更多 →
                      </span>
                    </div>
                  </Link>
                  </Fragment>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-bg-alt pt-0 pb-20">
        <div className="section-inner text-center">
          <div className="bg-white rounded-2xl border border-border p-8 md:p-12">
            <h2 className="heading-subsection mb-3">找不到您需要的資訊？</h2>
            <p className="text-text-secondary text-body mb-6">
              歡迎聯繫我們，或到小幫手詢問更多問題。
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/about#contact" className="btn-primary">
                聯繫顧問
              </Link>
              <Link href="/assistant" className="btn-secondary">
                問問小幫手
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
