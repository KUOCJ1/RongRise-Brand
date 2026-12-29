"use client";

import { useState, useCallback, useId, useRef } from "react";
import Link from "next/link";
import {
  AGENT_COMFORT_MAX,
  DEFAULTS,
  REVIEW_LOAD_WARN,
  SPAN_WARN,
  configureSpan,
  type SpanInputs,
  type SpanResult,
} from "@/lib/span-inversion";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   管理幅度反轉配置器（微型工具）
   在解什麼：導 AI 之後「編制該怎麼擺」。
   輸入現況（人數／主管數）＋假設（每人帶幾個 AI 員工、產出折算）
   → 反轉後的組織形狀、有效管理幅度、三個情境的編制帳。

   誠實規則：
   1. 每個數字都標「情境推估」——折算率與檢查點件數是使用者填的假設，不是實測
   2. 門檻常數只從 lib 讀，不在文案裡另寫一套數字
   3. 留資：獨立 leadEmail 狀態、先交結果再背景送出、company 空著送「未填寫」
   ============================================ */

type Step = "intro" | "form" | "result";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  headcount: string;
  managers: string;
  agentsPerPerson: string;
  aiYieldPct: string;
  reviewPerPersonPerDay: string;
}

const INITIAL_FORM: FormState = {
  headcount: String(DEFAULTS.headcount),
  managers: String(DEFAULTS.managers),
  agentsPerPerson: String(DEFAULTS.agentsPerPerson),
  aiYieldPct: String(DEFAULTS.aiYieldPct),
  reviewPerPersonPerDay: String(DEFAULTS.reviewPerPersonPerDay),
};

function NumField({
  id,
  label,
  hint,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  min: number;
  max?: number;
  step: number;
  suffix: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-white/85 mb-1">
        {label}
      </label>
      <p className="text-xs text-white/45 mb-2 leading-relaxed">{hint}</p>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(e.target.value)}
          className="w-28 bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
        />
        <span className="text-sm text-white/50">{suffix}</span>
      </div>
    </div>
  );
}

