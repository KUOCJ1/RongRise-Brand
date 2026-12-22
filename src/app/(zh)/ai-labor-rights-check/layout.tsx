import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI 勞權指引自檢表｜榕耀管顧",
  description:
    "勞動部 2026-12-15《雇主運用人工智慧之勞動權益保障指引》五問自檢：哪些人事決策用到 AI、誰是最終決定者、有沒有告知、有疑義時誰重審、紀錄存哪裡。不給分數，只回你到位／半套／缺，外加一句可直接貼進 SOP 的話。",
  alternates: {
    canonical: "https://rong-rise.com/ai-labor-rights-check/",
  },
  openGraph: {
    title: "AI 勞權指引自檢表｜榕耀管顧",
    description:
      "指引沒有罰則，真正決定它有沒有用的是公司裡那幾格有沒有寫上人名。3 分鐘五問自檢，產出一張可複製的待辦清單。",
    url: "https://rong-rise.com/ai-labor-rights-check/",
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

export default function AiLaborRightsCheckLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
