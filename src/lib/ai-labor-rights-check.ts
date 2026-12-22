/**
 * AI 勞權指引自檢表（純函數規則引擎）
 *
 * 對照：勞動部《雇主運用人工智慧之勞動權益保障指引》（2026-12-15 發布）
 *   五項原則：透明化／隱私及個人資料保護／人為決策與監督／勞資溝通與對話／就業權益維護與再就業
 *   附錄 3（第 63–64 頁）風險評估填寫範本：招募階段用 AI 整理履歷、摘要面試、比對條件
 *
 * 五問，不給分數、不排名：每一問只回「到位／半套／缺」＋「要補的那一句」。
 * 指引沒有罰則、也未新增法定義務，所以這支不是法遵評分機，是一張待辦清單。
 *
 * 設計原則：
 *   - 狀態只有三種，門檻寫成常數，頁面文案直接引用
 *   - 「要補的那一句」是可以直接貼進 SOP 的句子，不是建議方向
 *   - 對外一律標明：非法律意見、指引未增法定義務
 */

export type Status = "到位" | "半套" | "缺";

export type ItemKey = "decisions" | "finalDecider" | "notice" | "recheck" | "records";

export interface ItemOption {
  value: 0 | 1 | 2;
  label: string;
}

export interface ItemMeta {
  key: ItemKey;
  label: string;
  question: string;
  /** 對應指引哪一條 */
  ref: string;
  why: string;
  options: ItemOption[];
  /** 狀態不是「到位」時要補的那一句（可直接貼進 SOP） */
  fix: string;
}

export const ITEMS: ItemMeta[] = [
  {
    key: "decisions",
    label: "哪些決策用到 AI",
    question: "公司裡哪些人事決策有 AI 參與，列得出清單嗎？",
    ref: "原則一 透明化；附錄 3 第 1 項（使用 AI 之目的、範圍與預期成果）",
    why: "連哪個流程用了 AI 都講不出來，後面的告知、覆核、紀錄都無從談起。",
    options: [
      { value: 2, label: "有清單：哪個流程、AI 做哪一段、產出交給誰" },
      { value: 1, label: "知道有在用，但沒列過清單" },
      { value: 0, label: "不確定有沒有" },
    ],
    fix: "招募流程使用 AI 協助整理履歷、摘要面試紀錄及比對職缺基本條件；AI 僅提供輔助資訊，錄取與否由人資人員及用人主管依個案判斷。",
  },
  {
    key: "finalDecider",
    label: "最終決定者",
    question: "每一類決策，誰是最終決定的人？",
    ref: "原則三 人為決策與監督；指引：AI 僅作為輔助工具，不直接將其分析結果作為決策依據",
    why: "「由人資審核」不是名字。沒有人名，出事時找不到人負責。",
    options: [
      { value: 2, label: "每一類決策都寫得出具名的人" },
      { value: 1, label: "只寫到職稱或部門" },
      { value: 0, label: "沒有寫，AI 結果直接拿來用" },
    ],
    fix: "AI 產出的履歷分析、條件比對或其他建議僅供人員參考，不直接作為錄取或不錄取的最終決定；最終決定由＿＿＿（具名）依個案情形審核並負最終責任。",
  },
  {
    key: "notice",
    label: "有沒有告知",
    question: "求職者或員工知不知道流程裡有 AI？",
    ref: "原則一 透明化；附錄 3 第 5 項（向求職者說明招募流程中有使用 AI 輔助）",
    why: "沒告知，就算結果公平，也會被當成黑箱。",
    options: [
      { value: 2, label: "招募頁、面試通知或內部公告有書面說明" },
      { value: 1, label: "有口頭講過，沒有書面" },
      { value: 0, label: "沒有說明" },
    ],
    fix: "本公司在招募流程使用 AI 輔助整理履歷、摘要面試紀錄及比對基本條件，AI 產出僅供人員參考，不直接作為錄取決定。",
  },
  {
    key: "recheck",
    label: "有疑義時誰重審",
    question: "對 AI 結果有疑義時，有沒有人重審、多久回覆？",
    ref: "原則三 人為決策與監督；導入後（二）反映及人工覆核機制",
    why: "指引寫的是「反映及人工覆核機制」：要有管道，也要有人處理。",
    options: [
      { value: 2, label: "有管道，寫明誰重審、多久回覆" },
      { value: 1, label: "有管道，但沒寫誰處理" },
      { value: 0, label: "沒有管道" },
    ],
    fix: "求職者或員工如對 AI 分析結果有疑義，可向＿＿＿（窗口）反映，由＿＿＿（具名）於＿個工作日內重新檢視及覆核並回覆。",
  },
  {
    key: "records",
    label: "紀錄存哪裡",
    question: "AI 建議、人為覆核、最終決定的紀錄，存在哪裡？",
    ref: "導入後（五）資料安全與紀錄留存：AI 建議、人為覆核、最終決定與申訴回覆紀錄",
    why: "指引寫的是決策紀錄要含「AI 建議、人為覆核、最終決定」三段，不是只留結果。",
    options: [
      { value: 2, label: "固定位置，三段都留（AI 建議、覆核、最終決定）" },
      { value: 1, label: "有存，但散在各處或只留結果" },
      { value: 0, label: "沒存" },
    ],
    fix: "招募決策紀錄保存於＿＿＿（位置），內容包含 AI 建議、人為覆核意見與最終決定，保存＿年。",
  },
];

