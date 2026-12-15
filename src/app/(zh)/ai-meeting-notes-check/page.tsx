"use client";

import { useState, useCallback, useEffect, useId, useRef } from "react";
import Link from "next/link";
import {
  DIMENSIONS,
  MIN_CHARS,
  MAX_CHARS,
  evaluateMeetingNotes,
  type MeetingNotesResult,
  type DimensionStatus,
} from "@/lib/meeting-notes-check";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   人機協作會議紀錄品質檢查（微型工具，B5-6）
   問題：AI 進來開會之後，會議紀錄最常漏的不是結論，是四件事
   做法：貼上文字 → 純規則檢查四格（人／AI／失敗定義／核准權）→ 給分數與補法
   產出：一份可複製的檢查報告 + 四行可直接貼回紀錄的模板

   留資規則（與 ai-decision-owner 一致）：
   1. 顯示條件用獨立的 leadEmail 狀態
   2. 先交結果畫面，背景送 fetch，不 await 在切換之前
   3. fetch 包 AbortSignal.timeout(10000)，失敗靜默
   4. company 空著要送「未填寫」
   ============================================ */

type Step = "intro" | "form" | "result";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS_CHIP: Record<DimensionStatus, string> = {
  明確: "bg-green-500/20 text-green-300 border-green-500/30",
  模糊: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  缺: "bg-red-500/20 text-red-300 border-red-500/30",
  不適用: "bg-white/10 text-white/50 border-white/20",
};

const STATUS_BAR: Record<DimensionStatus, string> = {
  明確: "bg-green-400",
  模糊: "bg-yellow-400",
  缺: "bg-red-400",
  不適用: "bg-white/15",
};

const SAMPLE_GOOD = `2026-12-15 內容週會
出席：王小明、陳怡君、阿宏

決議：
1. 由陳怡君（行銷）負責整理 12 月客戶名單，12/18 前交出。
2. 由客服 agent 產出第一輪回覆草稿，範圍只到制式問答，不含退款承諾；由阿宏確認後發出。
3. 失敗定義：錯字超過 3 處，或逾 1 天未回，即算失敗，退回重做。
4. 核准權：對外貼文由王小明最後核准；折讓超過 5% 要業務主管同意。
`;

const SAMPLE_LOOSE = `12/15 開會，大家聊了 AI 怎麼幫忙寫貼文，聽起來還不錯，之後再看看。
阿宏說他會追一下進度。
核准權待確認。
`;

function StatusChip({ status }: { status: DimensionStatus }) {
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${STATUS_CHIP[status]}`}>
      {status}
    </span>
  );
}

function LevelBadge({ level }: { level: MeetingNotesResult["level"] }) {
  const styles: Record<MeetingNotesResult["level"], string> = {
    齊備: "bg-green-500/20 text-green-300 border-green-500/30",
    待補: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    有缺口: "bg-red-500/20 text-red-300 border-red-500/30",
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${styles[level]}`}>
      {level}
    </span>
  );
}

