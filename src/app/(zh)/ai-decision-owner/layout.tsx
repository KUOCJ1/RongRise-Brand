import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI 人事決策覆核人盤點｜榕耀管顧",
  description:
    "招募淘汰、考績、升遷、資遣——四類決策各三題，5 分鐘盤點出哪一格沒有人負責、哪一個覆核人其實不能說不，並產出一張可帶進會議室的覆核清單。",
  alternates: {
    canonical: "https://rong-rise.com/ai-decision-owner/",
  },
  openGraph: {
    title: "AI 人事決策覆核人盤點｜榕耀管顧",
    description:
      "勞動部 AI 勞權指引的核心是「人類參與」，但落地的地方在簽核欄。四類人事決策，盤點誰簽名、誰能說不、有沒有留理由。",
    url: "https://rong-rise.com/ai-decision-owner/",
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

export default function AIDecisionOwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
