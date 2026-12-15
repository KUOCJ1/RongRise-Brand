/**
 * AI 員工績效檢核卡（純函數規則引擎）
 *
 * 在解什麼：AI agent 做得「好不好」很容易憑印象說話，因為根本沒有紀錄。
 * 這張卡先問「有沒有紀錄可以評」，再問六項結構，最後只給四種判定——
 * 擴大、修、刪（含「先補紀錄」）。
 *
 * 六項檢核（每項 0/1/2 分，滿分 12）：
 *   失敗定義、檢查紀錄、覆核人、版本紀錄、修正紀錄、使用量
 *
 * 判定順序（寫死、可驗算）：
 *   1. 修正紀錄 0（修過兩次以上還沒好）→ 刪（重寫）
 *   2. 使用量 0（幾乎沒人在用）        → 刪
 *   3. 失敗定義與檢查紀錄都是 0        → 先補紀錄
 *   4. 授權等級高於出錯後果能接受的最高一級 → 修（降一級）
 *   5. 六項全部 2 分（100 分）          → 擴大
 *   6. 其他                            → 修
 *
 * 授權上限會依出錯後果收緊（見 MAX_LEVEL_BY_CONSEQUENCE）：
 *   後果低 → 最高 L4／中 → 最高 L3／高 → 最高 L2
 *   到上限不算錯，但不能再往上放（擴大時只加範圍）。
 *
 * 設計原則：
 *   - 分數只用來決定「要不要繼續投資」，不是排名
 *   - 沒有紀錄就不打分數——那是印象，不是績效
 *   - 門檻寫成常數，頁面文案直接引用，不出現第二套數字
 */

export type CheckScore = 0 | 1 | 2;

export type CheckKey =
  | "failureDef"
  | "checkRecord"
  | "reviewer"
  | "version"
  | "fixes"
  | "usage";

export type AuthorizationLevel = "L1" | "L2" | "L3" | "L4";
export type Consequence = "low" | "mid" | "high";
export type Decision = "擴大" | "修" | "刪" | "先補紀錄";
export type CheckLevel = "到位" | "半套" | "缺";

export interface CheckOption {
  value: CheckScore;
  label: string;
}

export interface CheckMeta {
  key: CheckKey;
  label: string;
  question: string;
  why: string;
  options: CheckOption[];
}

export const CHECKS: CheckMeta[] = [
  {
    key: "failureDef",
    label: "失敗定義",
    question: "「什麼算錯」有寫下來嗎？",
    why: "沒有定義，錯誤只能事後憑印象吵架。",
    options: [
      { value: 2, label: "有，寫下來，連誰來判定都寫了" },
      { value: 1, label: "有講過，但沒寫下來" },
      { value: 0, label: "沒有，錯了才發現" },
    ],
  },
  {
    key: "checkRecord",
    label: "檢查紀錄",
    question: "產出有沒有被檢查，而且留下紀錄？",
    why: "我們自己的 13 天實驗裡，7 件錯有 6 件是檢查設在錯的位置——機器都在線，看的是錯的地方。",
    options: [
      { value: 2, label: "有紀錄，最近的抽查都對得上" },
      { value: 1, label: "有跑檢查，但沒留下紀錄" },
      { value: 0, label: "沒在檢查，或檢查沒在看出包的地方" },
    ],
  },
  {
    key: "reviewer",
    label: "覆核人",
    question: "有沒有一個寫得出名字、而且能說不的人？",
    why: "流程節點不等於負責的人。出事時要多一個具名的人可以講話。",
    options: [
      { value: 2, label: "有具名覆核人，他可以直接擋下來" },
      { value: 1, label: "只有職稱或流程節點，找不到人" },
      { value: 0, label: "沒有覆核人" },
    ],
  },
  {
    key: "version",
    label: "版本紀錄",
    question: "改過什麼、改哪一版，查得到嗎？",
    why: "考評綁版本，不綁日曆。查不到上一版，就分不出是它退步還是環境變了。",
    options: [
      { value: 2, label: "有紀錄：哪一版、改什麼、為什麼改" },
      { value: 1, label: "改過，但沒記改了什麼" },
      { value: 0, label: "沒有版本紀錄" },
    ],
  },
  {
    key: "fixes",
    label: "修正紀錄",
    question: "壞的時候，修了幾次才處理掉？",
    why: "修兩次沒好，第三次補丁只會把失敗紀錄一起餵回去，越修越歪。",
    options: [
      { value: 2, label: "沒壞過，或壞過一次就修好" },
      { value: 1, label: "修過一次，還沒完全好" },
      { value: 0, label: "修過兩次以上，還沒解" },
    ],
  },
  {
    key: "usage",
    label: "使用量",
    question: "真的有人在用它嗎？",
    why: "沒有人用的工具不會變好，只會讓簡報上多一個 AI 員工。",
    options: [
      { value: 2, label: "幾乎每天在用，沒有它工作會卡" },
      { value: 1, label: "每週用幾次" },
      { value: 0, label: "幾乎沒人在用" },
    ],
  },
];