export default function AiSpanInversionPage() {
  const [step, setStep] = useState<Step>("intro");
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<SpanResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState<string>("管理幅度反轉配置器介紹");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const leadAttempt = useRef(0);

  const baseId = useId();

  const setField = useCallback((key: keyof FormState, v: string) => {
    setForm((prev) => ({ ...prev, [key]: v }));
    setFormError(null);
  }, []);

  const calculate = useCallback(() => {
    const parsed: SpanInputs = {
      headcount: Number(form.headcount),
      managers: Number(form.managers),
      agentsPerPerson: Number(form.agentsPerPerson),
      aiYieldPct: Number(form.aiYieldPct),
      reviewPerPersonPerDay: Number(form.reviewPerPersonPerDay),
    };
    const labels: Record<keyof SpanInputs, string> = {
      headcount: "團隊總人數",
      managers: "主管人數",
      agentsPerPerson: "每位同仁帶幾個 AI 員工",
      aiYieldPct: "產出折算率",
      reviewPerPersonPerDay: "檢查點件數",
    };
    for (const [k, v] of Object.entries(parsed)) {
      if (!Number.isFinite(v)) {
        setFormError(`「${labels[k as keyof SpanInputs]}」要填數字，不能留白。`);
        return;
      }
    }
    if (parsed.headcount < 1) {
      setFormError("團隊總人數至少要 1 人。");
      return;
    }
    if (parsed.managers < 0 || parsed.managers >= parsed.headcount) {
      setFormError("主管人數要是 0 到「總人數 − 1」之間（主管也包含在總人數裡）。");
      return;
    }
    if (parsed.aiYieldPct < 0 || parsed.aiYieldPct > 100) {
      setFormError("AI 產出折算率請填 0 到 100 之間。");
      return;
    }
    if (parsed.agentsPerPerson < 0 || parsed.reviewPerPersonPerDay < 0) {
      setFormError("每位同仁的 AI 員工數與檢查點件數不能是負的。");
      return;
    }
    const res = configureSpan(parsed);
    setResult(res);
    setAnnouncement(
      `配置結果：${res.headline}。有效管理幅度 ${res.spanNow} 人到 ${res.spanAfter} 個單位。`
    );
    setStep("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [form]);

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
    setForm(INITIAL_FORM);
    setAnnouncement("管理幅度反轉配置器介紹");
    setStep("intro");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const applyPreset = useCallback(() => {
    setForm({
      headcount: String(DEFAULTS.headcount),
      managers: String(DEFAULTS.managers),
      agentsPerPerson: String(DEFAULTS.agentsPerPerson),
      aiYieldPct: String(DEFAULTS.aiYieldPct),
      reviewPerPersonPerDay: String(DEFAULTS.reviewPerPersonPerDay),
    });
    setFormError(null);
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
            name: name.trim() || "管理幅度配置訪客",
            email: email.trim(),
            company: leadCompany.trim() || "未填寫",
            industry: "其他／綜合",
            ai_stage: "piloting",
            challenges: [
              "管理幅度反轉配置",
              `${result.inputs.headcount}人/${result.inputs.managers}主管`,
            ],
            message: `管理幅度反轉：${result.inputs.headcount} 人／${result.inputs.managers} 主管／每人 ${result.inputs.agentsPerPerson} 個 AI 員工 → 產能倍數 ${result.capacity}`,
            source: "ai-span-inversion",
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
      setAnnouncement("已複製配置結果");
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
        setAnnouncement("已複製配置結果");
      } catch {
        setCopied(false);
        setAnnouncement("複製沒有成功，請手動選取下方結果全文");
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
              2 分鐘 · 編制算術
            </span>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-5">
              導 AI 之後，
              <br className="hidden md:block" />
              你的編制該怎麼擺？
            </h1>
            <p className="text-white/75 leading-relaxed mb-4">
              傳統的管理幅度是「一位主管直屬幾個人」。
              AI 員工進來之後，每一個同仁都變成帶兵的人——
              管理幅度從主管那一層，反轉到每一層都有一個幅度。
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              這支不算分數、不排名。填五個數字：團隊幾人、幾位主管、每位同仁平均帶幾個 AI 員工、
              一個 AI 員工折算成幾個人的產能、每位同仁每天要主管看幾件檢查點。它會回你反轉後的組織形狀、
              有效管理幅度，以及三個情境的編制帳（不增員／同工作量／工作量變 2 倍）。
            </p>

            <div className="grid sm:grid-cols-3 gap-4 mb-10">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="font-semibold mb-1">反轉後的形狀</div>
                <p className="text-sm text-white/60 leading-relaxed">
                  你 → 主管 → 同仁 → AI 員工，每一層幾個人、誰帶誰。
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="font-semibold mb-1">有效管理幅度</div>
                <p className="text-sm text-white/60 leading-relaxed">
                  主管要管的不是幾個人，是「人＋AI 員工」幾個工作單元。
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="font-semibold mb-1">三條提示線</div>
                <p className="text-sm text-white/60 leading-relaxed">
                  覆核量、每人 AI 員工數、幅度寬度——超過就先停下來看。
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setStep("form");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg hover:bg-amber transition"
            >
              開始配置
            </button>
            <p className="text-xs text-white/40 mt-4 leading-relaxed">
              所有結果都是情境推估，不是實測：AI 產出折算率與檢查點件數是你自己填的假設，
              提示線是這支工具自訂的，不是學術定論。你填的數字不會被儲存。
            </p>
          </div>
        )}

        {step === "form" && (
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">五個數字，算你反轉後的編制</h1>
            <p className="text-white/60 mb-8">
              填你現在的編制，再加上你打算導的假設。改了假設，結果會跟著變——這才是配置。
            </p>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-1">現況</h2>
              <p className="text-sm text-white/50 mb-5">主管也包含在總人數裡。</p>
              <div className="space-y-6">
                <NumField
                  id={`${baseId}-headcount`}
                  label="團隊總人數（含主管）"
                  hint="你要配置的這一層，不含你自己。"
                  value={form.headcount}
                  onChange={(v) => setField("headcount", v)}
                  min={1}
                  step={1}
                  suffix="人"
                />
                <NumField
                  id={`${baseId}-managers`}
                  label="其中主管人數"
                  hint="第一線主管。沒有主管就填 0。"
                  value={form.managers}
                  onChange={(v) => setField("managers", v)}
                  min={0}
                  step={1}
                  suffix="人"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-1">導入假設</h2>
              <p className="text-sm text-white/50 mb-5">
                兩個都是你自己填的假設，不是我們幫你認定的事實。
              </p>
              <div className="space-y-6">
                <NumField
                  id={`${baseId}-agents`}
                  label="每位同仁平均帶幾個 AI 員工"
                  hint="把還沒在用的也算進去；只算平均，不用分部門。"
                  value={form.agentsPerPerson}
                  onChange={(v) => setField("agentsPerPerson", v)}
                  min={0}
                  step={0.5}
                  suffix="個"
                />
                <NumField
                  id={`${baseId}-yield`}
                  label="一個 AI 員工折算成幾個人的產能"
                  hint="要打折算，因為產出要人覆核。填 50 就是「一個 AI 員工抵半個人」。"
                  value={form.aiYieldPct}
                  onChange={(v) => setField("aiYieldPct", v)}
                  min={0}
                  max={100}
                  step={5}
                  suffix="%"
                />
                <NumField
                  id={`${baseId}-review`}
                  label="每位同仁每天要主管看的檢查點"
                  hint="抽查、覆核、改判算在內。這題決定主管會不會先被覆核淹掉。"
                  value={form.reviewPerPersonPerDay}
                  onChange={(v) => setField("reviewPerPersonPerDay", v)}
                  min={0}
                  step={1}
                  suffix="件"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">不想自己想假設？</h2>
              <p className="text-sm text-white/55 mb-4 leading-relaxed">
                可以先載入我們在人機策略裡討論過的示例情境（25 人、5 位主管＝每位主管帶 4 人、
                每位同仁帶 5 個 AI 員工、折算 50%、每天 2 件檢查點），再改成你自己的數字。
                這是示例，不是實測。
              </p>
              <button
                type="button"
                onClick={applyPreset}
                className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
              >
                載入示例情境
              </button>
            </div>

            {formError && (
              <p className="text-sm text-red-300 mb-4" role="alert">
                {formError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={calculate}
                className="flex-1 px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg hover:bg-amber transition"
              >
                算出反轉後的編制
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep("intro");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="px-6 py-4 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                回上一頁
              </button>
            </div>
          </div>
        )}

        {step === "result" && result && (
          <div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8 mb-6">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border bg-primary/25 text-white border-primary/40">
                  情境推估 · 不是實測
                </span>
                <span className="text-xs text-white/45">
                  {result.inputs.headcount} 人／{result.inputs.managers} 位主管／每位同仁{" "}
                  {result.inputs.agentsPerPerson} 個 AI 員工
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">{result.headline}</h1>
              <p className="text-white/70 leading-relaxed">{result.summary}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/45 mb-1">現在的主管幅度</div>
                <div className="text-2xl font-bold">{result.spanNow}</div>
                <div className="text-xs text-white/45 mt-1">人</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/45 mb-1">反轉後有效幅度</div>
                <div className="text-2xl font-bold">{result.spanAfter}</div>
                <div className="text-xs text-white/45 mt-1">個工作單元</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/45 mb-1">AI 員工</div>
                <div className="text-2xl font-bold">{result.agents}</div>
                <div className="text-xs text-white/45 mt-1">個</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/45 mb-1">產能倍數</div>
                <div className="text-2xl font-bold">{result.capacity}</div>
                <div className="text-xs text-white/45 mt-1">主管不計入，只算同仁</div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="font-bold mb-3">反轉後的組織形狀</h2>
              <div className="space-y-2">
                {result.ladder.map((row) => (
                  <div
                    key={row.role}
                    className="flex items-baseline justify-between gap-3 border-b border-white/5 pb-2 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold">{row.role}</span>
                      <span className="text-xs text-white/45">{row.note}</span>
                    </div>
                    <span className="text-sm font-bold whitespace-nowrap">{row.count}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-white/40 mt-4 leading-relaxed">
                工作單元 = {result.ic} 位同仁 ＋ {result.agents} 個 AI 員工 ＝ {result.units} 個；
                有效管理幅度 = 工作單元 ÷ 主管數。產能倍數 =（主管數 ＋ 同仁數 ×（1 ＋ 每人 AI 員工數 ×
                折算率））÷ 總人數——主管不帶 AI 員工，所以只算同仁那一半。
              </p>
            </div>

            <div className="space-y-3 mb-6">
              {result.scenarios.map((s) => (
                <div key={s.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex flex-wrap items-baseline gap-2 mb-1">
                    <span className="text-xs font-bold text-gold">{s.title}</span>
                    <span className="font-semibold">{s.line}</span>
                  </div>
                  <p className="text-sm text-white/60 leading-relaxed">{s.note}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
              <h2 className="font-bold mb-3">要先過的門檻</h2>
              {result.gates.length ? (
                <ul className="space-y-3">
                  {result.gates.map((g) => (
                    <li key={g} className="text-sm text-white/85 leading-relaxed">
                      {g}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-white/70 leading-relaxed">
                  沒有觸發提示線：每人 AI 員工數在 {AGENT_COMFORT_MAX} 個以內、每人每天給主管看的
                  檢查點在 {REVIEW_LOAD_WARN} 件以內、一位主管直屬人數在 {SPAN_WARN} 人以內。
                  這是這支工具自訂的提示線，不是學術定論。
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="font-bold mb-3">不能跟著反轉的三件事</h2>
              <p className="text-sm text-white/60 leading-relaxed mb-4">
                人數可以反轉，責任不行。人數變了，這三格還是要有人名。
              </p>
              <div className="grid sm:grid-cols-3 gap-3">
                <Link
                  href="/ai-decision-owner"
                  className="rounded-xl border border-white/15 bg-white/5 p-3 hover:border-white/40 transition no-underline"
                >
                  <div className="text-sm font-semibold">核准權</div>
                  <p className="text-xs text-white/50 mt-1 leading-relaxed">誰能說不、誰簽名</p>
                </Link>
                <Link
                  href="/ai-agent-jd"
                  className="rounded-xl border border-white/15 bg-white/5 p-3 hover:border-white/40 transition no-underline"
                >
                  <div className="text-sm font-semibold">失敗定義</div>
                  <p className="text-xs text-white/50 mt-1 leading-relaxed">什麼算錯、幾次算失敗</p>
                </Link>
                <Link
                  href="/ai-agent-performance-card"
                  className="rounded-xl border border-white/15 bg-white/5 p-3 hover:border-white/40 transition no-underline"
                >
                  <div className="text-sm font-semibold">覆核紀錄</div>
                  <p className="text-xs text-white/50 mt-1 leading-relaxed">看了什麼、怎麼改判</p>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
              <h2 className="font-bold mb-3">配置結果全文</h2>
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
                {copied ? "已複製配置結果" : "複製配置結果（可貼進會議紀錄）"}
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重新配置
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">把這張表留一份給自己</h2>
              <p className="text-sm text-white/55 mb-4">
                結果用上面的複製按鈕就能存下來。想收到下一次同類工具與每週的電子報，留下 email 就好。
              </p>
              {leadEmail === null ? (
                <div className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor={`${baseId}-name`}
                        className="block text-xs text-white/60 mb-1"
                      >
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
                      <label
                        htmlFor={`${baseId}-leadcompany`}
                        className="block text-xs text-white/60 mb-1"
                      >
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
                  {leadError && (
                    <p className="text-sm text-red-300" role="alert">
                      {leadError}
                    </p>
                  )}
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
                  href="/ai-employee-diagnosis"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  AI 員工管理學五階自評：編制有了，五階走到哪
                </Link>
                <Link
                  href="/human-ai-alignment"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  人機策略對齊度自評：策略到實作接不接得上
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
              這支工具只做編制算術。所有數字是情境推估，不是實測：
              AI 產出折算率、每位同仁要主管看的檢查點件數，都是使用者自填的假設；
              提示線（{SPAN_WARN} 人／{AGENT_COMFORT_MAX} 個／{REVIEW_LOAD_WARN} 件）是這支工具自訂，
              不是學術定論，也不是法規。要不要真的動編制，那是另一個問題——可以帶這張表來聊。
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
