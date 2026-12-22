import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI 員工職務說明書產生器｜榕耀管顧",
  description:
    "開 AI 員工像在開缺，先有職務說明書。填入任務邊界、接觸資料、對外影響與授權，產出一份可貼進 SOP 的 AI 員工 JD：任務邊界、失敗定義、核准權、覆核人、退場條件，並對齊 AI 員工績效檢核卡的六個入職欄位。",
  alternates: {
    canonical: "https://rong-rise.com/ai-agent-jd/",
  },
  openGraph: {
    title: "AI 員工職務說明書產生器｜榕耀管顧",
    description:
      "五階生命週期第一階：招募。5 分鐘產出一份可貼進 SOP 的 AI 員工 JD，附授權上限提醒與入職六欄對照表。",
    url: "https://rong-rise.com/ai-agent-jd/",
    type: "website",
    images: [
      {
        url: "https://rong-rise.com/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "榕耀管顧 RongRise Consulting",
      },
    ],
  },
};

export default function AIAgentJdLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
