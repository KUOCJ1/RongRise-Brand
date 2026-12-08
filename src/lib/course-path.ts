/* ============================================
   課程學習路徑推薦器 — 規則引擎（B5-4 微型工具）
   2026-11-24 小賀開發

   用途：
   - 結合 /course-fit 與 /ai-employee-diagnosis 的診斷結果，
     推薦「初階 / 進階 / 暫不推薦」班級，並產出課前預習清單。
   - 支援兩種使用方式：
     1) 快速版：回答 7 題得到建議
     2) 匯入版：貼上 course-fit / ai-employee-diagnosis 的分數碼

   設計原則：
   - 透明：規則公開，不黑箱
   - 保守：不強推貴的班，不適合就說不適合
   - 零依賴：純規則引擎，無 LLM API，離線可跑
   - 日期同步：從 /api/courses 動態抓取，避免硬編日期過時
   ============================================ */

import {
  evaluateCourseFit,
  decodeCourseFitCode,
  ROLE_META,
  EXPERIENCE_META,
  READINESS_META,
  COMMITMENT_META,
  type FitInput,
  type FitResult,
  type RoleKey,
  type ExperienceKey,
  type ReadinessKey,
  type CommitmentKey,
} from "./course-fit.ts";

import {
  evaluate as evaluateDiagnosis,
  decodeDiagnosisCode,
  type DiagnosisResult,
} from "./ai-employee-diagnosis.ts";

export type PathMode = "quick" | "import";
export type CourseLevel = "beginner" | "advanced" | "not_ready";

export interface CourseInfo {
  slug: string;
  title: string;
  date: string;
  dateLabel: string;
  url: string;
  enrollable: boolean;
  full: boolean;
  statusLabel: string;
  ended: boolean;
}

export interface QuickInput {
  role: RoleKey;
  experience: ExperienceKey;
  hasTask: ReadinessKey;
  hasData: ReadinessKey;
  hasSupport: ReadinessKey;
  commitment: CommitmentKey;
  governance: ReadinessKey;
}

export interface ImportedInput {
  courseFitCode?: string;
  diagnosisCode?: string;
}

export interface PathBreakdown {
  label: string;
  score: number;
  max: number;
  note: string;
}

export interface PathResult {
  level: CourseLevel;
  title: string;
  slug: string;
  dateLabel: string;
  ended: boolean;
  reason: string;
  summary: string;
  readinessScore: number;
  breakdown: PathBreakdown[];
  prep: { text: string; done: boolean }[];
  cta: { primary: string; secondary?: string };
  sources: string[];
}

/* ---------------- 輸入選項 meta ---------------- */

