"use client";

import { useState, useCallback, useId } from "react";
import Link from "next/link";
import {
  CHECKS,
  LEVELS,
  CONSEQUENCES,
  evaluateCard,
  type CardResult,
  type CheckKey,
  type CheckScore,
  type AuthorizationLevel,
  type Consequence,
} from "@/lib/ai-agent-performance-card";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   AI 員工績效檢核卡（微型工具）
   問題：AI agent 的績效誰打？好的擴大、壞的修還是刪？
   做法：先問有沒有紀錄可以評，再問六項結構，最後只給四種判定
   產出：一張可以複製、帶進評核會議的檢核卡

   留資規則（與 ai-decision-owner 一致）：
   1. 顯示條件用獨立的 leadEmail 狀態
   2. 先交結果畫面，背景送 fetch，不 await 在切換之前
   3. fetch 包 AbortSignal.timeout(10000)，失敗靜默
   4. company 空著要送「未填寫」
   ============================================ */

type Step = "intro" | "form" | "result";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function DecisionBadge({ decision }: { decision: CardResult["decision"] }) {
  const styles: Record<CardResult["decision"], string> = {
    擴大: "bg-green-500/20 text-green-300 border-green-500/30",
    修: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    刪: "bg-red-500/20 text-red-300 border-red-500/30",
    先補紀錄: "bg-primary/25 text-white border-primary/40",
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${styles[decision]}`}>
      判定：{decision}
    </span>
  );
}

function CheckChip({ level }: { level: "到位" | "半套" | "缺" }) {
  const styles: Record<string, string> = {
    到位: "text-green-300",
    半套: "text-yellow-300",
    缺: "text-red-300",
  };
  return <span className={`text-xs font-bold ${styles[level]}`}>{level}</span>;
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

export default function AIAgentPerformanceCardPage() {
  const [step, setStep] = useState<Step>("intro");
  const [agentName, setAgentName] = useState("");
  const [scope, setScope] = useState("");
  const [level, setLevel] = useState<AuthorizationLevel>("L2");
  const [consequence, setConsequence] = useState<Consequence>("mid");
  const [checks, setChecks] = useState<Record<CheckKey, CheckScore | null>>({
    failureDef: null,
    checkRecord: null,
    reviewer: null,
    version: null,
    fixes: null,
    usage: null,
  });
  const [result, setResult] = useState<CardResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState<string>("AI 員工績效檢核卡介紹");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);

  const baseId = useId();

  const answered = Object.values(checks).filter((v) => v !== null).length;
  const allAnswered = answered === CHECKS.length;

  const setCheck = useCallback((key: CheckKey, value: CheckScore) => {
    setChecks((prev) => ({ ...prev, [key]: value }));
  }, []);

  const calculate = useCallback(() => {
    if (!allAnswered) return;
    const res = evaluateCard({
      agentName: agentName.trim() || "未命名的 AI 員工",
      scope: scope.trim(),
      level,
      consequence,
      checks: {
        failureDef: (checks.failureDef ?? 0) as CheckScore,
        checkRecord: (checks.checkRecord ?? 0) as CheckScore,
        reviewer: (checks.reviewer ?? 0) as CheckScore,
        version: (checks.version ?? 0) as CheckScore,
        fixes: (checks.fixes ?? 0) as CheckScore,
        usage: (checks.usage ?? 0) as CheckScore,
      },
    });
    setResult(res);
    setAnnouncement(`判定 ${res.decision}，六項檢核 ${res.score} 分。`);
    setStep("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [agentName, scope, level, consequence, checks, allAnswered]);

  const restart = useCallback(() => {
    setResult(null);
    setLeadEmail(null);
    setLeadError(null);
    setName("");
    setEmail("");
    setCompany("");
    setLeadSubmitting(false);
    setCopied(false);
    setChecks({
      failureDef: null,
      checkRecord: null,
      reviewer: null,
      version: null,
      fixes: null,
      usage: null,
    });
    setAnnouncement("AI 員工績效檢核卡介紹");
    setStep("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
            name: name.trim() || "績效檢核卡訪客",
            email: email.trim(),
            company: company.trim() || "未填寫",
            industry: "其他／綜合",
            ai_stage: "piloting",
            challenges: ["AI 員工績效檢核", result.decision],
            message: `判定 ${result.decision}，六項檢核 ${result.score}/100（${result.inputs.level}）`,
            source: "ai-agent-performance-card",
          })
        ),
      });
      setLeadError(null);
      pending
        .then((res) => {
          if (res.ok) {
            setLeadEmail(email.trim());
          } else {
            setLeadError("送出失敗，請稍後再試，或直接預約免費諮詢。");
          }
        })
        .catch(() => {
          setLeadError("送出失敗，請檢查網路後再試，或直接預約免費諮詢。");
        })
        .finally(() => setLeadSubmitting(false));
    } catch {
      setLeadSubmitting(false);
      setLeadError("這個瀏覽器無法送出表單，請直接預約免費諮詢。");
    }
  }, [result, emailIsValid, leadSubmitting, name, email, company]);

  const copyReport = async () => {
    if (!result) return;
    const text = result.cardText;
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

  const levelMeta = LEVELS.find((l) => l.key === level)!;

  return (
    <main className="min-h-screen bg-gradient-to-b from-night via-primary to-night text-white">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <section className="max-w-[880px] mx-auto px-4 sm:px-6 py-14 md:py-20">
        {step === "intro" && (
          <div>
            <span className="inline-block text-xs font-bold tracking-[0.2em] text-gold border border-gold/60 rounded-full px-3 py-1 mb-6">
              5 分鐘 · 六項檢核
            </span>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-5">
              AI 員工的績效，
              <br className="hidden md:block" />
              不能只憑印象打
            </h1>
            <p className="text-white/75 leading-relaxed mb-4">
              人年底要打考績，AI 員工也要。但「這一支好不好用」如果只靠印象，最後一定是
              大聲的人贏。先問一件事：有沒有紀錄可以評？
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              先問有沒有紀錄可以評，再問六項結構，最後給四種判定：好的擴大、壞的修、修不好的刪；
              如果連失敗定義與檢查紀錄都還沒有，它會先叫你補紀錄。填完可以複製成一張卡，帶進評核會議。
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {CHECKS.map((c) => (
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
              開始檢核
            </button>
            <p className="text-xs text-white/40 mt-4">
              你選的答案不會被儲存；只有自願留下的 email 會進電子報名單（留 email 時會一併送出這張卡的判定與分數），隨時可退訂。
            </p>
          </div>
        )}

        {step === "form" && (
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">先寫下這一支是什麼，再逐項檢核</h1>
            <p className="text-white/60 mb-8">
              想實際情況，不要想理想制度。六項都要選，結果才有意義。
            </p>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-4">這一支 AI 員工</h2>

              <div className="space-y-3">
                <div>
                  <label htmlFor={`${baseId}-agent`} className="block text-xs text-white/60 mb-1">
                    AI 員工名稱
                  </label>
                  <input
                    id={`${baseId}-agent`}
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：小幫手（官網客服）"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-scope`} className="block text-xs text-white/60 mb-1">
                    任務範圍（選填）
                  </label>
                  <textarea
                    id={`${baseId}-scope`}
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                    rows={2}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：回答官網訪客問題、導引留資，不談價格"
                  />
                </div>
              </div>

              <OptionGroup
                idPrefix={`${baseId}-level`}
                legend="目前的授權等級"
                hint={`${levelMeta.desc}（授權四級依研究專刊《人類與 AI 的授權悖論》）`}
                options={LEVELS.map((l) => ({ value: Number(l.key.slice(1)), label: `${l.label}——${l.desc}` }))}
                value={Number(level.slice(1))}
                onChange={(v) => setLevel(`L${v}` as AuthorizationLevel)}
              />

              <OptionGroup
                idPrefix={`${baseId}-consequence`}
                legend="出錯之後，後果有多重？"
                options={CONSEQUENCES.map((c, i) => ({ value: i, label: c.label }))}
                value={CONSEQUENCES.findIndex((c) => c.key === consequence)}
                onChange={(v) => setConsequence(CONSEQUENCES[v].key)}
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-1">六項檢核</h2>
              <p className="text-sm text-white/50 mb-4">已填 {answered}/6 項。</p>
              <div className="space-y-6">
                {CHECKS.map((c) => (
                  <div key={c.key} className="border-t border-white/10 pt-5 first:border-t-0 first:pt-0">
                    <OptionGroup
                      idPrefix={`${baseId}-${c.key}`}
                      legend={c.question}
                      hint={c.why}
                      options={c.options}
                      value={checks[c.key] === null ? null : Number(checks[c.key])}
                      onChange={(v) => setCheck(c.key, v as CheckScore)}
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
                {allAnswered ? "產生檢核卡" : `還有 ${CHECKS.length - answered} 項沒填`}
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-4 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重填
              </button>
            </div>
          </div>
        )}

        {step === "result" && result && (
          <div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8 mb-6">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <DecisionBadge decision={result.decision} />
                <span className="text-sm text-white/60">六項檢核 {result.score}/100</span>
                <span className="text-xs text-white/45">
                  {result.inputs.agentName} · {result.inputs.level} · 後果
                  {CONSEQUENCES.find((c) => c.key === result.inputs.consequence)?.short}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">{result.headline}</h1>
              <p className="text-white/70 leading-relaxed">{result.summary}</p>

              <div
                className="mt-5 flex gap-1"
                role="progressbar"
                aria-valuenow={result.score}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`六項檢核分數 ${result.score} / 100`}
              >
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-3 flex-1 rounded-sm ${
                      i < Math.round(result.score / 5) ? "bg-gold" : "bg-white/10"
                    }`}
                  />
                ))}
              </div>


              {result.authorizationNote && (
                <p className="mt-4 text-sm text-red-200 bg-red-500/10 border border-red-500/25 rounded-lg px-3.5 py-2.5 leading-relaxed">
                  {result.authorizationNote}
                </p>
              )}
            </div>

            <div className="space-y-3 mb-6">
              {result.checks.map((c) => (
                <div key={c.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-bold">{c.label}</h2>
                    <span className="text-sm text-white/60">
                      {c.score}/2 · <CheckChip level={c.level} />
                    </span>
                  </div>
                  <p className="text-sm text-white/55 mt-1 leading-relaxed">{c.question}</p>
                  <p className="text-sm text-white/75 mt-1 leading-relaxed">{c.answerLabel}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
              <h2 className="font-bold mb-3">這一季要做的事</h2>
              <ol className="space-y-2">
                {result.nextSteps.map((s, i) => (
                  <li key={s} className="text-sm text-white/80 leading-relaxed">
                    {i + 1}. {s}
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h2 className="font-bold mb-2">擴大的門檻</h2>
                <p className="text-sm text-white/65 leading-relaxed">{result.expandThreshold}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                <h2 className="font-bold mb-2">刪的條件</h2>
                <ul className="space-y-1.5">
                  {result.retireConditions.map((r) => (
                    <li key={r} className="text-sm text-white/65 leading-relaxed">
                      · {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                type="button"
                onClick={copyReport}
                className="px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition font-semibold"
              >
                {copied ? "已複製檢核卡" : "複製檢核卡（可帶進評核會議）"}
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重新檢核
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">把這張卡留一份給自己</h2>
              <p className="text-sm text-white/55 mb-4">
                卡片用上面的複製按鈕就能存下來。想收到下一次同類工具與每週的電子報，留下 email 就好。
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
                  {leadError && <p className="text-sm text-red-300">{leadError}</p>}
                </div>
              ) : (
                <p className="text-sm text-green-300">
                  已加入名單（{leadEmail}）。卡片本身請用上面的複製按鈕保存。
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-bold mb-3">下一步</h2>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <Link
                  href="/ai-employee-diagnosis"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  五階自評：你的 AI 員工管到哪裡
                </Link>
                <Link
                  href="/ai-authorization-level"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  任務級授權：這件事該交到哪一級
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
              這張卡只檢核結構，不是正式的績效考核辦法。分數用來決定要不要繼續投資這個 AI 員工，不用來排名。
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
