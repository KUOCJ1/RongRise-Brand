"use client";

import { useState, useCallback, useId, useRef } from "react";
import Link from "next/link";
import {
  ITEMS,
  evaluateCheck,
  type CheckResult,
  type ItemKey,
  type Status,
} from "@/lib/ai-labor-rights-check";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   AI 勞權指引自檢表（微型工具）
   對照：勞動部《雇主運用人工智慧之勞動權益保障指引》2026-12-15
   做法：五問、不給分數；每題回「到位／半套／缺」＋要補的那一句
   產出：一張可複製的待辦清單（句子可直接貼進 SOP）

   留資規則（與 ai-agent-performance-card 一致）：
   1. 顯示條件用獨立的 leadEmail 狀態
   2. 先交結果畫面，背景送 fetch，不 await 在切換之前
   3. fetch 包 AbortSignal.timeout(10000)，失敗靜默
   4. company 空著要送「未填寫」
   ============================================ */

type Step = "intro" | "form" | "result";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StatusBadge({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    到位: "bg-green-500/20 text-green-300 border-green-500/30",
    半套: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    缺: "bg-red-500/20 text-red-300 border-red-500/30",
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${styles[status]}`}>
      {status}
    </span>
  );
}

function OptionGroup({
  idPrefix,
  legend,
  hint,
  options,
  value,
  onChange,
}: {
  idPrefix: string;
  legend: string;
  hint?: string;
  options: { value: number; label: string }[];
  value: number | null;
  onChange: (v: number) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold text-white/80 mb-2">{legend}</legend>
      {hint && <p className="text-xs text-white/45 mb-2 leading-relaxed">{hint}</p>}
      <div className="flex flex-col gap-2">
        {options.map((o) => {
          const id = `${idPrefix}-${o.value}`;
          const active = value === o.value;
          return (
            <label
              key={o.value}
              htmlFor={id}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border cursor-pointer transition ${
                active
                  ? "bg-accent/15 border-accent text-white"
                  : "bg-white/5 border-white/15 text-white/75 hover:border-white/30"
              }`}
            >
              <input
                id={id}
                type="radio"
                name={idPrefix}
                value={o.value}
                checked={active}
                onChange={() => onChange(o.value)}
                className="accent-gold"
              />
              <span className="text-sm leading-relaxed">{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function AiLaborRightsCheckPage() {
  const [step, setStep] = useState<Step>("intro");
  const [company, setCompany] = useState("");
  const [scene, setScene] = useState("");
  const [answers, setAnswers] = useState<Record<ItemKey, number | null>>({
    decisions: null,
    finalDecider: null,
    notice: null,
    recheck: null,
    records: null,
  });
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState<string>("AI 勞權指引自檢表介紹");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const leadAttempt = useRef(0);

  const baseId = useId();

  const answered = Object.values(answers).filter((v) => v !== null).length;
  const allAnswered = answered === ITEMS.length;

  const setAnswer = useCallback((key: ItemKey, v: number) => {
    setAnswers((prev) => ({ ...prev, [key]: v }));
  }, []);

  const calculate = useCallback(() => {
    if (!allAnswered) return;
    const res = evaluateCheck({
      company: company.trim(),
      scene: scene.trim(),
      answers: {
        decisions: (answers.decisions ?? 0) as 0 | 1 | 2,
        finalDecider: (answers.finalDecider ?? 0) as 0 | 1 | 2,
        notice: (answers.notice ?? 0) as 0 | 1 | 2,
        recheck: (answers.recheck ?? 0) as 0 | 1 | 2,
        records: (answers.records ?? 0) as 0 | 1 | 2,
      },
    });
    setResult(res);
    setAnnouncement(`自檢結果：到位 ${res.counts["到位"]}、半套 ${res.counts["半套"]}、缺 ${res.counts["缺"]}。`);
    setStep("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [allAnswered, company, scene, answers]);

  const restart = useCallback(() => {
    leadAttempt.current += 1;
    setResult(null);
    setLeadEmail(null);
    setLeadError(null);
    setName("");
    setEmail("");
    setLeadCompany("");
    setLeadSubmitting(false);
    setCopied(false);
    setAnswers({ decisions: null, finalDecider: null, notice: null, recheck: null, records: null });
    setAnnouncement("AI 勞權指引自檢表介紹");
    setStep("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const emailIsValid = EMAIL_RE.test(email.trim());

  const submitLead = useCallback(() => {
    if (!result || !emailIsValid || leadSubmitting) return;
    setLeadSubmitting(true);
    try {
      const attempt = leadAttempt.current;
      const pending = fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify(
          withUtmPayload({
            name: name.trim() || "AI 勞權自檢訪客",
            email: email.trim(),
            company: leadCompany.trim() || "未填寫",
            industry: "其他／綜合",
            ai_stage: "piloting",
            challenges: ["AI 勞權指引自檢", `${result.counts["到位"]}到位/${result.counts["半套"]}半套/${result.counts["缺"]}缺`],
            message: `勞權指引自檢：到位 ${result.counts["到位"]}／半套 ${result.counts["半套"]}／缺 ${result.counts["缺"]}`,
            source: "ai-labor-rights-check",
          })
        ),
      });
      setLeadError(null);
      pending
        .then((res) => {
          if (leadAttempt.current !== attempt) return;
          if (res.ok) {
            setLeadEmail(email.trim());
          } else {
            setLeadError("送出失敗，請稍後再試，或直接預約免費諮詢。");
          }
        })
        .catch(() => {
          if (leadAttempt.current !== attempt) return;
          setLeadError("送出失敗，請檢查網路後再試，或直接預約免費諮詢。");
        })
        .finally(() => {
          if (leadAttempt.current === attempt) setLeadSubmitting(false);
        });
    } catch {
      setLeadSubmitting(false);
      setLeadError("這個瀏覽器無法送出表單，請直接預約免費諮詢。");
    }
  }, [result, emailIsValid, leadSubmitting, name, email, leadCompany]);

  const copyReport = async () => {
    if (!result) return;
    const text = result.reportText;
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
      try {
        document.execCommand("copy");
        setCopied(true);
      } catch {
        setCopied(false);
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
              3 分鐘 · 五問自檢
            </span>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-5">
              勞動部 AI 勞權指引，
              <br className="hidden md:block" />
              先看你家五格寫了沒
            </h1>
            <p className="text-white/75 leading-relaxed mb-4">
              勞動部 2026-12-15 發布《雇主運用人工智慧之勞動權益保障指引》，
              核心是「以人為決策與監督」。它沒有罰則、也沒新增法定義務——
              真正會決定它有沒有用的，是公司裡那幾格有沒有寫上人名。
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              五問對照指引的五項原則與附錄檢核：哪些決策用到 AI、誰是最終決定者、
              有沒有告知、有疑義時誰重審、紀錄存哪裡。不給分數，只回你「到位／半套／缺」，
              外加一句可以直接貼進 SOP 的話。
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {ITEMS.map((c) => (
                <div key={c.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="font-semibold mb-1">{c.label}</div>
                  <p className="text-sm text-white/60 leading-relaxed">{c.why}</p>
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
              開始自檢
            </button>
            <p className="text-xs text-white/40 mt-4 leading-relaxed">
              你選的答案不會被儲存；只有自願留下的 email 會進電子報名單（留 email 時會一併送出這份自檢的統計），隨時可退訂。
              本表僅供自檢，不是法律意見。
            </p>
          </div>
        )}

        {step === "form" && (
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">五格，一題一格</h1>
            <p className="text-white/60 mb-8">想實際情況，不要想理想制度。五題都要選，結果才有意義。</p>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-4">先寫一下對象（選填）</h2>
              <div className="space-y-3">
                <div>
                  <label htmlFor={`${baseId}-company`} className="block text-xs text-white/60 mb-1">
                    公司或部門
                  </label>
                  <input
                    id={`${baseId}-company`}
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：○○科技 人資部"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-scene`} className="block text-xs text-white/60 mb-1">
                    你們的 AI 用在哪
                  </label>
                  <input
                    id={`${baseId}-scene`}
                    value={scene}
                    onChange={(e) => setScene(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：招募履歷整理、面試摘要"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-1">五問自檢</h2>
              <p className="text-sm text-white/50 mb-4">已填 {answered}/{ITEMS.length} 題。</p>
              <div className="space-y-6">
                {ITEMS.map((c) => (
                  <div key={c.key} className="border-t border-white/10 pt-5 first:border-t-0 first:pt-0">
                    <OptionGroup
                      idPrefix={`${baseId}-${c.key}`}
                      legend={c.question}
                      hint={`${c.why}　（對照：${c.ref}）`}
                      options={c.options}
                      value={answers[c.key]}
                      onChange={(v) => setAnswer(c.key, v)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <button
                type="button"
                onClick={calculate}
                disabled={!allAnswered}
                className="flex-1 px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-amber transition"
              >
                {allAnswered ? "產生自檢結果" : `還有 ${ITEMS.length - answered} 題沒選`}
              </button>
            </div>
          </div>
        )}

        {step === "result" && result && (
          <div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8 mb-6">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border bg-primary/25 text-white border-primary/40">
                  到位 {result.counts["到位"]} · 半套 {result.counts["半套"]} · 缺 {result.counts["缺"]}
                </span>
                <span className="text-xs text-white/45">
                  {result.inputs.company || "未填對象"}
                  {result.inputs.scene ? ` · ${result.inputs.scene}` : ""}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">{result.headline}</h1>
              <p className="text-white/70 leading-relaxed">{result.summary}</p>
            </div>

            <div className="space-y-3 mb-6">
              {result.items.map((i) => (
                <div key={i.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-bold">{i.label}</h2>
                    <StatusBadge status={i.status} />
                  </div>
                  <p className="text-sm text-white/55 mt-1 leading-relaxed">{i.question}</p>
                  <p className="text-sm text-white/75 mt-1 leading-relaxed">{i.answerLabel}</p>
                  <p className="text-xs text-white/40 mt-2 leading-relaxed">對照：{i.ref}</p>
                  {i.fix && (
                    <p className="mt-3 text-sm text-white/85 bg-gold/10 border border-gold/25 rounded-lg px-3.5 py-2.5 leading-relaxed">
                      要補的那一句：{i.fix}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
              <h2 className="font-bold mb-3">自檢結果全文</h2>
              <pre className="text-xs sm:text-sm text-white/80 whitespace-pre-wrap leading-relaxed font-mono overflow-x-auto">
                {result.reportText}
              </pre>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                type="button"
                onClick={copyReport}
                className="px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition font-semibold"
              >
                {copied ? "已複製自檢結果" : "複製自檢結果（可貼進會議紀錄）"}
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重新自檢
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">把這份清單留一份給自己</h2>
              <p className="text-sm text-white/55 mb-4">
                結果用上面的複製按鈕就能存下來。想收到下一次同類工具與每週的電子報，留下 email 就好。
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
                      <label htmlFor={`${baseId}-leadcompany`} className="block text-xs text-white/60 mb-1">
                        公司（選填）
                      </label>
                      <input
                        id={`${baseId}-leadcompany`}
                        value={leadCompany}
                        onChange={(e) => setLeadCompany(e.target.value)}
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
                  {leadError && <p className="text-sm text-red-300">{leadError}</p>}
                </div>
              ) : (
                <p className="text-sm text-green-300">
                  已加入名單（{leadEmail}）。結果本身請用上面的複製按鈕保存。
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
                  AI 人事決策覆核人盤點：那個人有名字嗎
                </Link>
                <Link
                  href="/ai-agent-jd"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  AI 員工職務說明書產生器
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
              對照：勞動部《雇主運用人工智慧之勞動權益保障指引》（2026-12-15 發布）。本表僅供自檢，不是法律意見；
              指引未新增法定義務、無罰則，是否違反相關法令仍依具體事實判斷。
              {" "}
              <a
                className="underline"
                href="https://www.mol.gov.tw/1607/1632/1633/102661/"
                target="_blank"
                rel="noopener noreferrer"
              >
                指引新聞稿
              </a>
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
