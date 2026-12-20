/* ============================================
   舊 AI 成熟度評估頁（已改版）
   永久導向 https://assess.rong-rise.com/ai-check
   帶入站時若已有 utm_* / ref，改用進站的那組
   ============================================ */

const TARGET_URL =
  "https://assess.rong-rise.com/ai-check?utm_source=website&utm_medium=website&utm_campaign=ai_check_2026h1&ref=ai-assessment-redirect";

export default function AiAssessmentRedirectPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-bg-primary px-6 text-center">
      <meta httpEquiv="refresh" content={`0; url=${TARGET_URL}`} />
      <div>
        <h1 className="text-2xl font-bold text-text-primary mb-4">這個頁面已經改版</h1>
        <p className="text-text-secondary mb-6">
          正在帶你前往免費 AI 成熟度量表；如果沒有自動跳轉，請點下面的按鈕。
        </p>
        <a
          href={TARGET_URL}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-semibold no-underline"
        >
          前往免費 AI 成熟度量表
        </a>
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html:
            `(function(){var t=${JSON.stringify(TARGET_URL)};try{` +
            `var u=new URL(t);var i=new URLSearchParams(window.location.search);` +
            `["utm_source","utm_medium","utm_campaign","utm_content","utm_term","ref"].forEach(function(k){var v=i.get(k);if(v)u.searchParams.set(k,v);});` +
            `window.location.replace(u.toString());}catch(e){window.location.replace(t);}})();`,
        }}
      />
    </main>
  );
}