export interface LevelMeta {
  key: AuthorizationLevel;
  label: string;
  desc: string;
  rank: number;
}

/** 授權四級（與研究專刊《人類與 AI 的授權悖論》一致） */
export const LEVELS: LevelMeta[] = [
  { key: "L1", label: "L1 建議", desc: "AI 只出建議，人決定", rank: 1 },
  { key: "L2", label: "L2 可逆執行", desc: "AI 執行，錯了可以回頭", rank: 2 },
  { key: "L3", label: "L3 不可逆執行", desc: "錯了要人補救，或要額外審批", rank: 3 },
  { key: "L4", label: "L4 對外代表", desc: "以公司名義對外", rank: 4 },
];

export interface ConsequenceMeta {
  key: Consequence;
  label: string;
  short: string;
}

export const CONSEQUENCES: ConsequenceMeta[] = [
  { key: "low", label: "低：錯了當場改得回來", short: "低" },
  { key: "mid", label: "中：要人花時間補救", short: "中" },
  { key: "high", label: "高：對外看得到，或要花大成本才救得回來", short: "高" },
];

export interface CardInputs {
  agentName: string;
  scope: string;
  level: AuthorizationLevel;
  consequence: Consequence;
  checks: Record<CheckKey, CheckScore>;
}

export interface CheckResult {
  key: CheckKey;
  label: string;
  question: string;
  answerLabel: string;
  score: CheckScore;
  max: number;
  level: CheckLevel;
}

export interface CardResult {
  inputs: CardInputs;
  score: number;
  decision: Decision;
  headline: string;
  summary: string;
  checks: CheckResult[];
  fixItems: string[];
  nextSteps: string[];
  authorizationNote: string | null;
  expandThreshold: string;
  retireConditions: string[];
  cardText: string;
}

export const MAX_SCORE = 12;

/** 各種出錯後果能接受的最高授權等級（超過就是過高） */
export const MAX_LEVEL_BY_CONSEQUENCE: Record<Consequence, number> = {
  low: 4,
  mid: 3,
  high: 2,
};

/** 每項缺口對應的具體動作 */
export const FIX_ACTIONS: Record<CheckKey, string> = {
  failureDef: "寫下失敗定義：什麼算錯、誰來判定、錯了怎麼處理（三行就夠）。",
  checkRecord: "把檢查設在產出的地方：每批抽 5 件看，紀錄放固定一頁，不是只看有沒有跑。",
  reviewer: "寫上覆核人的名字——具名，而且他能直接說不。",
  version: "補版本紀錄：哪一版、改了什麼、為什麼改，寫在同一個檔。",
  fixes: "這次修完要說得出用什麼證明它好了；沒有證據，就不算修好。",
  usage: "去問原本該用它的人：是不知道、不好用，還是不需要。",
};

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function levelOf(score: CheckScore): CheckLevel {
  if (score >= 2) return "到位";
  if (score >= 1) return "半套";
  return "缺";
}

export function scorePercent(checks: Record<CheckKey, CheckScore>): number {
  const total = CHECKS.reduce((s, c) => s + checks[c.key], 0);
  return Math.round((clamp(total, 0, MAX_SCORE) / MAX_SCORE) * 100);
}