export const STATUS_META: Record<Status, { label: string; desc: string }> = {
  到位: { label: "到位", desc: "寫得出來、找得到人、有紀錄" },
  半套: { label: "半套", desc: "有做一半，但撐不住一次質疑" },
  缺: { label: "缺", desc: "沒有，或出事才發現" },
};

export function statusOf(v: 0 | 1 | 2): Status {
  if (v >= 2) return "到位";
  if (v >= 1) return "半套";
  return "缺";
}

export interface CheckInputs {
  company?: string;
  scene?: string;
  answers: Record<ItemKey, 0 | 1 | 2>;
  today?: string;
}

export interface ItemResult {
  key: ItemKey;
  label: string;
  question: string;
  ref: string;
  why: string;
  answerLabel: string;
  value: 0 | 1 | 2;
  status: Status;
  fix: string | null;
}

export interface CheckResult {
  inputs: CheckInputs;
  items: ItemResult[];
  counts: Record<Status, number>;
  headline: string;
  summary: string;
  missing: string[];
  todoLines: string[];
  reportText: string;
}

function taipeiToday(override?: string): string {
  if (override) return override;
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

export function evaluateCheck(inputs: CheckInputs): CheckResult {
  const items: ItemResult[] = ITEMS.map((m) => {
    const value = inputs.answers[m.key];
    const status = statusOf(value);
    return {
      key: m.key,
      label: m.label,
      question: m.question,
      ref: m.ref,
      why: m.why,
      answerLabel: m.options.find((o) => o.value === value)?.label ?? "",
      value,
      status,
      fix: status === "到位" ? null : m.fix,
    };
  });

  const counts: Record<Status, number> = { 到位: 0, 半套: 0, 缺: 0 };
  for (const it of items) counts[it.status] += 1;

  const missing = items.filter((i) => i.status !== "到位").map((i) => i.label);
  const todoLines = items.filter((i) => i.fix).map((i) => `${i.label}：${i.fix}`);

  let headline: string;
  let summary: string;
  if (missing.length === 0) {
    headline = "五格都寫得出來，這份可以直接拿來對指引";
    summary =
      "五項都到位。下一步是每年重看一次：換了工具、換了流程或換了決策，這五格要跟著改。";
  } else if (counts["缺"] >= 3) {
    headline = `五格裡有 ${counts["缺"]} 格是空的`;
    summary = `五項有 ${counts["到位"]} 項到位、${counts["半套"]} 項半套、${counts["缺"]} 項缺。先補「缺」的那幾句——指引要的是把誰負責寫出來，不是買一套系統。`;
  } else {
    headline = `還有 ${missing.length} 格沒寫完`;
    summary = `五項有 ${counts["到位"]} 項到位、${counts["半套"]} 項半套、${counts["缺"]} 項缺。還沒到位的是：${missing.join("、")}。下面每一句可以直接貼進 SOP，把底線填上名字。`;
  }

  const today = taipeiToday(inputs.today);
  const lines = [
    `AI 勞權指引自檢表｜${today}`,
    ...(inputs.company ? [`對象：${inputs.company}`] : []),
    ...(inputs.scene ? [`使用場景：${inputs.scene}`] : []),
    "",
    `五項：到位 ${counts["到位"]}／半套 ${counts["半套"]}／缺 ${counts["缺"]}`,
    "",
    "逐項：",
    ...items.map((i) => `  [${i.status}] ${i.label}——${i.answerLabel}`),
    "",
    ...(todoLines.length ? ["要補的句子（可直接貼進 SOP）：", ...todoLines.map((t) => `  - ${t}`), ""] : []),
    "對照：勞動部《雇主運用人工智慧之勞動權益保障指引》2026-12-15 發布（五項原則與附錄 3 風險評估範本）。",
    "本表僅供自檢，不是法律意見；指引未新增法定義務、無罰則。",
    "出處：榕耀管顧｜https://rong-rise.com/ai-labor-rights-check",
  ];

  return {
    inputs,
    items,
    counts,
    headline,
    summary,
    missing,
    todoLines,
    reportText: lines.join("\n"),
  };
}
