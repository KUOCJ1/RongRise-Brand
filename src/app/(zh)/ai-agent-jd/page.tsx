"use client";

import { useState, useCallback, useId, useRef } from "react";
import Link from "next/link";
import {
  DATA_SENSITIVITIES,
  EXTERNAL_IMPACTS,
  CONSEQUENCE_LABEL,
  LEVEL_DUTY,
  buildJd,
  splitLines,
  type JdResult,
  type DataSensitivity,
  type ExternalImpact,
  type AuthorizationLevel,
} from "@/lib/ai-agent-jd";
import { LEVELS } from "@/lib/ai-agent-performance-card";
import { withUtmPayload } from "@/lib/utm";

/* ============================================
   AI 員工職務說明書產生器（微型工具）
   問題：開一個 AI 員工常只有一句「它會幫我們回訊息」
   做法：把五階第一階（招募）產品化——邊界／資料／授權／失敗定義／覆核人／退場
   產出：一份可貼進 SOP 的 JD，加一張「入職要留的六欄」對照績效檢核卡

   留資規則（與 ai-agent-performance-card 一致）：
   1. 顯示條件用獨立的 leadEmail 狀態
   2. 先交結果畫面，背景送 fetch，不 await 在切換之前
   3. fetch 包 AbortSignal.timeout(10000)，失敗靜默
   4. company 空著要送「未填寫」
   ============================================ */

type Step = "intro" | "form" | "result";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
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