/** 授權等級相對於出錯後果是否過高（超過該後果的上限）；到上限則不能再往上放 */
export function authorizationGap(
  level: AuthorizationLevel,
  consequence: Consequence
): { over: boolean; note: string | null; atCeiling: boolean; maxRank: number } {
  const meta = LEVELS.find((l) => l.key === level)!;
  const maxRank = MAX_LEVEL_BY_CONSEQUENCE[consequence];
  const consShort = CONSEQUENCES.find((c) => c.key === consequence)!.short;
  const capMeta = LEVELS.find((l) => l.rank === maxRank)!;
  if (meta.rank > maxRank) {
    return {
      over: true,
      note: `授權 ${meta.label} × 出錯後果${consShort}：這個後果最多只能到 ${capMeta.label}。`,
      atCeiling: false,
      maxRank,
    };
  }
  return { over: false, note: null, atCeiling: meta.rank >= maxRank, maxRank };
}

export function evaluateCard(inputs: CardInputs, today?: string): CardResult {
  const { checks, level, consequence } = inputs;

  const checkResults: CheckResult[] = CHECKS.map((meta) => {
    const score = checks[meta.key];
    const answerLabel = meta.options.find((o) => o.value === score)?.label ?? "";
    return {
      key: meta.key,
      label: meta.label,
      question: meta.question,
      answerLabel,
      score,
      max: 2,
      level: levelOf(score),
    };
  });

  const score = scorePercent(checks);
  const gaps = checkResults.filter((c) => c.score < 2);
  const fixItems = gaps.map((g) => `${g.label}：${FIX_ACTIONS[g.key]}`);
  const auth = authorizationGap(level, consequence);

  const levelMeta = LEVELS.find((l) => l.key === level)!;
  const consShort = CONSEQUENCES.find((c) => c.key === consequence)!.short;

  let decision: Decision;
  let headline: string;
  let summary: string;
  let nextSteps: string[];

  if (checks.fixes === 0) {
    decision = "刪";
    headline = "修過兩次還沒好，該重寫，不該再補";
    summary = `六項檢核 ${score} 分。這一支壞了兩次以上還沒解，第三次補丁只會把失敗紀錄一起餵回模型。把它停掉，用同一份任務範圍重新起一支，並把失敗定義帶過去。`;
    nextSteps = [
      "先停用：把它的授權降回 L1，或直接關掉，不要再接新任務。",
      "留下一頁失敗紀錄：這兩次修了什麼、為什麼沒好。",
      "用原本的任務範圍重開一支，第一版就把失敗定義與檢查點寫進去。",
    ];
  } else if (checks.usage === 0) {
    decision = "刪";
    headline = "幾乎沒人在用，留著只是名單上多一個 AI 員工";
    summary = `六項檢核 ${score} 分。沒有人用的工具不會變好，只會讓簡報上多一個 AI 員工。兩週內沒有人回頭用，就關掉。`;
    nextSteps = [
      "先問三個原本該用它的人：為什麼不用——不知道、不好用，還是不需要。",
      "如果是不知道，補一次示範；是不好用，回到上面最弱的那一項修。",
      "兩週內沒有人回頭用，就關掉，把力氣留給下一支。",
    ];
  } else if (checks.failureDef === 0 && checks.checkRecord === 0) {
    decision = "先補紀錄";
    headline = "沒有紀錄，就沒有績效可打";
    summary = `失敗定義與檢查紀錄都是空的——這時候打的分數是印象，不是績效。先花兩週把「什麼算錯、誰來看」寫下來，再回來填這張卡。`;
    nextSteps = [
      "寫下三行失敗定義：什麼算錯、誰來判定、錯了怎麼處理。",
      "設一個檢查點：每批產出抽 5 件看，紀錄放固定一頁。",
      "兩週後回來重填這張卡，那時候的分數才算數。",
    ];
  } else if (auth.over) {
    decision = "修";
    headline = "授權等級高於出錯後果";
    const capLevel = LEVELS.find((l) => l.rank === auth.maxRank)!;
    summary = `${score} 分，但這一支是 ${levelMeta.label}，出錯後果是「${consShort}」——這個後果最多只能到 ${capLevel.label}。先降回這一級，再談其他。`;
    nextSteps = [
      `先降到 ${capLevel.label}（這個後果能接受的最高一級）：${capLevel.desc}。`,
      "抽查最近 10 件產出，把錯誤歸類，看有沒有共同的模式。",
      ...fixItems.slice(0, 2),
    ];
  } else if (gaps.length === 0) {
    decision = "擴大";
    headline = "這一季可以放大了";
    summary = `六項檢核 ${score} 分，失敗定義與檢查紀錄都在，所以敢評。${
      auth.atCeiling
        ? "可以加任務範圍，但授權已經到這個後果能接受的最高一級，不要再往上放。"
        : "可以加任務範圍，或放一級授權——但擴大時要重寫失敗定義，因為邊界變了。"
    }`;
    nextSteps = [
      auth.atCeiling
        ? "只加任務範圍，不要放授權（已到這個後果能接受的最高一級）。"
        : "加範圍或放一級授權，一次只動一個。",
      "擴大前重寫失敗定義，把新的邊界寫進去。",
      "擴大後兩週內抽查一次，確認錯誤率沒有跟著放大。",
    ];
  } else {
    decision = "修";
    const top = gaps[0];
    headline = "先修，再談擴大";
    summary = `${score} 分。最弱的是「${top.label}」——${top.answerLabel}。把這一項補上，下一季再看要不要放大。`;
    nextSteps = fixItems.length ? fixItems.slice(0, 3) : ["六項都到位，改成每季抽樣 5 件，確認紀錄不是寫好看的。"];
  }

  const missing = gaps.map((g) => g.label);
  const expandThreshold = missing.length
    ? `六項都要到 2 分（目前 ${score}/100），且授權等級與出錯後果相稱，才判「擴大」。還差：${missing.join("、")}。`
    : auth.over
    ? "六項都已到位，但授權等級高於出錯後果——先把授權降回相稱的等級，下一季再判「擴大」。"
    : `六項全部 2 分（${score}/100）——這季的判定就是「擴大」${
        auth.atCeiling ? "（授權已在這個後果的上限，只加範圍）" : ""
      }；下一季維持六項到位，放大後失敗定義要跟著改。`;

  const retireConditions = [
    "幾乎沒人在用（使用量 0）",
    "修過兩次還沒好（該重寫，不是再補）",
    "這個任務已經停了（這題工具不會問，要你自己確認）",
  ];

  const cardText = buildCardText({
    inputs,
    score,
    decision,
    checkResults,
    nextSteps,
    expandThreshold,
    retireConditions,
    authorizationNote: auth.note,
    today,
  });

  return {
    inputs,
    score,
    decision,
    headline,
    summary,
    checks: checkResults,
    fixItems,
    nextSteps,
    authorizationNote: auth.note,
    expandThreshold,
    retireConditions,
    cardText,
  };
}

