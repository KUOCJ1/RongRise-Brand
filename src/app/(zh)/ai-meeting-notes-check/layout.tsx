import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "人機協作會議紀錄品質檢查｜榕耀管顧",
  description:
    "貼上一段會議紀錄，30 秒檢查人機協作四個要素：人做什麼、AI 做什麼、失敗定義、核准權。缺哪一格、怎麼補，附一份可直接複製的補完清單與模板（可勾選沒有人機協作，AI 那格就不計分）。",
  alternates: {
    canonical: "https://rong-rise.com/ai-meeting-notes-check/",
  },
  openGraph: {
    title: "人機協作會議紀錄品質檢查｜榕耀管顧",
    description:
      "會議紀錄的用途是把決定凍結成四件事：人做什麼、AI 做什麼、失敗定義、核准權。貼上文字，立刻看出缺哪一格。",
    url: "https://rong-rise.com/ai-meeting-notes-check/",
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

export default function AIMeetingNotesCheckLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