export const QUICK_QUESTIONS: {
  key: keyof QuickInput;
  label: string;
  options: { key: string; label: string }[];
}[] = [
  {
    key: "role",
    label: "1. 你的角色？",
    options: Object.entries(ROLE_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
  {
    key: "experience",
    label: "2. 你目前的 AI 使用經驗？",
    options: Object.entries(EXPERIENCE_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
  {
    key: "hasTask",
    label: "3. 你是否已經有一個明確、想交給 AI 員工處理的任務？",
    options: Object.entries(READINESS_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
  {
    key: "hasData",
    label: "4. 這個任務需要的資料或範例，你是否可以取得？",
    options: Object.entries(READINESS_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
  {
    key: "hasSupport",
    label: "5. 主管或組織是否支持你課後把產出帶回公司試點？",
    options: Object.entries(READINESS_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
  {
    key: "governance",
    label: "6. 你們目前對 AI 產出的考核與治理，是否已有基本做法？",
    options: Object.entries(READINESS_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
  {
    key: "commitment",
    label: "7. 你可以投入的時間？",
    options: Object.entries(COMMITMENT_META).map(([k, v]) => ({ key: k, label: v.label })),
  },
];

export const DEFAULT_COURSES: Record<CourseLevel, CourseInfo> = {
  beginner: {
    slug: "agentic-ai-for-hr-workshop",
    title: "Agentic AI for HR 初階班",
    date: "",
    dateLabel: "日期請參考課程頁",
    url: "/courses/agentic-ai-for-hr-workshop",
    enrollable: false,
    full: false,
    statusLabel: "狀態請參考課程頁",
    ended: false,
  },
  advanced: {
    slug: "agentic-ai-for-hr-advanced-workshop",
    title: "Agentic AI for HR 進階班",
    date: "",
    dateLabel: "日期請參考課程頁",
    url: "/courses/agentic-ai-for-hr-advanced-workshop",
    enrollable: false,
    full: false,
    statusLabel: "狀態請參考課程頁",
    ended: false,
  },
  not_ready: {
    slug: "agentic-ai-for-hr-workshop",
    title: "Agentic AI for HR 初階班",
    date: "",
    dateLabel: "建議先預習完成後再報名",
    url: "/courses/agentic-ai-for-hr-workshop",
    enrollable: false,
    full: false,
    statusLabel: "建議先完成預習",
    ended: false,
  },
};

/* ---------------- 課程資訊抓取 ---------------- */

function formatTaipeiDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("zh-TW", {
      timeZone: "Asia/Taipei",
      year: "numeric",
      month: "short",
      day: "numeric",
      weekday: "short",
    });
  } catch {
    return iso;
  }
}

function isEnded(iso: string): boolean {
  const t = new Date(iso).getTime();
  return !Number.isNaN(t) && t < Date.now();
}

function computeStatusLabel(c: {
  startAt: string;
  enrollOpen: boolean;
  full: boolean;
}): string {
  if (isEnded(c.startAt)) return "已結束";
  if (c.full) return "額滿（可候補）";
  if (!c.enrollOpen) return "報名未開放";
  return "報名中";
}

export async function fetchCourseInfos(): Promise<Record<CourseLevel, CourseInfo>> {
  const fallback: Record<CourseLevel, CourseInfo> = {
    beginner: { ...DEFAULT_COURSES.beginner },
    advanced: { ...DEFAULT_COURSES.advanced },
    not_ready: { ...DEFAULT_COURSES.not_ready },
  };

  try {
    const res = await fetch("/api/courses?past=1", {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return fallback;
    const data = await res.json().catch(() => ({}));
    const courses: Array<{
      slug: string;
      title: string;
      startAt: string;
      enrollOpen: boolean;
      full: boolean;
    }> = (data.courses || []);

    const beginner = courses.find((c) => c.slug === "agentic-ai-for-hr-workshop");
    const advanced = courses.find((c) => c.slug === "agentic-ai-for-hr-advanced-workshop");

    if (beginner) {
      fallback.beginner = {
        slug: beginner.slug,
        title: beginner.title,
        date: beginner.startAt,
        dateLabel: formatTaipeiDate(beginner.startAt),
        url: `/courses/${beginner.slug}`,
        enrollable: !!beginner.enrollOpen && !beginner.full,
        full: !!beginner.full,
        statusLabel: computeStatusLabel(beginner),
        ended: isEnded(beginner.startAt),
      };
      fallback.not_ready.url = fallback.beginner.url;
    }
    if (advanced) {
      fallback.advanced = {
        slug: advanced.slug,
        title: advanced.title,
        date: advanced.startAt,
        dateLabel: formatTaipeiDate(advanced.startAt),
        url: `/courses/${advanced.slug}`,
        enrollable: !!advanced.enrollOpen && !advanced.full,
        full: !!advanced.full,
        statusLabel: computeStatusLabel(advanced),
        ended: isEnded(advanced.startAt),
      };
    }
  } catch {
    // 任何錯誤都使用 fallback
  }

  return fallback;
}

/* ---------------- 推薦邏輯 ---------------- */

function computeBreakdown(input: QuickInput): PathBreakdown[] {
  return [
    { label: "角色契合度", score: ROLE_META[input.role].score, max: 3, note: ROLE_META[input.role].label },
    { label: "AI 使用經驗", score: EXPERIENCE_META[input.experience].score, max: 5, note: EXPERIENCE_META[input.experience].label },
    { label: "可交辦任務", score: READINESS_META[input.hasTask].score, max: 2, note: READINESS_META[input.hasTask].label },
    { label: "資料可取得", score: READINESS_META[input.hasData].score, max: 2, note: READINESS_META[input.hasData].label },
    { label: "組織支持", score: READINESS_META[input.hasSupport].score, max: 2, note: READINESS_META[input.hasSupport].label },
    { label: "治理基礎", score: READINESS_META[input.governance].score, max: 2, note: READINESS_META[input.governance].label },
    { label: "可投入時間", score: COMMITMENT_META[input.commitment].score, max: 2, note: COMMITMENT_META[input.commitment].label },
  ];
}

function decideLevel(
  fitResult: FitResult,
  input: QuickInput,
  diagnosis: DiagnosisResult | null
): CourseLevel {
  // 不推薦任何班級的門檻：連一天都無法投入，或完全沒有任務/經驗/資料
  if (
    input.commitment === "half" ||
    (input.experience === "none" && input.hasTask === "no" && input.hasData === "no")
  ) {
    return "not_ready";
  }

  // 若 course-fit 已經判定 not_ready，以它為準
  if (fitResult.match.level === "not_ready") return "not_ready";

  // 進階班信號：已管理多個 AI 員工，或已有單一 AI 員工+任務明確+治理基礎+完整兩天
  if (
    input.experience === "team_runner" ||
    (input.experience === "agent_builder" &&
      input.hasTask === "yes" &&
      input.governance !== "no" &&
      input.commitment === "two_days")
  ) {
    return "advanced";
  }

  // 若有五階診斷結果，且整體成熟度 >= 3.5，表示管理機制已有基礎，可上進階
  if (diagnosis && diagnosis.overallScore >= 3.5 && fitResult.readinessScore >= 60) {
    return "advanced";
  }

  // 若五階診斷顯示非常初階，即使有經驗也先從初階開始
  if (diagnosis && diagnosis.overallScore < 2.5 && fitResult.match.level === "advanced") {
    return "beginner";
  }

  return fitResult.match.level;
}

function buildPrep(input: QuickInput, level: CourseLevel): { text: string; done: boolean }[] {
  if (level === "advanced") {
    return [
      { text: "列出目前手上已經在運作的 AI 工具或 agent（即使只有一個）", done: input.experience !== "none" },
      { text: "帶一個想改成「多步驟協作」的 HR 流程來課堂上拆解", done: input.hasTask === "yes" },
      { text: "確認可以完整出席進階班，並在課後一週內開始實作", done: input.commitment === "two_days" },
      { text: "回顧你目前的治理做法（誰決定、誰檢查、出錯怎麼辦）", done: input.governance !== "no" },
    ];
  }

  if (level === "beginner") {
    return [
      { text: "寫下你工作中最想交出去的三件事（不用很完整，有方向即可）", done: input.hasTask !== "no" },
      { text: "準備一個付費版 AI 工具帳號（ChatGPT / Claude / Gemini 皆可）", done: input.experience !== "none" },
      { text: "確認可以完整出席一天初階班，並攜帶可連網筆電", done: input.commitment !== "half" },
      { text: "思考一個你常要重複回答的 HR 問題（例如新人常見問題）", done: input.hasData !== "no" },
    ];
  }

  // not_ready
  return [
    { text: "用 AI 工具實際完成一項工作任務（例如：改寫一封信、整理一份資料）", done: input.experience !== "none" },
    { text: "列出一個你確定想交給 AI 員工處理的具體任務", done: input.hasTask !== "no" },
    { text: "確認能取得這個任務需要的資料或範例", done: input.hasData !== "no" },
    { text: "與主管確認上完課後有時間把產出帶回公司試點", done: input.hasSupport !== "no" },
    { text: "確認能撥出至少 1 天完整課程時間", done: input.commitment !== "half" },
    { text: "完成一次 AI 員工管理學五階自評，看看哪一階需要先補", done: false },
  ];
}

function buildReason(
  level: CourseLevel,
  fitResult: FitResult,
  diagnosis: DiagnosisResult | null,
  hasGovernance: boolean
): string {
  if (level === "not_ready") {
    return "現階段直接上課比較吃力——不是你不適合，而是組織還沒準備好承接課堂產出。建議先完成預習清單，或預約一對一諮詢讓我們幫你判斷最適合的時機。";
  }
  if (level === "advanced") {
    let base = "你已經有單一 AI 員工的實作經驗，下一個瓶頸是「如何讓多個 AI 員工分工、交接、檢查」。進階班就是為這個階段設計的。";
    if (diagnosis && diagnosis.overallScore >= 3.5) {
      base += " 五階診斷顯示你的管理機制已有基礎，可以直接進入多代理人協作的設計。";
    } else if (hasGovernance) {
      base += " 你也有基本的治理做法，進階班能幫你把這些做法固化成可重複的產線。";
    }
    return base;
  }
  // beginner
  let base = "你已經具備基礎，但還沒有把 AI 從「對話工具」變成「可交辦工作的同事」。初階班會帶你完成這個轉換。";
  if (diagnosis && diagnosis.overallScore < 2.5) {
    base += " 五階診斷顯示管理面跟上還需要時間，建議先從「一個 AI 員工」跑完整個生命週期。";
  }
  return base;
}

function buildSummary(
  level: CourseLevel,
  readinessScore: number,
  course: CourseInfo,
  diagnosis: DiagnosisResult | null
): string {
  const diagHint = diagnosis
    ? ` 五階診斷成熟度 ${diagnosis.overallScore.toFixed(1)} 分（${diagnosis.overallLevel}）。`
    : "";
  if (level === "advanced") {
    return `你的準備度 ${readinessScore} 分。${diagHint}建議直接上進階班${course.date ? `（${course.dateLabel}）` : ""}；如果想先補穩基礎，初階班也可以當復習。`;
  }
  if (level === "beginner") {
    return `你的準備度 ${readinessScore} 分。${diagHint}建議先上初階班${course.date ? `（${course.dateLabel}）` : ""}，把「一個 AI 員工」的生命週期跑完整；進階班等你有 1–2 個 agent 上線後再上會更有收穫。`;
  }
  return `你的準備度 ${readinessScore} 分。${diagHint}建議先完成下方預習清單，再回來重測；也可以先預約一對一諮詢，讓我們協助判斷最適合的時間點。`;
}

/* ---------------- 主函式 ---------------- */

export function parseImportedCodes(text: string): ImportedInput {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const result: ImportedInput = {};
  for (const line of lines) {
    const cfMatch = line.match(/(cf1\d{6})/);
    const diagMatch = line.match(/(ae1\d{15})/);
    if (cfMatch) {
      result.courseFitCode = cfMatch[1];
    } else if (diagMatch) {
      result.diagnosisCode = diagMatch[1];
    }
  }
  return result;
}

export interface EvaluatePathInput {
  quick?: QuickInput;
  imported?: ImportedInput;
  courses: Record<CourseLevel, CourseInfo>;
}

export function evaluatePath({ quick, imported, courses }: EvaluatePathInput): PathResult {
  const sources: string[] = [];
  let fitInput: FitInput;
  let diagnosis: DiagnosisResult | null = null;
  let quickInput: QuickInput;

  if (imported) {
    const parsedCF = imported.courseFitCode ? decodeCourseFitCode(imported.courseFitCode) : null;
    const parsedDiag = imported.diagnosisCode ? decodeDiagnosisCode(imported.diagnosisCode) : null;

    if (!parsedCF) {
      throw new Error("匯入版至少需要一組有效的 course-fit 分數碼（cf1...）；AI 員工管理學五階分數碼為選填。");
    }
    fitInput = parsedCF;
    sources.push("匯入課程適配度自評分數碼");

    if (parsedDiag) {
      diagnosis = evaluateDiagnosis(parsedDiag);
      sources.push("匯入五階診斷分數碼");
    }

    // 如果有五階診斷，用它來推估 governance；否則中性
    let governance: QuickInput["governance"] = "partial";
    if (diagnosis) {
      if (diagnosis.overallScore >= 3.5) governance = "yes";
      else if (diagnosis.overallScore <= 1.5) governance = "no";
    }

    quickInput = {
      role: fitInput.role,
      experience: fitInput.experience,
      hasTask: fitInput.hasTask,
      hasData: fitInput.hasData,
      hasSupport: fitInput.hasSupport,
      commitment: fitInput.commitment,
      governance,
    };
  } else if (quick) {
    fitInput = {
      role: quick.role,
      experience: quick.experience,
      hasTask: quick.hasTask,
      hasData: quick.hasData,
      hasSupport: quick.hasSupport,
      commitment: quick.commitment,
    };
    quickInput = quick;
    sources.push("快速評估答案");
  } else {
    throw new Error("必須提供 quick 或 imported 輸入");
  }

  const fitResult = evaluateCourseFit(fitInput);
  const level = decideLevel(fitResult, quickInput, diagnosis);
  const course = courses[level];
  const breakdown = computeBreakdown(quickInput);
  const maxScore = breakdown.reduce((s, b) => s + b.max, 0);
  const rawScore = breakdown.reduce((s, b) => s + b.score, 0);
  const readinessScore = Math.round((rawScore / maxScore) * 100);

  return {
    level,
    title: course.title,
    slug: course.slug,
    dateLabel: course.dateLabel,
    ended: course.ended,
    reason: buildReason(level, fitResult, diagnosis, quickInput.governance !== "no"),
    summary: buildSummary(level, readinessScore, course, diagnosis),
    readinessScore,
    breakdown,
    prep: buildPrep(quickInput, level),
    cta: {
      primary: course.url,
      secondary: level === "advanced" ? courses.beginner.url : level === "beginner" ? courses.advanced.url : undefined,
    },
    sources,
  };
}

/* ---------------- 純文字報告 ---------------- */

export function pathReportText(result: PathResult): string {
  const lines: string[] = [];
  lines.push("【Agentic AI for HR 課程學習路徑推薦】");
  lines.push(`建議班級：${result.title}`);
  if (result.dateLabel) lines.push(`課程日期：${result.dateLabel}`);
  lines.push(`準備度：${result.readinessScore} 分`);
  lines.push("");
  lines.push(result.summary);
  lines.push("");
  lines.push("—— 為什麼這樣建議 ——");
  lines.push(result.reason);
  lines.push("");
  lines.push("—— 分項分數 ——");
  result.breakdown.forEach((b) => {
    lines.push(`${b.label}：${b.score}/${b.max} — ${b.note}`);
  });
  lines.push("");
  lines.push("—— 課前預習 / 準備清單 ——");
  result.prep.forEach((p) => {
    lines.push(`${p.done ? "✓" : "□"} ${p.text}`);
  });
  lines.push("");
  if (result.sources.length > 0) {
    lines.push(`資料來源：${result.sources.join("、")}`);
  }
  lines.push("（本報告由榕耀管顧課程學習路徑推薦器產出：https://rong-rise.com/course-path）");
  return lines.join("\n");
}

/* ---------------- 用於結果頁複製的緊湊碼 ---------------- */

export function encodePathSource(input: ImportedInput): string {
  const parts: string[] = [];
  if (input.courseFitCode) parts.push(input.courseFitCode);
  if (input.diagnosisCode) parts.push(input.diagnosisCode);
  return parts.join("\n");
}