export function buildCardText(args: {
  inputs: CardInputs;
  score: number;
  decision: Decision;
  checkResults: CheckResult[];
  nextSteps: string[];
  expandThreshold: string;
  retireConditions: string[];
  authorizationNote?: string | null;
  today?: string;
}): string {
  const { inputs, score, decision, checkResults, nextSteps, expandThreshold, retireConditions } = args;
  const levelMeta = LEVELS.find((l) => l.key === inputs.level)!;
  const consMeta = CONSEQUENCES.find((c) => c.key === inputs.consequence)!;
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const today =
    args.today ??
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
      d.getUTCDate()
    ).padStart(2, "0")}`;

  const mark = (lv: CheckLevel) => (lv === "到位" ? "✓" : lv === "半套" ? "!" : "✗");
  const rows = checkResults.map(
    (c) => `  ${mark(c.level)} ${c.label}（${c.level}）${c.answerLabel}`
  );

  return [
    `AI 員工績效檢核卡｜${today}`,
    "",
    `AI 員工：${inputs.agentName || "（未填）"}`,
    `任務範圍：${inputs.scope || "（未填）"}`,
    `授權等級：${levelMeta.label}`,
    `出錯後果：${consMeta.label}`,
    "",
    `判定：${decision}（${score}/100）`,
    ...(args.authorizationNote ? ["", `授權提醒：${args.authorizationNote}`] : []),
    "",
    "六項檢核：",
    ...rows,
    "",
    "這一季要做的事：",
    ...nextSteps.map((s, i) => `  ${i + 1}. ${s}`),
    "",
    `擴大的門檻：${expandThreshold}`,
    "刪的條件：",
    ...retireConditions.map((r) => `  - ${r}`),
    "",
    "每季填一次，填完再決定留不留。",
    "出處：榕耀管顧｜https://rong-rise.com/ai-agent-performance-card",
  ].join("\n");
}

export function reportText(result: CardResult): string {
  return result.cardText;
}
