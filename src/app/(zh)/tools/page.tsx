import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI 工具箱 — 免費診斷與評估工具 ｜ 榕耀管顧",
  description:
    "榕耀管顧 AI 工具箱：Pilot Trap 診斷量表、AI 成熟度評測、ROI 估算器、投資配置體檢（10-20-70）、任務變形蟲盤點器、AI 轉型離線實驗計算器、趨勢雷達等免費工具——即開即用，三分鐘見結果。",
  alternates: { canonical: "https://rong-rise.com/tools/" },
  openGraph: {
    type: "website",
    title: "AI 工具箱 — 免費診斷與評估工具 ｜ 榕耀管顧",
    description: "Pilot Trap 診斷、AI 成熟度評測、ROI 估算、AI 轉型離線實驗計算器、任務盤點、趨勢雷達——全部免費，即開即用。",
    url: "https://rong-rise.com/tools/",
  },
};

type Tool = {
  href: string;
  icon: string;
  name: string;
  desc: string;
  tag: string;
  tagClass: string;
};

const tools: Tool[] = [
  {
    href: "/ai-hr-assessment",
    icon: "🧑🏼‍💼",
    name: "HR AI 成熟度評估",
    desc: "CJ 哥 25 年企業與顧問經驗 × AI 轉型。五大 HR 場景 × 20+ 題，五分鐘找出你的 HR AI 化缺口與優先行動。",
    tag: "自評",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/ai-skill-path",
    icon: "🧑‍🏫",
    name: "員工 AI 技能路徑圖",
    desc: "選你的部門和 AI 熟度，立即獲得專屬的 90 天養成計畫。五大角色、三級熟度，具體到每週做什麼、用什麼工具。",
    tag: "路徑",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-governance-scan",
    icon: "🛡️",
    name: "AI 治理五檢查自評",
    desc: "人、流程、資料、技術、文化五大維度 × 20 題，五分鐘測出你的 AI 治理體質與風險警示。",
    tag: "自評",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/pilot-trap-scan",
    icon: "📋",
    name: "Pilot Trap 診斷量表",
    desc: "25 題、五個維度，五分鐘測出你的 AI 部隊在鋪路，還是卡進 Pilot Trap，附雷達圖一眼看懂。",
    tag: "量表",
    tagClass: "bg-tertiary/10 text-tertiary",
  },
  {
    href: "https://assess.rong-rise.com/ai-check?utm_source=website&utm_medium=website&utm_campaign=ai_check_2026h1&ref=tools-card",
    icon: "📊",
    name: "免費 AI 成熟度量表",
    desc: "以 HR 的 AI 轉型五層責任架構為基礎，評估你與團隊目前的 AI 成熟度落點。",
    tag: "自評",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/esg-assessment",
    icon: "🌱",
    name: "ESG + AI 轉型自評",
    desc: "互動式評估工具，檢視 ESG 與 AI 轉型兩條主線在企業內的整合現況。",
    tag: "自評",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/roi-calculator",
    icon: "💰",
    name: "AI 轉型 ROI 估算器",
    desc: "三分鐘算出你的 AI 導入投資回報，讓決策站在數字上，而不是感覺上。",
    tag: "估算",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-investment-split",
    icon: "⚖️",
    name: "AI 投資配置體檢（10-20-70）",
    desc: "輸入年度預算與技術／流程／人三桶配置，兩分鐘看出哪一桶失衡、該把錢移到哪裡，附 30/40/30 預算釋出節奏。",
    tag: "估算",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/amoeba-scan",
    icon: "🔍",
    name: "任務變形蟲盤點器",
    desc: "把你的工作拆解成任務，逐項檢視哪些可以交給 AI——任務級盤點。",
    tag: "盤點",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/trend-radar",
    icon: "📡",
    name: "AI 轉型趨勢雷達",
    desc: "每週企業 AI 熱門話題排行，快速掌握市場現在在討論什麼。",
    tag: "監測",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/assistant",
    icon: "🦞",
    name: "AI 小賀",
    desc: "企業 AI 轉型問答助手，從成熟度到落地路徑，任何問題直接問。",
    tag: "對話",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-roadmap",
    icon: "🗺️",
    name: "AI 轉型路線圖生成器",
    desc: "四個問題，三分鐘生成你的 12 個月導入藍圖——三階段行動、試點場景與投資配置一次到位。",
    tag: "規劃",
    tagClass: "bg-tertiary/10 text-tertiary",
  },
  {
    href: "/content-ops",
    icon: "📈",
    name: "內容引擎戰情室",
    desc: "AI 驅動內容引擎的營運儀表板，即時掌握知識庫與內容生產狀態。",
    tag: "營運",
    tagClass: "bg-tertiary/10 text-tertiary",
  },
  {
    href: "/course-fit",
    icon: "🎓",
    name: "Agentic AI for HR 課程適配度自評",
    desc: "回答六個問題，判斷你該從初階班還是進階班開始，附課前預習清單。",
    tag: "課程",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/course-path",
    icon: "🛤️",
    name: "AI 課程學習路徑推薦",
    desc: "結合課程適配度與 AI 員工管理學五階診斷結果，推薦你該從初階班還是進階班，並產出課前預習清單。",
    tag: "課程",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/case-notes",
    icon: "📝",
    name: "陪跑筆記案例庫",
    desc: "從真實輔導現場與產業觀察中萃取出情境、做法、結果與教訓。每個故事都是一堂可以被複製的決策課。",
    tag: "案例",
    tagClass: "bg-tertiary/10 text-tertiary",
  },
  {
    href: "/ai-faq",
    icon: "🗂️",
    name: "AI 轉型 FAQ 知識卡",
    desc: "從知識庫、電子報與陪跑案例萃取的 AI 轉型常見問題，按角色與主題分類，每題附短答與延伸閱讀。",
    tag: "知識卡",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/ai-employee-diagnosis",
    icon: "🤖",
    name: "Agentic AI 員工管理學五階自評",
    desc: "招募、入職、考核、治理、成長——五大階段 × 15 題，5 分鐘診斷企業的 AI 員工是否被有效管理。",
    tag: "自評",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/human-ai-alignment",
    icon: "🧭",
    name: "人機策略對齊度自評",
    desc: "人機策略、人機流程、管理機制、系統實作——四層 × 12 題，4 分鐘看出你的組織卡在哪一層、上層與下層哪裡接不起來。",
    tag: "自評",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-authorization-level",
    icon: "🔑",
    name: "AI 員工授權等級測驗",
    desc: "這件任務該不該交給 AI？四個維度：資料穩定度、錯誤成本、人工覆核必要性、外部影響範圍，判斷適合 L1 建議、L2 可逆執行、L3 不可逆執行還是 L4 對外代表。",
    tag: "自評",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/ai-offline-experiment",
    icon: "🧪",
    name: "AI 轉型離線實驗計算器",
    desc: "輸入團隊人數、AI 員工數、預計離線天數與關鍵業務數，以榕耀 13 天公開實驗為基線，計算你需要預留多少檢查窗口、風險熱區與離線檢查清單。",
    tag: "計算",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-decision-owner",
    icon: "🖊️",
    name: "AI 人事決策覆核人盤點",
    desc: "招募淘汰、考績、升遷、資遣——四類決策各三題，盤點哪一格沒有人名、哪個覆核人其實不能說不，產出一張可帶進會議室的覆核清單。",
    tag: "清單",
    tagClass: "bg-tertiary/10 text-tertiary",
  },
  {
    href: "/ai-agent-performance-card",
    icon: "🗂️",
    name: "AI 員工績效檢核卡",
    desc: "AI 員工的績效誰打？失敗定義、檢查紀錄、覆核人、版本紀錄、修正紀錄、使用量——六項檢核，判定這一支要擴大、修還是刪，產出一張可帶進評核會議的檢核卡。",
    tag: "檢核",
    tagClass: "bg-teal/10 text-teal",
  },
  {
    href: "/ai-meeting-notes-check",
    icon: "📝",
    name: "人機協作會議紀錄品質檢查",
    desc: "貼上會議紀錄，30 秒檢查四格：人做什麼、AI 做什麼、失敗定義、核准權——缺哪一格、怎麼補，附可直接貼回會議紀錄的模板。",
    tag: "檢查",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-agent-jd",
    icon: "🧾",
    name: "AI 員工職務說明書產生器",
    desc: "開 AI 員工像在開缺，先有職務說明書。填任務邊界、接觸資料、對外影響與授權，產出一份可貼進 SOP 的 JD：失敗定義、覆核人、檢查點、退場條件，並對齊績效檢核卡的六個入職欄位。",
    tag: "產生",
    tagClass: "bg-tertiary/10 text-tertiary",
  },
  {
    href: "/ai-labor-rights-check",
    icon: "⚖️",
    name: "AI 勞權指引自檢表",
    desc: "對照勞動部 2026-12-15《雇主運用人工智慧之勞動權益保障指引》五問自檢：哪些人事決策用到 AI、誰是最終決定者、有沒有告知、誰重審、紀錄存哪裡。不給分數，回你到位／半套／缺與一句可貼進 SOP 的話。",
    tag: "自檢",
    tagClass: "bg-primary/10 text-primary",
  },
  {
    href: "/ai-span-inversion",
    icon: "🧮",
    name: "管理幅度反轉配置器",
    desc: "導 AI 之後編制該怎麼擺？填團隊人數、主管數、每位同仁帶幾個 AI 員工與產出折算率，算出反轉後的組織形狀、有效管理幅度，以及不增員／同工作量／工作量變 2 倍三個情境的編制帳。",
    tag: "配置",
    tagClass: "bg-teal/10 text-teal",
  },
];

