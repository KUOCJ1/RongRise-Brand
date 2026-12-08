"use client";

import { useState, useCallback, useId } from "react";
import Link from "next/link";
import {
  CATEGORIES,
  OWNER_OPTIONS,
  VETO_OPTIONS,
  RECORD_OPTIONS,
  evaluateDecisionOwner,
  reportText,
  type DecisionKey,
  type OwnerInputs,
  type OwnerResult,
  type OwnerScore,
} from "@/lib/ai-decision-owner";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   AI 人事決策覆核人盤點（微型工具）
   主線：勞動部「AI 運用與勞工權益保障指引」的 Human in the loop
   做法：四類決策 × 三題（有沒有署名的人／能不能說不／有沒有留理由）
   產出：一張可複製的覆核清單，不是又一份成熟度分數

   留資規則（與 ai-offline-experiment 一致）：
   1. 顯示條件用獨立的 leadEmail 狀態
   2. 先交結果畫面，背景送 fetch，不 await 在切換之前
   3. fetch 包 AbortSignal.timeout(10000)，失敗靜默
   4. company 空著要送「未填寫」
   ============================================ */

type Step = "intro" | "form" | "result";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function todayTaipei(): string {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

function LevelBadge({ level }: { level: OwnerResult["level"] }) {
  const styles: Record<OwnerResult["level"], string> = {
    到位: "bg-green-500/20 text-green-300 border-green-500/30",
    半套: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    空: "bg-red-500/20 text-red-300 border-red-500/30",
  };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${styles[level]}`}>
      {level}
    </span>
  );
}

function OptionGroup({
  idPrefix,
  legend,
  options,
  value,
  onChange,
}: {
  idPrefix: string;
  legend: string;
  options: { value: OwnerScore; label: string }[];
  value: OwnerScore;
  onChange: (v: OwnerScore) => void;
}) {
  return (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold text-white/80 mb-2">{legend}</legend>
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

export default function AIDecisionOwnerPage() {
  const [step, setStep] = useState<Step>("intro");
  const [inputs, setInputs] = useState<OwnerInputs>({
    termination: { owner: 0, veto: 0, record: 0 },
    performance: { owner: 0, veto: 0, record: 0 },
    hiring: { owner: 0, veto: 0, record: 0 },
    promotion: { owner: 0, veto: 0, record: 0 },
  });
  const [result, setResult] = useState<OwnerResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState<string>("AI 人事決策覆核人盤點介紹");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);

  const baseId = useId();

  const update = useCallback(
    (key: DecisionKey, field: "owner" | "veto" | "record", value: OwnerScore) => {
      setInputs((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
    },
    []
  );

  const calculate = useCallback(() => {
    const res = evaluateDecisionOwner(inputs, todayTaipei());
    setResult(res);
    setAnnouncement(`${res.headline}，覆核完整度 ${res.score} 分。`);
    setStep("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [inputs]);

  const restart = useCallback(() => {
    setResult(null);
    setLeadEmail(null);
    setLeadError(null);
    setName("");
    setEmail("");
    setCompany("");
    setLeadSubmitting(false);
    setCopied(false);
    setAnnouncement("AI 人事決策覆核人盤點介紹");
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
            name: name.trim() || "覆核人盤點訪客",
            email: email.trim(),
            company: company.trim() || "未填寫",
            industry: "其他／綜合",
            ai_stage: "piloting",
            challenges: ["AI 人事決策覆核", result.level],
            message: `覆核完整度 ${result.score}/100（${result.level}）；缺口類別：${
              result.categories.filter((c) => c.score < 6).map((c) => c.label).join("、") || "無"
            }`,
            source: "ai-decision-owner",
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
    const text = reportText(result);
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
              5 分鐘 · 四類決策
            </span>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-5">
              「人工覆核」四個字，
              <br className="hidden md:block" />
              救不了沒有人負責的決定
            </h1>
            <p className="text-white/75 leading-relaxed mb-4">
              勞動部 12 月中要發布的「AI 運用與勞工權益保障指引」，核心原則是「人類參與」：升遷、考績、調動不能全交給演算法。
              但指引不是法規、沒有罰則，真正讓它落地的地方在簽核欄——有沒有一個寫得出名字的人，而且他能說不。
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              這個工具只問四類決策、每類三題，最後給你一張可以印出來、帶進會議室的覆核清單。不打分數給你安心，只指出哪一格還是空的。
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {CATEGORIES.map((c) => (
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
              開始盤點
            </button>
            <p className="text-xs text-white/40 mt-4">
              不收集答案；只有你自願留下的 email 會進電子報名單，可以隨時退訂。
            </p>
          </div>
        )}

        {step === "form" && (
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">四類決策，各三題</h1>
            <p className="text-white/60 mb-8">
              想實際情況，不要想理想制度。填完按下方按鈕看結果。未作答的題目視為「還沒有」，會算進分數。
            </p>

            <div className="space-y-6">
              {CATEGORIES.map((c) => (
                <div key={c.key} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <h2 className="text-lg font-bold">{c.label}</h2>
                  <p className="text-sm text-white/55 mt-1 leading-relaxed">{c.why}</p>

                  <OptionGroup
                    idPrefix={`${baseId}-${c.key}-owner`}
                    legend="1. 這一類的決定，有沒有一個寫得出名字的覆核人？"
                    options={OWNER_OPTIONS}
                    value={inputs[c.key].owner}
                    onChange={(v) => update(c.key, "owner", v)}
                  />
                  <OptionGroup
                    idPrefix={`${baseId}-${c.key}-veto`}
                    legend="2. 他可以說不，而且擋得下來嗎？"
                    options={VETO_OPTIONS}
                    value={inputs[c.key].veto}
                    onChange={(v) => update(c.key, "veto", v)}
                  />
                  <OptionGroup
                    idPrefix={`${baseId}-${c.key}-record`}
                    legend="3. 決定有沒有留下理由，而不只是結果？"
                    options={RECORD_OPTIONS}
                    value={inputs[c.key].record}
                    onChange={(v) => update(c.key, "record", v)}
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <button
                type="button"
                onClick={calculate}
                className="flex-1 px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg hover:bg-amber transition"
              >
                看我的覆核缺口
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
              <div className="flex items-center gap-3 mb-3">
                <LevelBadge level={result.level} />
                <span className="text-sm text-white/60">覆核完整度 {result.score}/100</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">{result.headline}</h1>
              <p className="text-white/70 leading-relaxed">{result.summary}</p>

              <div
                className="mt-5 h-3 rounded-full bg-white/10 overflow-hidden"
                role="progressbar"
                aria-valuenow={result.score}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="覆核完整度"
              >
                <div
                  className="h-full rounded-full bg-gold transition-all"
                  style={{ width: `${result.score}%` }}
                />
              </div>
            </div>

            <div className="space-y-3 mb-6">
              {result.categories.map((c) => (
                <div key={c.key} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-bold">{c.label}</h2>
                    <span className="text-sm text-white/60">
                      {c.score}/{c.max} · {c.level}
                    </span>
                  </div>
                  {c.gaps.length > 0 ? (
                    <ul className="mt-2 space-y-1">
                      {c.gaps.map((g) => (
                        <li key={g} className="text-sm text-white/65 leading-relaxed">
                          · {g}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-green-300/80">三題都到位。</p>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
              <h2 className="font-bold mb-3">優先補位順序</h2>
              <ol className="space-y-2">
                {result.priorities.length ? (
                  result.priorities.map((p, i) => (
                    <li key={p.key} className="text-sm text-white/75 leading-relaxed">
                      {i + 1}. <span className="font-semibold text-white">{p.label}</span>——{p.reason}
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-white/70">四類都到位，改成每季抽樣 5 件檢查。</li>
                )}
              </ol>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="font-bold mb-3">接下來可以做</h2>
              <ul className="space-y-2">
                {result.actions.map((a) => (
                  <li key={a} className="text-sm text-white/75 leading-relaxed">
                    · {a}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                type="button"
                onClick={copyReport}
                className="px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition font-semibold"
              >
                {copied ? "已複製覆核清單" : "複製覆核清單（可貼進會議紀錄）"}
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重新盤點
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">把這張清單留一份給自己</h2>
              <p className="text-sm text-white/55 mb-4">
                清單用上面的複製按鈕就能存下來。想收到下一次同類工具與每週的電子報，留下 email 就好。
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
                  已加入名單（{leadEmail}）。清單本身請用上面的複製按鈕保存。
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-bold mb-3">下一步</h2>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <Link
                  href="/ai-governance-scan"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  治理五檢查：整體體質
                </Link>
                <Link
                  href="/ai-authorization-level"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  任務級授權：這件事該不該交給 AI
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
              這個工具只做結構檢查，不做法律判斷；實際的勞資爭議處理仍應回到法規與個案事實。
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
