import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "管理幅度反轉配置器｜榕耀管顧",
  description:
    "導 AI 之後編制該怎麼擺？輸入團隊人數、主管數、每位同仁平均帶幾個 AI 員工與產出折算率，算出反轉後的有效管理幅度、三個情境的編制帳（不增員／同工作量／工作量變 2 倍），以及要先過的三條提示線。情境推估，不是實測。",
  alternates: {
    canonical: "https://rong-rise.com/ai-span-inversion/",
  },
  openGraph: {
    title: "管理幅度反轉配置器｜榕耀管顧",
    description:
      "傳統的管理幅度是「一位主管直屬幾個人」；AI 員工進來之後，每個同仁都在帶兵。填五個數字，看反轉後的組織形狀與有效管理幅度。",
    url: "https://rong-rise.com/ai-span-inversion/",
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

export default function AiSpanInversionLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
