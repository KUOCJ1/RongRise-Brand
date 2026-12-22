/**
 * AI 員工職務說明書產生器（純函數規則引擎）
 *
 * 在解什麼：應徵人類員工會先有 JD，開一個 AI 員工卻常常只有一句
 * 「它會幫我們回訊息」。沒有 JD，就沒有任務邊界、沒有失敗定義、
 * 沒有覆核人——出事時才發現每個人都以為別人會看。
 *
 * 這支把「五階生命週期」第一階（招募）產品化：
 *   輸入 agent 名稱／任務範圍／接觸資料／對外影響 → 產出可貼進 SOP 的 JD。
 *
 * 規則（寫死、可驗算）：
 *   出錯後果 = 取「資料敏感度 × 對外影響」最重的一格（見 deriveConsequence）
 *   授權上限 = 與 AI 員工績效檢核卡同一張表（MAX_LEVEL_BY_CONSEQUENCE）
 *              後果低→最高 L4／中→最高 L3／高→最高 L2
 *   六個入職欄位 = 績效檢核卡的六項檢核（失敗定義／檢查紀錄／覆核人／
 *                  版本紀錄／修正紀錄／使用量），口徑只此一份
 *
 * 不是評分工具：它不給分數、不排名，只把欄位補齊並指出還缺哪一格。
 */

import {
  LEVELS,
  MAX_LEVEL_BY_CONSEQUENCE,
  type AuthorizationLevel,
} from "./ai-agent-performance-card.ts";

export type { AuthorizationLevel };

export type DataSensitivity = "public" | "internal" | "personal";
export type ExternalImpact = "none" | "reply" | "represent";
export type Consequence = "low" | "mid" | "high";

export const DATA_SENSITIVITIES: { key: DataSensitivity; label: string }[] = [
  { key: "public", label: "公開資料（官網、公開文章、公開新聞）" },
  { key: "internal", label: "內部文件（會議紀錄、SOP、內部數據）" },
  { key: "personal", label: "個資或機敏資料（客戶名單、履歷、薪資、合約）" },
];

export const EXTERNAL_IMPACTS: { key: ExternalImpact; label: string }[] = [
  { key: "none", label: "不對外：只產出草稿給內部用" },
  { key: "reply", label: "對外回覆：訊息會直接送到客戶或訪客眼前" },
  { key: "represent", label: "代表公司：以公司名義對外發布或承諾" },
];

export const CONSEQUENCE_LABEL: Record<Consequence, string> = {
  low: "低",
  mid: "中",
  high: "高",
};

export const CONSEQUENCE_DESC: Record<Consequence, string> = {
  low: "錯了當場改得回來",
  mid: "要人花時間補救",
  high: "對外看得到，或要花大成本才救得回來",
};

/**
 * 出錯後果：資料敏感度 × 對外影響，取最重的一格。
 *   對外代表                     → 高（不論資料）
 *   對外回覆 + 個資或機敏資料    → 高
 *   對外回覆 或 個資或機敏資料   → 中
 *   其他（不對外、公開或內部）   → 低
 */
export function deriveConsequence(
  data: DataSensitivity,
  impact: ExternalImpact
): Consequence {
  if (impact === "represent") return "high";
  if (impact === "reply" && data === "personal") return "high";
  if (impact === "reply" || data === "personal") return "mid";
  return "low";
}

/** 每一級授權這份 JD 要寫明的兩件事：能做什麼、什麼要人核准 */
export interface LevelDuty {
  duty: string;
  approval: string;
}

export const LEVEL_DUTY: Record<AuthorizationLevel, LevelDuty> = {
  L1: {
    duty: "只出建議，人決定並執行",
    approval: "每一件產出都要覆核人看過才拿出去用",
  },
  L2: {
    duty: "可自行執行，錯了可以回頭",
    approval: "可逆的動作不逐件核准；覆核人看檢查紀錄，對外送出前看過",
  },
  L3: {
    duty: "會做出回不去的動作，錯了要人補救或額外審批",
    approval: "不可逆的動作要事前核准；實驗性變更先小範圍試",
  },
  L4: {
    duty: "以公司名義對外，講出的話綁住公司",
    approval: "對外發布前一律人工核准，且要具名授權",
  },
};

