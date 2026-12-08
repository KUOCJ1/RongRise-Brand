import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI 課程學習路徑推薦｜結合診斷結果推薦初階/進階班｜榕耀管顧",
  description:
    "結合課程適配度與 AI 員工管理學五階診斷結果，4 分鐘推薦你該從初階班還是進階班開始，並產出課前預習清單。",
  alternates: {
    canonical: "https://rong-rise.com/course-path",
  },
  openGraph: {
    title: "AI 課程學習路徑推薦｜榕耀管顧",
    description: "結合診斷結果，4 分鐘推薦你該從初階班還是進階班開始。",
    url: "https://rong-rise.com/course-path",
    type: "website",
    images: [{ url: "https://rong-rise.com/images/og-image.jpg", width: 1200, height: 630, alt: "榕耀管顧 RongRise Consulting" }],
  },
};

export default function CoursePathLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
