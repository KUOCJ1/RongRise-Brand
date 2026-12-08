"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import {
  DEFAULT_COURSES,
  QUICK_QUESTIONS,
  evaluatePath,
  fetchCourseInfos,
  parseImportedCodes,
  pathReportText,
  encodePathSource,
  type QuickInput,
  type PathResult,
  type PathMode,
  type CourseInfo,
  type CourseLevel,
} from "@/lib/course-path";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   課程學習路徑推薦器（Course Path Recommender）
   三步驟：介紹 → 選擇模式 → 快速評估/匯入分數碼 → 結果
   2026-11-24 小賀開發（B5-4 微型工具）

   服務對象：Agentic AI for HR 公開班報名者
   使用方式：
   - 快速版：7 題得到班級推薦
   - 匯入版：貼上 course-fit / ai-employee-diagnosis 分數碼，結合判斷
   ============================================ */

type Step = "intro" | "mode" | "quick" | "import" | "result";
type LeadStatus = "idle" | "loading" | "success" | "error";

const INITIAL_QUICK: QuickInput = {
  role: "hr",
  experience: "tool_user",
  hasTask: "partial",
  hasData: "partial",
  hasSupport: "partial",
  governance: "partial",
  commitment: "full",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function CoursePathPage() {
  const [step, setStep] = useState<Step>("intro");
  const [mode, setMode] = useState<PathMode | null>(null);
  const [courses, setCourses] = useState<Record<CourseLevel, CourseInfo>>(DEFAULT_COURSES);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [quickInput, setQuickInput] = useState<QuickInput>(INITIAL_QUICK);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [result, setResult] = useState<PathResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [leadStatus, setLeadStatus] = useState<LeadStatus>("idle");
  const [leadError, setLeadError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // 初始化時抓取課程資訊（日期、報名狀態）
  useEffect(() => {
    fetchCourseInfos()
      .then((c) => setCourses(c))
      .catch(() => null)
      .finally(() => setCoursesLoading(false));
  }, []);

  const setField = useCallback(<K extends keyof QuickInput>(key: K, value: QuickInput[K]) => {
    setQuickInput((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleQuickSubmit = useCallback(() => {
    setLoading(true);
    setImportError(null);
    try {
      const r = evaluatePath({ quick: quickInput, courses });
      setResult(r);
      setStep("result");
    } finally {
      setLoading(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [quickInput, courses]);

  const handleImportSubmit = useCallback(() => {
    setLoading(true);
    setImportError(null);
    try {
      const imported = parseImportedCodes(importText);
      if (!imported.courseFitCode) {
        setImportError("請貼上有效的 course-fit 分數碼（以 cf1 開頭）；AI 員工管理學五階分數碼為選填。");
        return;
      }
      const r = evaluatePath({ imported, courses });
      setResult(r);
      setStep("result");
    } catch {
      setImportError("分數碼無法解析，請確認從結果頁複製的是完整分數碼（cf1 開頭為課程適配度、ae1 開頭為五階診斷），再貼一次。");
    } finally {
      setLoading(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [importText, courses]);

  const copyReport = useCallback(async () => {
    if (!result) return;
    const text = pathReportText(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); setCopied(true); } catch {}
      document.body.removeChild(ta);
    }
    setTimeout(() => setCopied(false), 2500);
  }, [result]);

  const copySourceCodes = useCallback(async () => {
    if (!result) return;
    const parsed = parseImportedCodes(importText);
    const textToCopy = encodePathSource(parsed) || "無可複製的分數碼";
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCodeCopied(true);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = textToCopy;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); setCodeCopied(true); } catch {}
      document.body.removeChild(ta);
    }
    setTimeout(() => setCodeCopied(false), 2500);
  }, [result, importText]);

  const emailIsValid = EMAIL_RE.test(email.trim());

  const submitLead = useCallback(async () => {
    if (!emailIsValid) return;
    setLeadStatus("loading");
    setLeadError(null);
    setSuccessMessage(null);

    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const controller = new AbortController();
      timer = setTimeout(() => controller.abort(), 10000);
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(withUtmPayload({
          name: name.trim() || "課程路徑推薦訪客",
          email: email.trim(),
          source: "course-path",
          message: result ? `來自課程學習路徑推薦器（建議 ${result.title}）` : "來自課程學習路徑推薦器",
        })),
      });
      if (timer) clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLeadStatus("error");
        setLeadError(data.userMessage || "送出失敗，請確認 Email 格式後再試");
        return;
      }
      setLeadStatus("success");
      setSuccessMessage(data.message || null);
    } catch (err) {
      if (timer) clearTimeout(timer);
      setLeadStatus("error");
      setLeadError(err instanceof Error && err.name === "AbortError" ? "連線超時，請檢查網路後再試" : "送出時發生錯誤，請稍後再試");
    }
  }, [emailIsValid, name, email, result]);

  const importedSummary = useMemo(() => {
    if (step !== "result" || !result) return null;
    return {
      hasCF: result.sources.some((s) => s.includes("課程適配度")),
      hasDiag: result.sources.some((s) => s.includes("五階")),
    };
  }, [result, step]);

  return (
    <div className="min-h-[70vh] bg-gradient-to-b from-primary via-primary to-night text-white">
      <div className="max-w-4xl mx-auto px-4 py-12 md:py-16">
        {/* ===== STEP 1: INTRO ===== */}
        {step === "intro" && (
          <div className="text-center">
            <div className="inline-flex items-center gap-2 bg-secondary/20 border border-accent/30 rounded-full px-4 py-1.5 mb-6">
              <span className="text-sm text-accent font-semibold">Agentic AI for HR · 課程學習路徑</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-black leading-tight mb-6">
              不知道該報哪班？
              <br />
              <span className="text-gold">把兩個診斷結果</span>給我
            </h1>
            <p className="text-white/70 text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
              結合「課程適配度自評」與「AI 員工管理學五階自評」，
              四分鐘推薦你該從初階班還是進階班開始，並產出課前預習清單。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto mb-10">
              {[
                { icon: "📝", label: "7 題快速評估" },
                { icon: "🔗", label: "匯入診斷分數碼" },
                { icon: "📖", label: "課前預習清單" },
              ].map((f) => (
                <div key={f.label} className="bg-white/5 border border-white/10 rounded-2xl p-5">
                  <div className="text-2xl mb-1">{f.icon}</div>
                  <div className="text-sm text-white/70">{f.label}</div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setStep("mode")}
              className="bg-gold hover:bg-amber text-white font-bold px-10 py-4 rounded-full text-lg transition-colors shadow-lg"
            >
              開始推薦 →
            </button>
            <p className="text-white/40 text-xs mt-4">約 4 分鐘 · 不需留資即可看結果</p>
          </div>
        )}

        {/* ===== STEP 2: CHOOSE MODE ===== */}
        {step === "mode" && (
          <div className="max-w-2xl mx-auto text-center">
            <button
              onClick={() => setStep("intro")}
              className="text-sm text-white/60 hover:text-white mb-6 transition-colors block"
            >
              ← 返回介紹
            </button>
            <h2 className="text-2xl md:text-3xl font-black mb-4">選擇使用方式</h2>
            <p className="text-white/60 mb-8">你可以快速回答，或貼上已有的診斷分數碼。</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              <button
                onClick={() => { setMode("quick"); setStep("quick"); }}
                className={`p-6 rounded-2xl border text-left transition-all ${
                  mode === "quick"
                    ? "bg-secondary/30 border-accent"
                    : "bg-white/5 border-white/10 hover:border-secondary"
                }`}
              >
                <div className="text-3xl mb-3">📝</div>
                <div className="font-bold text-lg mb-2">快速版：7 題評估</div>
                <div className="text-white/60 text-sm">沒有分數碼沒關係，直接回答 7 個問題，立即得到建議。</div>
              </button>
              <button
                onClick={() => { setMode("import"); setStep("import"); }}
                className={`p-6 rounded-2xl border text-left transition-all ${
                  mode === "import"
                    ? "bg-secondary/30 border-accent"
                    : "bg-white/5 border-white/10 hover:border-secondary"
                }`}
              >
                <div className="text-3xl mb-3">🔗</div>
                <div className="font-bold text-lg mb-2">匯入版：貼上分數碼</div>
                <div className="text-white/60 text-sm">從 /course-fit 和 /ai-employee-diagnosis 結果頁複製分數碼，結合判讀。</div>
              </button>
            </div>
          </div>
        )}

        {/* ===== STEP 3A: QUICK QUIZ ===== */}
        {step === "quick" && (
          <div className="max-w-2xl mx-auto">
            <button
              onClick={() => setStep("mode")}
              className="text-sm text-white/60 hover:text-white mb-6 transition-colors block"
            >
              ← 返回選擇
            </button>
            <h2 className="text-2xl md:text-3xl font-black mb-2">快速 7 題，找到適合班級</h2>
            <p className="text-white/50 text-sm mb-8">誠實回答就好，系統會根據經驗、組織準備度與治理基礎給建議。</p>

            {QUICK_QUESTIONS.map((q) => (
              <div key={q.key} className="mb-8">
                <label className="block text-sm font-semibold text-accent mb-3">{q.label}</label>
                <div className="space-y-2">
                  {q.options.map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setField(q.key, opt.key as QuickInput[typeof q.key])}
                      className={`w-full text-sm px-4 py-3 rounded-lg border transition-all text-left ${
                        quickInput[q.key] === opt.key
                          ? "bg-secondary/30 border-accent text-white font-semibold"
                          : "bg-white/5 border-white/10 text-white/70 hover:border-secondary"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <button
              onClick={handleQuickSubmit}
              disabled={loading || coursesLoading}
              className="w-full bg-gold hover:bg-amber disabled:opacity-50 text-white font-bold text-lg px-8 py-4 rounded-full transition-colors shadow-lg"
            >
              {coursesLoading ? "載入課程資訊中…" : loading ? "計算中…" : "看推薦結果 →"}
            </button>
          </div>
        )}

        {/* ===== STEP 3B: IMPORT CODES ===== */}
        {step === "import" && (
          <div className="max-w-2xl mx-auto">
            <button
              onClick={() => setStep("mode")}
              className="text-sm text-white/60 hover:text-white mb-6 transition-colors block"
            >
              ← 返回選擇
            </button>
            <h2 className="text-2xl md:text-3xl font-black mb-2">貼上分數碼</h2>
            <p className="text-white/50 text-sm mb-6">
              從{" "}
              <a href="/course-fit" className="text-accent hover:text-sky-strong underline">
                課程適配度自評
              </a>{" "}
              和{" "}
              <a href="/ai-employee-diagnosis" className="text-accent hover:text-sky-strong underline">
                五階自評
              </a>{" "}
              的結果頁複製分數碼，貼在下方（可同時貼兩組）。
            </p>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-6">
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={`例如：\ncf1032221\nae1123451222555342`}
                rows={6}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-sm text-white placeholder-white/40 focus:outline-none focus:border-accent resize-none"
              />
              <p className="text-white/40 text-xs mt-3">
                支援同時貼兩組分數碼，每組一行；course-fit 分數碼必須，五階診斷分數碼選填。
              </p>
            </div>

            {importError && (
              <div className="bg-red-500/10 border border-red-400/30 text-red-200 rounded-xl px-4 py-3 text-sm mb-6" role="alert">
                {importError}
              </div>
            )}

            <button
              onClick={handleImportSubmit}
              disabled={loading || coursesLoading}
              className="w-full bg-gold hover:bg-amber disabled:opacity-50 text-white font-bold text-lg px-8 py-4 rounded-full transition-colors shadow-lg"
            >
              {coursesLoading ? "載入課程資訊中…" : loading ? "計算中…" : "看推薦結果 →"}
            </button>
          </div>
        )}

        {/* ===== STEP 4: RESULT ===== */}
        {step === "result" && result && (
          <div className="max-w-3xl mx-auto">
            {/* Headline */}
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 bg-secondary/20 border border-accent/30 rounded-full px-4 py-1.5 mb-6">
                <span className="text-sm text-accent font-semibold">課程學習路徑推薦完成</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-black mb-4">
                {result.level === "not_ready" ? (
                  <>
                    暫不推薦立即報名
                  </>
                ) : (
                  <>
                    建議你先上：
                    <br className="md:hidden" />
                    <span className="text-gold">{result.title}</span>
                  </>
                )}
              </h1>
              {result.level !== "not_ready" && !result.ended && result.dateLabel && (
                <p className="text-white/60 text-sm mb-2">開課日期：{result.dateLabel}</p>
              )}
              {result.level !== "not_ready" && result.ended && (
                <p className="text-white/60 text-sm mb-2">本梯次已結束，下一梯次日期待公告</p>
              )}
              {result.level !== "not_ready" && (
                <span className="inline-block text-xs bg-secondary/20 text-sky px-3 py-1 rounded-full mb-3">
                  {courses[result.level].statusLabel}
                </span>
              )}
              <div className="flex items-center justify-center gap-3 mb-4">
                <span className="text-4xl font-black text-accent">{result.readinessScore}</span>
                <span className="text-white/50 text-lg">/ 100</span>
              </div>
              <p className="text-white/70 max-w-2xl mx-auto leading-relaxed">{result.summary}</p>
            </div>

            {/* 匯入來源 */}
            {importedSummary && (importedSummary.hasCF || importedSummary.hasDiag) && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-8">
                <h2 className="text-sm font-bold text-white/80 mb-2">本次推薦參考了</h2>
                <div className="flex flex-wrap gap-2">
                  {importedSummary.hasCF && (
                    <span className="text-xs bg-accent/15 text-accent px-3 py-1 rounded-full">課程適配度自評</span>
                  )}
                  {importedSummary.hasDiag && (
                    <span className="text-xs bg-secondary/20 text-sky px-3 py-1 rounded-full">AI 員工管理學五階自評</span>
                  )}
                </div>
              </div>
            )}

            {/* 推薦理由 */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 mb-8">
              <h2 className="text-lg font-bold mb-3">為什麼這樣建議？</h2>
              <p className="text-white/80 text-sm leading-relaxed">{result.reason}</p>
            </div>

            {/* 分項分數 */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 mb-8">
              <h2 className="text-lg font-bold mb-5">你的準備度分佈</h2>
              <div className="space-y-4">
                {result.breakdown.map((b) => {
                  const pct = Math.round((b.score / b.max) * 100);
                  return (
                    <div key={b.label}>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-white/80">{b.label}</span>
                        <span className="text-white/50 text-xs">{b.score}/{b.max}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-accent rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-white/50 w-10 text-right">{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 預習清單 */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 mb-8">
              <h2 className="text-lg font-bold mb-4">課前預習 / 準備清單</h2>
              <ul className="space-y-3">
                {result.prep.map((p, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-white/80">
                    <span className={`shrink-0 mt-0.5 ${p.done ? "text-accent" : "text-white/30"}`}>
                      {p.done ? "✓" : "□"}
                    </span>
                    <span className={p.done ? "line-through text-white/40" : ""}>{p.text}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* CTA */}
            <div className="text-center space-y-4 mb-8">
              {result.level === "not_ready" || result.ended ? (
                <>
                  <p className="text-white/60 text-sm">
                    {result.ended
                      ? "本梯次已結束，留下資訊就能第一時間知道下一梯次開課。"
                      : "還沒準備好也沒關係。先預約一對一諮詢，我們協助你判斷最適合的時間點。"}
                  </p>
                  <a
                    href="/about/#contact"
                    className="inline-block bg-gold hover:bg-amber text-white font-bold px-8 py-3.5 rounded-full transition-colors"
                  >
                    預約免費諮詢 →
                  </a>
                </>
              ) : (
                <>
                  <p className="text-white/60 text-sm">
                    建議先查看課程詳情與報名資訊。如果還不確定，也可以預約諮詢討論。
                  </p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <a
                      href={result.cta.primary}
                      className="inline-block bg-gold hover:bg-amber text-white font-bold px-8 py-3.5 rounded-full transition-colors"
                    >
                      查看課程詳情 →
                    </a>
                    {result.cta.secondary && (
                      <a
                        href={result.cta.secondary}
                        className="inline-block bg-white/10 hover:bg-white/20 text-white font-semibold px-8 py-3.5 rounded-full transition-colors"
                      >
                        也看看另一班
                      </a>
                    )}
                    <a
                      href="/about/#contact"
                      className="text-accent hover:text-sky-strong font-semibold px-4 py-3 transition-colors"
                    >
                      預約諮詢 →
                    </a>
                  </div>
                </>
              )}
            </div>

            {/* 複製報告 / 分數碼 */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
              <button
                onClick={copyReport}
                className={`inline-flex items-center gap-2 text-sm font-bold px-6 py-3 rounded-full border transition-colors ${
                  copied
                    ? "bg-accent/20 border-accent text-accent"
                    : "bg-secondary/20 border-accent/50 text-accent hover:bg-secondary/40"
                }`}
              >
                {copied ? "✓ 已複製報告" : "📋 複製完整報告"}
              </button>
              {mode === "import" && (
                <button
                  onClick={copySourceCodes}
                  className={`inline-flex items-center gap-2 text-sm font-bold px-6 py-3 rounded-full border transition-colors ${
                    codeCopied
                      ? "bg-accent/20 border-accent text-accent"
                      : "bg-white/5 border-white/20 text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {codeCopied ? "✓ 已複製分數碼" : "📋 複製分數碼"}
                </button>
              )}
            </div>

            {/* 電子報留資 */}
            {leadStatus !== "success" ? (
              <div className="bg-gradient-to-br from-secondary/20 to-accent/10 border border-accent/30 rounded-2xl p-6 mb-8">
                <h2 className="text-lg font-bold mb-1">📬 訂閱榕賀觀點電子報</h2>
                <p className="text-white/60 text-sm mb-4 leading-relaxed">
                  每週兩封 AI 轉型觀察與實戰筆記。留下 Email 後，你會先收到一封確認信，點擊信中按鈕才算完成訂閱。
                </p>
                <div className="grid sm:grid-cols-2 gap-3 mb-4">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="姓名（選填）"
                    className="bg-white/10 border border-white/20 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-accent"
                    aria-label="姓名"
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (leadError) setLeadError(null);
                    }}
                    placeholder="Email（必填）"
                    className="bg-white/10 border border-white/20 rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-accent"
                    aria-label="Email"
                    aria-invalid={email && !emailIsValid ? "true" : "false"}
                  />
                </div>
                {email && !emailIsValid && (
                  <p className="text-red-300 text-xs mb-3" role="alert">請輸入有效的 Email 格式</p>
                )}
                <button
                  onClick={submitLead}
                  disabled={!emailIsValid || leadStatus === "loading"}
                  className="bg-gold hover:bg-amber disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-8 py-3 rounded-full transition-colors"
                >
                  {leadStatus === "loading" ? "送出中..." : "訂閱電子報 →"}
                </button>
                {leadStatus === "error" && leadError && (
                  <p className="text-red-300 text-sm mt-3" role="alert">{leadError}</p>
                )}
                <p className="text-white/30 text-xs mt-3">我們只寄有用的內容，隨時可退訂。不留 Email 也能看到完整結果。</p>
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-8" role="status">
                <p className="text-white/60 text-sm leading-relaxed">
                  {successMessage || `確認信已寄到 ${email}，請點擊信中按鈕完成訂閱。沒收到請查看垃圾信件匣。`}
                </p>
              </div>
            )}

            {/* Funnel CTA */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
              <h2 className="text-xl font-bold mb-2">推薦完之後，還想更深？</h2>
              <p className="text-white/60 text-sm mb-6 leading-relaxed">
                診斷工具讓你看見現況，顧問幫你把現況變成行動。
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href="/ai-employee-diagnosis"
                  className="bg-secondary hover:bg-secondary/80 text-white font-bold px-8 py-3 rounded-full transition-colors"
                >
                  AI 員工管理學五階自評 →
                </a>
                <a
                  href="/course-fit"
                  className="bg-white/10 hover:bg-white/20 text-white font-semibold px-8 py-3 rounded-full transition-colors"
                >
                  課程適配度自評 →
                </a>
                <a
                  href="/about/#contact"
                  className="text-gold hover:text-amber font-semibold px-4 py-3 transition-colors"
                >
                  預約免費諮詢 →
                </a>
              </div>
            </div>

            <div className="text-center mt-10">
              <button
                onClick={() => {
                  setStep("mode");
                  setResult(null);
                  setLeadStatus("idle");
                  setLeadError(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="text-white/60 hover:text-white text-sm font-semibold transition-colors"
              >
                ← 重新推薦
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