/** 對齊 AI 員工績效檢核卡的六項入職欄位 */
export interface IntakeField {
  key: string;
  label: string;
  filled: boolean;
  /** 上路後才會有內容的欄位（不是缺口，之後回填） */
  later?: boolean;
  note: string;
}

export interface JdInputs {
  agentName: string;
  purpose: string;
  inScope: string[];
  outOfScope: string[];
  dataSensitivity: DataSensitivity;
  externalImpact: ExternalImpact;
  level: AuthorizationLevel;
  reviewerName: string;
  checkpoints: string[];
  retireCondition: string;
  /** 台北日期 YYYY-MM-DD，測試可覆寫 */
  today?: string;
}

export interface JdResult {
  inputs: JdInputs;
  consequence: Consequence;
  maxRank: number;
  ceilingLabel: string;
  overCeiling: boolean;
  warnings: string[];
  gaps: string[];
  intake: IntakeField[];
  jdText: string;
}

function taipeiToday(override?: string): string {
  if (override) return override;
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((s) => s.replace(/^\s*(?:[-•·*]|\d+[.、)])\s*/, "").trim())
    .filter(Boolean);
}

export function buildJd(inputs: JdInputs): JdResult {
  const consequence = deriveConsequence(inputs.dataSensitivity, inputs.externalImpact);
  const maxRank = MAX_LEVEL_BY_CONSEQUENCE[consequence];
  const ceiling = LEVELS.find((l) => l.rank === maxRank)!;
  const levelMeta = LEVELS.find((l) => l.key === inputs.level)!;
  const overCeiling = levelMeta.rank > maxRank;
  const dataLabel = DATA_SENSITIVITIES.find((d) => d.key === inputs.dataSensitivity)!.label;
  const impactLabel = EXTERNAL_IMPACTS.find((e) => e.key === inputs.externalImpact)!.label;
  const today = taipeiToday(inputs.today);

  const warnings: string[] = [];
  const gaps: string[] = [];

  if (overCeiling) {
    warnings.push(
      `授權 ${levelMeta.label} 高於這個後果能接受的最高一級（${ceiling.label}）。先降回這一級，或先把對外影響／資料敏感度降下來。`
    );
  }
  if (!inputs.reviewerName.trim()) {
    gaps.push("沒有具名覆核人——出事時找不到人。");
  }
  if (inputs.outOfScope.length === 0) {
    gaps.push("沒有寫「不做什麼」——邊界只有一邊，範圍會越做越大。");
  }
  if (inputs.checkpoints.length === 0) {
    gaps.push("沒有檢查點——沒有抽查，就只剩出包才發現。");
  }

  const intake: IntakeField[] = [
    {
      key: "failureDef",
      label: "失敗定義",
      filled: true,
      note: "本 JD 第四節已寫三行：什麼算錯、誰來判定、錯了怎麼處理。",
    },
    {
      key: "checkRecord",
      label: "檢查紀錄",
      filled: inputs.checkpoints.length > 0,
      note: inputs.checkpoints.length
        ? "本 JD 第六節列了檢查點。"
        : "開工前要補一句抽查頻率與紀錄放哪裡。",
    },
    {
      key: "reviewer",
      label: "覆核人",
      filled: inputs.reviewerName.trim().length > 0,
      note: inputs.reviewerName.trim()
        ? `具名覆核人：${inputs.reviewerName.trim()}。`
        : "開工前把覆核人的名字寫上（不是職稱、不是流程節點）。",
    },
    {
      key: "version",
      label: "版本紀錄",
      filled: true,
      note: "本 JD 末端有版本欄，改版時填上哪一版、改什麼、為什麼改。",
    },
    {
      key: "fixes",
      label: "修正紀錄",
      filled: false,
      later: true,
      note: "上路後才會有紀錄；壞過一次就記一次，修兩次沒好就停用重寫。",
    },
    {
      key: "usage",
      label: "使用量",
      filled: false,
      later: true,
      note: "上路後第一個月開始看：每週真的有人在叫它做事嗎。",
    },
  ];

  const retire = inputs.retireCondition.trim()
    ? [inputs.retireCondition.trim()]
    : [
        "連續兩週沒有人用，或任務本身已經停掉。",
        "同一個錯修過兩次還沒好——停用、重寫，不要再打補丁。",
      ];

  const inScope = inputs.inScope.length ? inputs.inScope : ["（未填）"];
  const outOfScope = inputs.outOfScope.length
    ? inputs.outOfScope
    : ["（未填——這是缺口，範圍只有一邊）"];
  const checkpoints = inputs.checkpoints.length ? inputs.checkpoints : ["（未填）"];
  const reviewer = inputs.reviewerName.trim() || "（未填——沒有具名的人）";
  const purpose =
    inputs.purpose.trim() ||
    `${inputs.agentName}負責 ${inputs.inScope[0] ?? "（未填任務範圍）"}。`;
  const duty = LEVEL_DUTY[inputs.level];

  const lines = [
    `AI 員工職務說明書｜${today}`,
    "",
    `職稱：${inputs.agentName}`,
    `職務目的：${purpose}`,
    "",
    "一、任務邊界",
    "  做什麼：",
    ...inScope.map((s) => `    - ${s}`),
    "  不做什麼：",
    ...outOfScope.map((s) => `    - ${s}`),
    "",
    "二、會接觸到什麼資料",
    `  ${dataLabel}`,
    "",
    "三、對外影響與授權",
    `  對外影響：${impactLabel}`,
    `  出錯後果：${CONSEQUENCE_LABEL[consequence]}（${CONSEQUENCE_DESC[consequence]}）`,
    `  授權等級：${levelMeta.label}——${levelMeta.desc}`,
    `  這份授權能做什麼：${duty.duty}`,
    `  要人核准的動作：${duty.approval}`,
    `  這個後果能接受的最高一級：${ceiling.label}`,
    "",
    "四、失敗定義",
    "  什麼算錯：產出不對（錯、漏、假）／該做沒做／做了不在上面的範圍。",
    `  誰來判定：覆核人 ${reviewer}。`,
    "  錯了怎麼處理：退回重做並記一筆；同一個錯修兩次還沒好，停用重寫。",
    "",
    "五、核准權與覆核人",
    `  覆核人：${reviewer}`,
    `  核准權：${duty.approval}`,
    "",
    "六、檢查點",
    ...checkpoints.map((s) => `  - ${s}`),
    "",
    "七、退場條件",
    ...retire.map((s) => `  - ${s}`),
    "",
    "八、入職時要留的六個欄位（對齊 AI 員工績效檢核卡）",
    ...intake.map((f) => {
      const mark = f.later ? "○（上路後）" : f.filled ? "✓" : "□";
      return `  ${mark} ${f.label}——${f.note}`;
    }),
    "",
    "版本紀錄",
    `  v1 初版｜${today}｜建立這份職務說明書。改版就往下加一行：哪一版、改什麼、為什麼改。`,
    "",
    "出處：榕耀管顧｜https://rong-rise.com/ai-agent-jd",
  ];

  return {
    inputs,
    consequence,
    maxRank,
    ceilingLabel: ceiling.label,
    overCeiling,
    warnings,
    gaps,
    intake,
    jdText: lines.join("\n"),
  };
}

export function jdText(result: JdResult): string {
  return result.jdText;
}
