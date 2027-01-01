import { MetadataRoute } from "next";
import articlesData from "@/data/articles.json";
import newsletters from "@/data/newsletters.json";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://rong-rise.com";

  // Static pages
  // 2027-01-01：這裡不放 lastModified。原本每頁寫 new Date() → 每次部署 49 頁的
  // lastmod 都變成當天，Google 會判定 lastmod 不可信而整份 sitemap 一起忽略，
  // 連帶吃掉新文章的 fresh 訊號。沒有真實內容日期就不寫，讓 Google 用爬取時間。
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/services`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/knowledge`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/courses`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/videos`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/news`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/newsletter`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/downloads`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/assistant`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/tools`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/roi-calculator`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/amoeba-scan`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/pilot-trap-scan`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/pilot-trap-workshop`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/trend-radar`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/content-ops`,
      changeFrequency: "daily",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-roadmap`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-hr-assessment`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-skill-path`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-governance`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ai-governance-scan`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-investment-split`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/esg-assessment`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/events/draco-ai-training-2026-11`,
      lastModified: new Date("2026-11-22"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/events/hr-ai-agent-forum-20260920`,
      lastModified: new Date("2026-09-20"),
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/course-fit`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/course-path`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/case-notes`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-faq`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ai-employee-diagnosis`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/human-ai-alignment`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-authorization-level`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-offline-experiment`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-decision-owner`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-agent-performance-card`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-meeting-notes-check`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-agent-jd`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-labor-rights-check`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/ai-span-inversion`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/research`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/whitepaper/second-brain`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/en`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/en/about`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/services`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/knowledge`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/contact`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/courses`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/downloads`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/esg-assessment`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/en/news`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  // 獨立手寫頁（不進 articles.json 的知識庫頁，例：小賀週記）
  // ⚠️ 新增這類頁面時要補這裡，否則頁面 200 但 sitemap 少一筆
  const independentPages: MetadataRoute.Sitemap = (
    [
      { slug: "xiaoha-weekly-vol1", date: "2026-06-13" },
      { slug: "xiaoha-weekly-vol2", date: "2026-09-24" },
      { slug: "xiaoha-weekly-vol3", date: "2026-10-15" },
      { slug: "camino-operation-backstage", date: "2026-10-25" },
      // camino-operation-poc 已納入 articles.json，由 articlePages 產生，避免 sitemap 重複
      { slug: "human-absent-13-days", date: "2026-10-27" },
    ] as { slug: string; date: string }[]
  ).map((p) => ({
    url: `${baseUrl}/knowledge/${p.slug}`,
    lastModified: new Date(p.date),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Knowledge articles
  const articlePages: MetadataRoute.Sitemap = (articlesData as { slug: string; date: string }[]).map(
    (article) => ({
      url: `${baseUrl}/knowledge/${article.slug}`,
      lastModified: new Date(article.date),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })
  );

  // Newsletter issues
  const newsletterPages: MetadataRoute.Sitemap = (newsletters.newsletters as { slug: string; date: string }[]).map(
    (nl) => ({
      url: `${baseUrl}/newsletter/${nl.slug}`,
      lastModified: new Date(nl.date),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })
  );

  // 研究專刊（public/research/<slug>/ 靜態 HTML，不在 app router 內，要手動列）
  // highlights 只在該專刊真的有精華版時才列入（否則 sitemap 會出現 404）
  const researchPages: MetadataRoute.Sitemap = (
    [
      { slug: "what-to-keep-after-2027", date: "2026-12-27", highlights: false },
      { slug: "authorization-paradox", date: "2026-10-20", highlights: true },
      { slug: "mental-bandwidth-curse", date: "2026-09-07", highlights: true },
      { slug: "ai-agent-performance-management", date: "2026-08-15", highlights: false },
      { slug: "task-amoeba", date: "2026-07-10", highlights: false },
    ] as { slug: string; date: string; highlights: boolean }[]
  ).flatMap((p) => [
    {
      url: `${baseUrl}/research/${p.slug}/`,
      lastModified: new Date(p.date),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    ...(p.highlights
      ? [
          {
            url: `${baseUrl}/research/${p.slug}/highlights/`,
            lastModified: new Date(p.date),
            changeFrequency: "monthly" as const,
            priority: 0.6,
          },
        ]
      : []),
  ]);

  // 2026-11-09：next.config 設 trailingSlash: true，頁面 canonical 一律帶結尾斜線。
  // sitemap 若送不帶斜線的網址，Google 會判成「替代頁面（有標準標記）」，
  // GSC 的 sitemap 索引數因此顯示 0、73 頁被標成 alternate。統一把 url 補成 canonical 形式。
  const canonical = (entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap =>
    entries.map((e) => ({ ...e, url: e.url.endsWith("/") ? e.url : `${e.url}/` }));

  return canonical([
    ...staticPages,
    ...independentPages,
    ...articlePages,
    ...newsletterPages,
    ...researchPages,
  ]);
}