export default function AIMeetingNotesCheckPage() {
  const [step, setStep] = useState<Step>("intro");
  const [notes, setNotes] = useState("");
  const [aiInvolved, setAiInvolved] = useState(true);
  const [result, setResult] = useState<MeetingNotesResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState("人機協作會議紀錄品質檢查介紹");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);

  const baseId = useId();
  const introHeadingRef = useRef<HTMLHeadingElement>(null);
  const formHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const backToIntroRef = useRef(false);

  useEffect(() => {
    if (step === "form") formHeadingRef.current?.focus();
    if (step === "result") resultHeadingRef.current?.focus();
    if (step === "intro" && backToIntroRef.current) {
      backToIntroRef.current = false;
      introHeadingRef.current?.focus();
    }
  }, [step]);

  const runCheck = useCallback(() => {
    const res = evaluateMeetingNotes(notes, { aiInvolved });
    if (!res.ok) {
      const msg = res.tooShortMessage ?? "請貼上一段會議紀錄。";
      setFormError(msg);
      setAnnouncement(msg);
      return;
    }
    setFormError(null);
    setResult(res);
    setAnnouncement(`檢查結果：${res.headline}，${res.score} 分。`);
    setStep("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [notes, aiInvolved]);

  const restart = useCallback(() => {
    setResult(null);
    setLeadEmail(null);
    setLeadError(null);
    setName("");
    setEmail("");
    setCompany("");
    setLeadSubmitting(false);
    setCopied(false);
    setFormError(null);
    setNotes("");
    setAiInvolved(true);
    setAnnouncement("人機協作會議紀錄品質檢查介紹");
    backToIntroRef.current = true;
    setStep("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const clearInput = useCallback(() => {
    setNotes("");
    setFormError(null);
  }, []);

  const emailIsValid = EMAIL_RE.test(email.trim());

  const submitLead = useCallback(() => {
    if (!result || !emailIsValid || leadSubmitting) return;
    setLeadSubmitting(true);
    try {
      const pending = fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify(
          withUtmPayload({
            name: name.trim() || "會議紀錄檢查訪客",
            email: email.trim(),
            company: company.trim() || "未填寫",
            industry: "其他／綜合",
            ai_stage: "piloting",
            challenges: ["人機協作會議紀錄", result.level],
            message: `會議紀錄檢查 ${result.score}/100（${result.level}）；缺口：${
              result.dims
                .filter((d) => d.status === "缺" || d.status === "模糊")
                .map((d) => d.label)
                .join("、") || "無"
            }`,
            source: "ai-meeting-notes-check",
          })
        ),
      });
      setLeadError(null);
      pending
        .then((res) => {
          if (res.ok) {
            setLeadEmail(email.trim());
            setAnnouncement("已加入電子報名單");
          } else {
            setLeadError("送出失敗，請稍後再試，或直接預約免費諮詢。");
            setAnnouncement("表單送出失敗");
          }
        })
        .catch(() => {
          setLeadError("送出失敗，請檢查網路後再試，或直接預約免費諮詢。");
          setAnnouncement("表單送出失敗");
        })
        .finally(() => setLeadSubmitting(false));
    } catch {
      setLeadSubmitting(false);
      setLeadError("這個瀏覽器無法送出表單，請直接預約免費諮詢。");
      setAnnouncement("表單送出失敗");
    }
  }, [result, emailIsValid, leadSubmitting, name, email, company]);

  const copyReport = async () => {
    if (!result) return;
    const text = result.report;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setAnnouncement("已複製檢查報告");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        const ok = document.execCommand("copy");
        setCopied(ok);
        setAnnouncement(ok ? "已複製檢查報告" : "複製失敗，請手動選取報告文字");
      } catch {
        setCopied(false);
        setAnnouncement("複製失敗，請手動選取報告文字");
      }
      document.body.removeChild(ta);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-night via-primary to-night text-white">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <section className="max-w-[880px] mx-auto px-4 sm:px-6 py-14 md:py-20">
        {step === "intro" && (
          <div>
            <span className="inline-block text-xs font-bold tracking-[0.2em] text-gold border border-gold/60 rounded-full px-3 py-1 mb-6">
              30 秒 · 貼上一段文字
            </span>
            <h1
              ref={introHeadingRef}
              tabIndex={-1}
              className="text-3xl md:text-4xl font-bold leading-tight mb-5 outline-none"
            >
              這份會議紀錄，
              <br className="hidden md:block" />
              該寫的四件事寫到了嗎？
            </h1>
            <p className="text-white/75 leading-relaxed mb-4">
              AI 進來開會之後，會議紀錄最常漏的不是結論，是四件事：人做什麼、AI 做什麼、失敗定義、核准權。
              這幾格沒寫，決議就沒有凍結，會後自然會出現不只一種版本。
            </p>
            <p className="text-white/60 leading-relaxed mb-4">
              這場會議沒有人機協作的話，在表單勾選「這場沒有人機協作」，AI 那格會標成「不適用」，只算其他三格。
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              把會議紀錄貼進來，規則引擎會逐句檢查，指出缺哪一格、該補哪一句，最後給一份可以複製的檢查報告。
              文字只留在你的瀏覽器，不會上傳。
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {DIMENSIONS.map((d) => (
                <div key={d.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="font-semibold mb-1">{d.label}</div>
                  <p className="text-sm text-white/60 leading-relaxed">{d.question}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setStep("form");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg hover:bg-amber transition"
            >
              貼上會議紀錄
            </button>
            <p className="text-xs text-white/40 mt-4">
              規則只檢查文字裡有沒有寫到，不懂語意；否定句會特別挑出來。不收集你貼的內容。
            </p>
          </div>
        )}

        {step === "form" && (
          <div>
            <h1 ref={formHeadingRef} tabIndex={-1} className="text-2xl md:text-3xl font-bold mb-2 outline-none">
              貼上會議紀錄
            </h1>
            <p className="text-white/60 mb-6">
              整份貼進來，不用整理格式；行首的編號與項目符號會自動忽略。
            </p>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <label
                htmlFor={`${baseId}-notes`}
                className="block text-sm font-semibold text-white/80 mb-2"
              >
                會議紀錄內容
              </label>
              <textarea
                id={`${baseId}-notes`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={MAX_CHARS}
                rows={12}
                aria-invalid={formError ? true : undefined}
                aria-describedby={formError ? `${baseId}-notes-error` : undefined}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm leading-relaxed focus:outline-none focus:border-gold"
                placeholder="把會議紀錄貼在這裡，例如：由陳怡君負責整理名單，12/18 前交出……"
              />
              <p className="text-xs text-white/40 mt-2">
                {notes.trim().length} 字（至少 {MIN_CHARS} 字、上限 {MAX_CHARS.toLocaleString()} 字）
              </p>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  setNotes(SAMPLE_GOOD);
                  setFormError(null);
                }}
                className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 hover:border-white/40 transition text-xs font-semibold"
              >
                載入示範：四項都寫到
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotes(SAMPLE_LOOSE);
                  setFormError(null);
                }}
                className="px-4 py-2 rounded-lg bg-white/10 border border-white/20 hover:border-white/40 transition text-xs font-semibold"
              >
                載入示範：只寫了大概
              </button>
            </div>

            <label className="mt-6 flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={aiInvolved}
                onChange={(e) => setAiInvolved(e.target.checked)}
                className="mt-1 accent-gold"
              />
              <span className="text-sm text-white/80 leading-relaxed">
                這場會議有人機協作（AI 或 agent 有產出，不只是討論 AI）
                <span className="block text-xs text-white/45 mt-1">
                  沒有的話，AI 那格會標「不適用」，不扣分。
                </span>
              </span>
            </label>

            {formError && (
              <p role="alert" id={`${baseId}-notes-error`} className="text-sm text-red-300 mt-4">
                {formError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <button
                type="button"
                onClick={runCheck}
                disabled={notes.trim().length === 0}
                className="flex-1 px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg hover:bg-amber transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                檢查這份紀錄
              </button>
              <button
                type="button"
                onClick={clearInput}
                className="px-6 py-4 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                清空
              </button>
            </div>
          </div>
        )}

        {step === "result" && result && (
          <div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8 mb-6">
              <div className="flex items-center gap-3 mb-3">
                <LevelBadge level={result.level} />
                <span className="text-sm text-white/60">
                  {result.score}/100 · 每格 0–2 點，得 {result.earned}/{result.possible} 點
                </span>
              </div>
              <h1 ref={resultHeadingRef} tabIndex={-1} className="text-2xl md:text-3xl font-bold mb-2 outline-none">{result.headline}</h1>
              <p className="text-white/70 leading-relaxed">{result.summary}</p>

              <div
                className="mt-5 flex gap-1.5"
                role="img"
                aria-label={`${result.dims.filter((d) => d.status !== "不適用").length} 格狀態：${result.dims
                  .filter((d) => d.status !== "不適用")
                  .map((d) => `${d.label}${d.status}`)
                  .join("、")}`}
              >
                {result.dims
                  .filter((d) => d.status !== "不適用")
                  .map((d) => (
                    <div
                      key={d.key}
                      className={`h-2.5 flex-1 rounded-full ${STATUS_BAR[d.status]}`}
                    />
                  ))}
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {result.dims.map((d) => (
                <div key={d.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-bold">{d.label}</h2>
                    <StatusChip status={d.status} />
                  </div>
                  <p className="text-xs text-white/45 mt-1">{d.question}</p>

                  {d.evidence && (
                    <p className="mt-2 text-sm text-white/70 leading-relaxed">
                      <span className="text-white/40">證據：</span>「{d.evidence}」
                    </p>
                  )}
                  {d.negatedEvidence && (
                    <p className="mt-1 text-sm text-yellow-300/80 leading-relaxed">
                      <span className="text-white/40">但這句是未定案：</span>「{d.negatedEvidence}」
                    </p>
                  )}
                  {d.status === "缺" && !d.negatedEvidence && (
                    <p className="mt-2 text-sm text-white/55 leading-relaxed">
                      這份紀錄裡找不到對應的字句。
                    </p>
                  )}
                  {d.status === "不適用" ? (
                    <p className="mt-2 text-sm text-white/55 leading-relaxed">
                      這場沒有人機協作，不列入計分。
                    </p>
                  ) : (
                    d.status !== "明確" && (
                      <div className="mt-2 text-sm text-white/70 leading-relaxed space-y-1">
                        <p>
                          <span className="text-white/40">怎麼補：</span>
                          {d.howToFix}
                        </p>
                        <p>
                          <span className="text-white/40">例句：</span>
                          {d.example}
                        </p>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>

            {result.fixFirst.length > 0 && (
              <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
                <h2 className="font-bold mb-3">先補這幾格</h2>
                <ol className="space-y-2">
                  {result.fixFirst.map((key, i) => {
                    const d = result.dims.find((x) => x.key === key)!;
                    return (
                      <li key={key} className="text-sm text-white/75 leading-relaxed">
                        {i + 1}. <span className="font-semibold text-white">{d.label}</span>
                        ——{d.howToFix}
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="font-bold mb-1">紀錄基本盤（不計分）</h2>
              <p className="text-xs text-white/45 mb-3">
                上面那幾格之外，一份能用的會議紀錄通常還有這四樣。
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {result.basics.map((b) => (
                  <div key={b.key} className="flex items-start gap-2 text-sm">
                    <span className={b.passed ? "text-green-300" : "text-red-300"}>
                      {b.passed ? "✓" : "✗"}
                    </span>
                    <span className="text-white/75">
                      {b.label}
                      {!b.passed && (
                        <span className="block text-xs text-white/45 mt-0.5">{b.hint}</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                type="button"
                onClick={copyReport}
                className="px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition font-semibold"
              >
                {copied ? "已複製檢查報告" : `複製檢查報告（含${result.aiInvolved ? "四" : "三"}行模板）`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnnouncement("回到編輯會議紀錄");
                  setStep("form");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                改一段再檢查
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重新開始
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">把這份檢查留一份給自己</h2>
              <p className="text-sm text-white/55 mb-4">
                報告用上面的複製按鈕就能存下來。想收到下一次同類工具與每週的電子報，留下 email 就好。
              </p>
              {leadEmail === null ? (
                <div className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor={`${baseId}-name`} className="block text-xs text-white/60 mb-1">
                        姓名（選填）
                      </label>
                      <input
                        id={`${baseId}-name`}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                        placeholder="怎麼稱呼你"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-company`} className="block text-xs text-white/60 mb-1">
                        公司（選填）
                      </label>
                      <input
                        id={`${baseId}-company`}
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                        placeholder="公司名稱"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor={`${baseId}-email`} className="block text-xs text-white/60 mb-1">
                      Email
                    </label>
                    <input
                      id={`${baseId}-email`}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                      placeholder="you@company.com"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={submitLead}
                    disabled={!emailIsValid || leadSubmitting}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gold text-night font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-amber transition"
                  >
                    {leadSubmitting ? "送出中⋯" : "訂閱電子報"}
                  </button>
                  {leadError && (
                    <p role="alert" className="text-sm text-red-300">
                      {leadError}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-green-300">
                  已加入名單（{leadEmail}）。報告本身請用上面的複製按鈕保存。
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-bold mb-3">下一步</h2>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <Link
                  href="/ai-decision-owner"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  AI 人事決策覆核人盤點：四類決策各三題
                </Link>
                <Link
                  href="/ai-agent-performance-card"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  AI 員工績效檢核卡：六項檢核、四種判定
                </Link>
                <Link
                  href="/about/#contact"
                  className="px-5 py-3 rounded-xl bg-gold text-night hover:bg-amber transition text-sm font-bold"
                >
                  預約免費諮詢
                </Link>
              </div>
            </div>

            <p className="text-xs text-white/40 mt-6 leading-relaxed">
              這個工具用關鍵字與句型規則檢查「有沒有寫到」，不判斷內容對不對；否定句、反問句或特殊寫法可能誤判，
              請把證據句再讀一次。規則以繁體中文常見句型為主，英文紀錄可能抓不到。貼上的文字只在你的瀏覽器處理，不會上傳。
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
