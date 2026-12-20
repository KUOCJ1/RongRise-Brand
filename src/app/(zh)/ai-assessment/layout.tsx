import type { Metadata } from "next";

const TARGET_URL =
  "https://assess.rong-rise.com/ai-check?utm_source=website&utm_medium=website&utm_campaign=ai_check_2026h1&ref=ai-assessment-redirect";

export const metadata: Metadata = {
  title: "免費 AI 成熟度量表｜榕耀管顧 RongRise",
  description: "AI 成熟度評估已改版，請前往免費 AI 成熟度量表作答。",
  alternates: {
    canonical: TARGET_URL,
  },
  robots: {
    index: false,
    follow: true,
  },
  openGraph: {
    title: "免費 AI 成熟度量表｜榕耀管顧",
    description: "AI 成熟度評估已改版，請前往免費 AI 成熟度量表作答。",
    url: TARGET_URL,
    type: "website",
    images: [{ url: "https://rong-rise.com/images/og-image.jpg", width: 1200, height: 630, alt: "榕耀管顧 RongRise Consulting" }],
  },
};

export default function AiAssessmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
