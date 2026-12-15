import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI 員工績效檢核卡｜榕耀管顧",
  description:
    "AI agent 的績效誰打？六項檢核——失敗定義、檢查紀錄、覆核人、版本紀錄、修正紀錄、使用量——5 分鐘判定這一支 AI 員工要擴大、修、刪，還是先補紀錄，並產出一張可帶進評核會議的檢核卡。",
  alternates: {
    canonical: "https://rong-rise.com/ai-agent-performance-card/",
  },
  openGraph: {
    title: "AI 員工績效檢核卡｜榕耀管顧",
    description:
      "好的擴大、壞的修、修不好的刪。先問有沒有紀錄可以評，再問六項結構，最後給四種判定與一張可複製的檢核卡。",
    url: "https://rong-rise.com/ai-agent-performance-card/",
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

export default function AIAgentPerformanceCardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