export default function ToolsPage() {
  return (
    <main className="min-h-screen bg-bg-alt">
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary via-night-soft to-secondary text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-teal/25 blur-3xl" />
        <div className="absolute -bottom-32 right-40 w-80 h-80 rounded-full bg-tertiary/20 blur-3xl" />
        <div className="relative max-w-[1000px] mx-auto px-4 sm:px-6 py-16 md:py-20">
          <span className="inline-block text-sm font-bold tracking-[0.2em] text-tertiary border-2 border-tertiary/60 rounded-full px-4 py-1.5 mb-6">
            AI TOOLBOX · 工具箱
          </span>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold leading-tight">
            AI 工具箱
          </h1>
          <p className="mt-5 text-lg text-white/75 leading-relaxed max-w-2xl">
            把「你的 AI 走到哪一步」變成可以測量、可以估算、可以盤點的事。
            所有工具免費使用，即開即用，不用註冊。
          </p>
        </div>
      </section>

      {/* Tools Grid */}
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-12 md:py-16">
        {/* 卡片數持續增加（每週一個工具），改用 flex-wrap + justify-center：
            最後一列不滿時置中，避免固定欄數留下孤兒卡（右側大片留白） */}
        <div className="flex flex-wrap justify-center gap-5">
          {tools.map((tool) => (
            <a
              key={tool.href}
              href={tool.href}
              className="group w-full md:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.8333rem)] bg-white rounded-2xl border border-border p-6 flex flex-col no-underline hover:shadow-lg hover:border-primary/30 transition-all hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-3xl">{tool.icon}</span>
                <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full ${tool.tagClass}`}>
                  {tool.tag}
                </span>
              </div>
              <h2 className="font-bold text-text-primary text-[17px] group-hover:text-primary transition-colors">
                {tool.name}
              </h2>
              <p className="text-sm text-text-secondary leading-relaxed mt-2 flex-1">{tool.desc}</p>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary mt-5">
                開始使用
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              </span>
            </a>
          ))}
        </div>

        {/* CTA */}
        <section className="mt-14 bg-gradient-to-br from-primary via-night-soft to-secondary rounded-3xl p-10 md:p-14 text-white text-center relative overflow-hidden">
          <div className="absolute -left-20 -top-20 w-72 h-72 rounded-full bg-teal/20 blur-3xl" />
          <div className="relative">
            <h2 className="font-display text-2xl md:text-3xl font-extrabold">
              測完之後，下一步呢？
            </h2>
            <p className="mt-4 text-white/75 leading-relaxed max-w-xl mx-auto">
              工具給你看見現況，顧問幫你把現況變成行動。預約 30 分鐘免費諮詢，我們一起找出最值得先做的那一步。
            </p>
            <a
              href="/about/#contact"
              className="inline-block mt-8 bg-tertiary hover:bg-amber text-white font-bold px-8 py-3.5 rounded-full transition-colors"
            >
              預約免費諮詢
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