export default function AIAgentJdPage() {
  const [step, setStep] = useState<Step>("intro");
  const [agentName, setAgentName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [inScope, setInScope] = useState("");
  const [outOfScope, setOutOfScope] = useState("");
  const [dataSensitivity, setDataSensitivity] = useState<DataSensitivity>("internal");
  const [externalImpact, setExternalImpact] = useState<ExternalImpact>("none");
  const [level, setLevel] = useState<AuthorizationLevel>("L2");
  const [reviewerName, setReviewerName] = useState("");
  const [checkpoints, setCheckpoints] = useState("");
  const [retireCondition, setRetireCondition] = useState("");
  const [result, setResult] = useState<JdResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [announcement, setAnnouncement] = useState<string>("AI 員工職務說明書產生器介紹");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [leadEmail, setLeadEmail] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const leadAttempt = useRef(0);

  const baseId = useId();

  const inScopeLines = splitLines(inScope);
  const canGenerate = agentName.trim().length > 0 && inScopeLines.length > 0;

  const generate = useCallback(() => {
    if (!canGenerate) return;
    const res = buildJd({
      agentName: agentName.trim(),
      purpose: purpose.trim(),
      inScope: splitLines(inScope),
      outOfScope: splitLines(outOfScope),
      dataSensitivity,
      externalImpact,
      level,
      reviewerName: reviewerName.trim(),
      checkpoints: splitLines(checkpoints),
      retireCondition: retireCondition.trim(),
    });
    setResult(res);
    setAnnouncement(
      `已產生職務說明書，授權 ${res.inputs.level}，出錯後果${CONSEQUENCE_LABEL[res.consequence]}。`
    );
    setStep("result");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [
    canGenerate,
    agentName,
    purpose,
    inScope,
    outOfScope,
    dataSensitivity,
    externalImpact,
    level,
    reviewerName,
    checkpoints,
    retireCondition,
  ]);

  const restart = useCallback(() => {
    leadAttempt.current += 1;
    setResult(null);
    setLeadEmail(null);
    setLeadError(null);
    setName("");
    setEmail("");
    setCompany("");
    setLeadSubmitting(false);
    setCopied(false);
    setAnnouncement("AI 員工職務說明書產生器介紹");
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
            name: name.trim() || "AI 員工 JD 訪客",
            email: email.trim(),
            company: company.trim() || "未填寫",
            industry: "其他／綜合",
            ai_stage: "piloting",
            challenges: ["AI 員工職務說明書", result.inputs.level],
            message: `建立 AI 員工 JD：${result.inputs.agentName}（${result.inputs.level}，後果${CONSEQUENCE_LABEL[result.consequence]}）`,
            source: "ai-agent-jd",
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
  }, [result, emailIsValid, leadSubmitting, name, email, company]);

  const copyReport = async () => {
    if (!result) return;
    const text = result.jdText;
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
              5 分鐘 · 五階第一階：招募
            </span>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight mb-5">
              開 AI 員工像在開缺，
              <br className="hidden md:block" />
              先有職務說明書
            </h1>
            <p className="text-white/75 leading-relaxed mb-4">
              請人會先有 JD；開一個 AI 員工，常常只有一句「它會幫我們回訊息」。
              沒有任務邊界、失敗定義、覆核人，出事時才發現每個人都以為別人會看。
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              填完會產出一份可貼進 SOP 的 AI 員工職務說明書：
              任務邊界（做什麼、不做什麼）、接觸資料、對外影響與授權、失敗定義、
              核准權與覆核人、檢查點、退場條件。末端附一張「入職要留的六欄」，
              對齊 AI 員工績效檢核卡，之後考核就從這六欄打。
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-10">
              {[
                { t: "任務邊界", d: "做什麼、不做什麼，各寫一行。只寫做什麼，範圍會越做越大。" },
                { t: "授權與後果", d: "依接觸資料與對外影響估出錯後果，再給對應的授權上限。" },
                { t: "失敗定義", d: "什麼算錯、誰來判定、錯了怎麼處理——三行。" },
                { t: "退場條件", d: "先寫好什麼時候停用，省得以後捨不得關。" },
              ].map((x) => (
                <div key={x.t} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="font-semibold mb-1">{x.t}</div>
                  <p className="text-sm text-white/60 leading-relaxed">{x.d}</p>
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
              開始填寫
            </button>
            <p className="text-xs text-white/40 mt-4">
              你填的內容不會被儲存；只有自願留下的 email 會進電子報名單（留 email 時會一併送出這份 JD 的 AI 員工名稱、授權等級與後果），隨時可退訂。
            </p>
          </div>
        )}

        {step === "form" && (
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-2">這一個 AI 員工要負責什麼？</h1>
            <p className="text-white/60 mb-8">
              想實際要交給它的事，不要想理想制度。兩欄必填：名稱、做什麼。
            </p>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-4">基本資料</h2>
              <div className="space-y-3">
                <div>
                  <label htmlFor={`${baseId}-name`} className="block text-xs text-white/60 mb-1">
                    AI 員工名稱（必填）
                  </label>
                  <input
                    id={`${baseId}-name`}
                    value={agentName}
                    onChange={(e) => setAgentName(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：小幫手（官網客服）"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-purpose`} className="block text-xs text-white/60 mb-1">
                    職務目的（一句話，選填）
                  </label>
                  <input
                    id={`${baseId}-purpose`}
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：回答官網訪客問題並導引留資"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-in`} className="block text-xs text-white/60 mb-1">
                    做什麼（必填，一行一項）
                  </label>
                  <textarea
                    id={`${baseId}-in`}
                    value={inScope}
                    onChange={(e) => setInScope(e.target.value)}
                    rows={3}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder={"回答官網訪客問題\n導引留資"}
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-out`} className="block text-xs text-white/60 mb-1">
                    不做什麼（一行一項）
                  </label>
                  <textarea
                    id={`${baseId}-out`}
                    value={outOfScope}
                    onChange={(e) => setOutOfScope(e.target.value)}
                    rows={3}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder={"不談價格\n不承諾交期"}
                  />
                </div>
              </div>

              <OptionGroup
                idPrefix={`${baseId}-data`}
                legend="會接觸到什麼資料？"
                options={DATA_SENSITIVITIES.map((d) => ({ value: d.key, label: d.label }))}
                value={dataSensitivity}
                onChange={(v) => setDataSensitivity(v as DataSensitivity)}
              />

              <OptionGroup
                idPrefix={`${baseId}-impact`}
                legend="產出會對外嗎？"
                options={EXTERNAL_IMPACTS.map((e) => ({ value: e.key, label: e.label }))}
                value={externalImpact}
                onChange={(v) => setExternalImpact(v as ExternalImpact)}
              />

              <OptionGroup
                idPrefix={`${baseId}-level`}
                legend="要給到哪一級授權？"
                hint={`${LEVEL_DUTY[level].duty}。授權四級依研究專刊《人類與 AI 的授權悖論》；給太高會被提醒。`}
                options={LEVELS.map((l) => ({ value: l.key, label: `${l.label}——${l.desc}` }))}
                value={level}
                onChange={(v) => setLevel(v as AuthorizationLevel)}
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="text-lg font-bold mb-4">覆核人與檢查點</h2>
              <div className="space-y-3">
                <div>
                  <label htmlFor={`${baseId}-reviewer`} className="block text-xs text-white/60 mb-1">
                    覆核人姓名（具名，不是職稱）
                  </label>
                  <input
                    id={`${baseId}-reviewer`}
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：王小明"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-check`} className="block text-xs text-white/60 mb-1">
                    檢查點（一行一項）
                  </label>
                  <textarea
                    id={`${baseId}-check`}
                    value={checkpoints}
                    onChange={(e) => setCheckpoints(e.target.value)}
                    rows={2}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="每批抽 5 件看，紀錄放固定一頁"
                  />
                </div>
                <div>
                  <label htmlFor={`${baseId}-retire`} className="block text-xs text-white/60 mb-1">
                    退場條件（選填；不填會給預設兩條）
                  </label>
                  <input
                    id={`${baseId}-retire`}
                    value={retireCondition}
                    onChange={(e) => setRetireCondition(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold"
                    placeholder="例：課程停辦就停用"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-8">
              <button
                type="button"
                onClick={generate}
                disabled={!canGenerate}
                className="flex-1 px-8 py-4 rounded-xl bg-gold text-night font-bold text-lg disabled:opacity-40 disabled:cursor-not-allowed hover:bg-amber transition"
              >
                {canGenerate ? "產生職務說明書" : "先填名稱與做什麼"}
              </button>
            </div>
          </div>
        )}

        {step === "result" && result && (
          <div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 md:p-8 mb-6">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border bg-primary/25 text-white border-primary/40">
                  {result.inputs.level} · 後果{CONSEQUENCE_LABEL[result.consequence]}
                </span>
                <span className="text-xs text-white/45">
                  {result.inputs.agentName} · 最高可到 {result.ceilingLabel}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold mb-2">職務說明書已產生</h1>
              <p className="text-white/70 leading-relaxed">
                {result.overCeiling
                  ? "授權等級高於這個後果能接受的最高一級，先降下來再上路。"
                  : result.gaps.length > 0
                  ? `還有 ${result.gaps.length} 個開工前缺口，先補上。使用量與修正紀錄是上路後才回填的欄位。`
                  : "開工前的欄位都齊了，可以貼進 SOP 了。使用量與修正紀錄上路後再回填。"}
              </p>
            </div>

            {result.warnings.length > 0 && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-5 mb-6">
                <h2 className="font-bold mb-2 text-red-200">授權提醒</h2>
                {result.warnings.map((w) => (
                  <p key={w} className="text-sm text-red-200/90 leading-relaxed">
                    {w}
                  </p>
                ))}
              </div>
            )}

            {result.gaps.length > 0 && (
              <div className="rounded-2xl border border-yellow-500/30 bg-yellow-500/10 p-5 mb-6">
                <h2 className="font-bold mb-2 text-yellow-200">開工前要補的缺口</h2>
                <ul className="space-y-1.5">
                  {result.gaps.map((g) => (
                    <li key={g} className="text-sm text-yellow-100/90 leading-relaxed">
                      · {g}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-6">
              <h2 className="font-bold mb-3">入職要留的六欄（對齊 AI 員工績效檢核卡）</h2>
              <p className="text-xs text-white/45 mb-3 leading-relaxed">
                ✓ 這份說明書已填／□ 開工前要補／○（上路後）第一個月才會有的欄位，不是缺口。
              </p>
              <div className="space-y-2">
                {result.intake.map((f) => (
                  <div key={f.key} className="text-sm leading-relaxed">
                    <span
                      className={
                        f.later
                          ? "text-white/60 font-bold"
                          : f.filled
                          ? "text-green-300 font-bold"
                          : "text-yellow-300 font-bold"
                      }
                    >
                      {f.later ? "○（上路後）" : f.filled ? "✓" : "□"} {f.label}
                    </span>
                    <span className="text-white/55">　{f.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-5 mb-6">
              <h2 className="font-bold mb-3">職務說明書本文</h2>
              <pre className="text-xs sm:text-sm text-white/80 whitespace-pre-wrap leading-relaxed font-mono overflow-x-auto">
                {result.jdText}
              </pre>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <button
                type="button"
                onClick={copyReport}
                className="px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition font-semibold"
              >
                {copied ? "已複製職務說明書" : "複製職務說明書（可貼進 SOP）"}
              </button>
              <button
                type="button"
                onClick={restart}
                className="px-6 py-3.5 rounded-xl border border-white/20 text-white/70 hover:border-white/40 transition"
              >
                重新填寫
              </button>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 mb-8">
              <h2 className="font-bold mb-2">把這份說明書留一份給自己</h2>
              <p className="text-sm text-white/55 mb-4">
                說明書用上面的複製按鈕就能存下來。想收到下一次同類工具與每週的電子報，留下 email 就好。
              </p>
              {leadEmail === null ? (
                <div className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor={`${baseId}-leadname`} className="block text-xs text-white/60 mb-1">
                        姓名（選填）
                      </label>
                      <input
                        id={`${baseId}-leadname`}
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
                  已加入名單（{leadEmail}）。說明書本身請用上面的複製按鈕保存。
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <h2 className="font-bold mb-3">下一步</h2>
              <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                <Link
                  href="/ai-agent-performance-card"
                  className="px-5 py-3 rounded-xl bg-white/10 border border-white/20 hover:border-white/40 transition text-sm font-semibold"
                >
                  之後怎麼考核：AI 員工績效檢核卡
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
              這份說明書是一份起點模板，不是法律文件。授權上限依「出錯後果」保守估計；實際邊界請依自家風險調整。
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
