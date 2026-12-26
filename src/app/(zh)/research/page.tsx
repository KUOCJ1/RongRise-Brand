import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "研究專刊｜白皮書 — 榕耀管顧",
  description: "榕耀管顧研究專刊系列，探討 AI 時代的管理議題：授權悖論、心智頻寬、AI Agent 績效管理、任務變形蟲。免費閱讀。",
  alternates: {
    canonical: "https://rong-rise.com/research",
  },
  openGraph: {
    title: "研究專刊｜白皮書 — 榕耀管顧",
    description: "AI 時代的管理專題研究，免費閱讀。",
    images: [{ url: "https://rong-rise.com/images/og-image.jpg", width: 1200, height: 630, alt: "榕耀管顧 RongRise Consulting" }],
  },
};

interface ResearchPaper {
  title: string;
  sub: string;
  series: string;
  desc: string;
  wordCount: string;
  date: string;
  href: string;
  hrefAlt?: { label: string; url: string };
  isNew?: boolean;
  tags: string[];
}

const papers: ResearchPaper[] = [
  {
    title: "2027 之後，我們要為自己留下什麼",
    sub: "就算 AI 做得比我們好，我們還是要留存這樣的東西",
    series: "研究專刊系列第 5 本",
    desc: "2026 年 AI 證了黎曼猜想、找出密碼學弱點。2027 年會決定人類與 AI 的關係走向對立、互補或並存。本書從今年四座被敲出裂縫的牆談起，回到管理現場：哪些事交給 AI 做到八十分就好，哪些事非人不可。",
    wordCount: "4,000 字",
    date: "2026.12",
    href: "/research/what-to-keep-after-2027/",
    isNew: true,
    tags: ["AI 趨勢", "2027", "奇點", "人性", "管理"],
  },
  {
    title: "人類與 AI 的授權悖論",
    sub: "你交給 AI 的工作越長，你越驗不動它",
    series: "研究專刊系列第 4 本",
    desc: "AI 能完成的任務長度約每七個月翻一倍，人的審核能力卻沒有對應的變化。本書用 65 筆可查證來源，拆解授權悖論的三層結構：能力、類別、時間；整理審核失效的實驗數據（醫師、專利律師、審計師），並提出可直接操作的「授權四級」與三層審核框架。",
    wordCount: "10,500 字",
    date: "2026.10",
    href: "/research/authorization-paradox/",
    hrefAlt: { label: "⚡ 精華版（7 分鐘）", url: "/research/authorization-paradox/highlights/" },
    isNew: false,
    tags: ["授權悖論", "AI 治理", "審核機制", "代理 AI"],
  },
  {
    title: "心智頻寬詛咒",
    sub: "當管理層的大腦成為 AI 轉型最大的瓶頸",
    series: "研究專刊系列第 3 本",
    desc: "AI 輸出速度超越人類判斷速度、恐懼稅吃掉心智頻寬、判斷力正在萎縮——三股力量疊加，形成「心智頻寬詛咒」。本書提出水庫模型解釋頻寬的消耗機制，分析 AI 時代三個老問題的新面目（基本歸因謬誤、恐懼稅、管理真空），並給出三個可行方向。",
    wordCount: "12,000 字",
    date: "2026.09",
    href: "/research/mental-bandwidth-curse/",
    hrefAlt: { label: "⚡ 精華版（7 分鐘）", url: "/research/mental-bandwidth-curse/highlights/" },
    isNew: false,
    tags: ["心智頻寬", "決策疲勞", "管理真空", "認知科學"],
  },
  {
    title: "AI Agent 績效管理",
    sub: "McKinsey 給 2026 年 HR 的 5 個訊號",
    series: "研究專刊系列第 2 本",
    desc: "McKinsey 在 2026 年 8 月發表《Your AI Agents Need Performance Management Too》訪談。本書從該訪談萃出 5 個關鍵訊號——CHRO → Chief Performance Officer、AI Agent 的績效管理、業務主管才是 Agent 主人、People Technologists 新物種、HR 須理解 Agent——並與既有框架（恐懼稅、HR 五層模型、Pilot Trap）碰撞，給出落地路徑。",
    wordCount: "8,500 字",
    date: "2026.08",
    href: "/research/ai-agent-performance-management/",
    isNew: true,
    tags: ["AI Agent", "McKinsey", "HR 轉型", "績效管理"],
  },
  {
    title: "任務變形蟲",
    sub: "重新定義 AI 時代的工作單位",
    series: "研究專刊系列第 1 本",
    desc: "當 AI Agent 可以在一小時內完成人類三天的例行工作，組織設計的基本單位還是「職位」嗎？本書提出「任務變形蟲」框架：從職位本位轉向任務本位，讓工作像變形蟲一樣隨環境伸縮。含榕耀管顧 31 個 AI agent 的自身營運實證。",
    wordCount: "10,200 字",
    date: "2026.07",
    href: "/research/task-amoeba/",
    tags: ["組織設計", "任務本位", "AI Agent", "工作再定義"],
  },
];

export default function ResearchPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-hero text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 md:py-20">
          <span className="tag bg-white/15 text-white mb-4">研究專刊</span>
          <h1 className="heading-hero mt-4 mb-4">白皮書・研究專刊</h1>
          <p className="text-body-lg text-white/85 max-w-2xl">
            AI 時代的管理議題，每期一個深度主題。<br />
            從現象到機制到解方，全部免費閱讀。
          </p>
        </div>
      </section>

      {/* Papers List */}
      <section className="section">
        <div className="section-inner">
          <div className="space-y-8">
            {papers.map((paper, i) => (
              <article
                key={i}
                className="card p-6 md:p-8 relative overflow-hidden"
              >
                {paper.isNew && (
                  <span className="absolute top-0 right-0 bg-tertiary text-white text-[11px] font-bold px-3 py-1 rounded-bl-xl">
                    NEW
                  </span>
                )}
                <div className="text-[12px] text-tertiary font-semibold mb-2 tracking-wider">
                  {paper.series}
                </div>
                <h2 className="text-xl md:text-2xl font-bold text-dark mb-1">
                  {paper.title}
                </h2>
                <p className="text-text-secondary text-sm font-medium mb-3">
                  {paper.sub}
                </p>
                <p className="text-text-secondary text-body-sm mb-4 leading-relaxed">
                  {paper.desc}
                </p>
                <div className="flex flex-wrap gap-2 mb-5">
                  {paper.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-primary/5 text-primary/70"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-4 text-xs text-text-secondary">
                    <span>📄 {paper.wordCount}</span>
                    <span>📅 {paper.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {paper.hrefAlt && (
                      <Link
                        href={paper.hrefAlt.url}
                        className="text-xs font-medium text-text-secondary hover:text-primary border border-border rounded-full px-3 py-1.5 transition-colors"
                      >
                        {paper.hrefAlt.label}
                      </Link>
                    )}
                    <Link
                      href={paper.href}
                      className="btn-primary text-sm px-4 py-1.5"
                    >
                      閱讀全文 →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Series CTA */}
      <section className="bg-bg-alt py-16">
        <div className="max-w-[600px] mx-auto px-4 sm:px-6 text-center">
          <h2 className="heading-subsection mb-3">持續關注新專刊</h2>
          <p className="text-text-secondary text-body mb-6">
            研究專刊系列不定期推出。訂閱榕賀觀點電子報，第一時間收到新刊通知。
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/newsletter" className="btn-primary">
              📬 訂閱電子報
            </Link>
            <Link href="/about#contact" className="btn-secondary">
              預約諮詢
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}