/**
 * 人機協作會議紀錄品質檢查（純函數規則引擎）
 *
 * 為什麼是這四格：AI 進來開會之後，會議紀錄最常漏的不是結論，是四件事——
 *   人做什麼、AI 做什麼、失敗定義、核准權。
 * 四格沒寫，會後就會出現三種版本；有寫，決議才凍結得住。
 *
 * 計分：每格 0 / 1 / 2（缺 / 模糊 / 明確），換算成百分制。
 * 純規則、不懂語義：檢查的是「有沒有寫到」，不是「寫得對不對」。
 * 遇到否定句（尚未指派、待確認、TBD）算缺；若只是句尾一個短子句未定案，
 * 則把該格降為模糊並標出那一句提醒。
 */

export type DimensionKey = "human" | "ai" | "failure" | "approval";
export type DimensionScore = 0 | 1 | 2;
export type DimensionStatus = "明確" | "模糊" | "缺" | "不適用";
export type CheckLevel = "齊備" | "待補" | "有缺口";

export interface DimensionMeta {
  key: DimensionKey;
  label: string;
  question: string;
  why: string;
  howToFix: string;
  example: string;
}

export const DIMENSIONS: DimensionMeta[] = [
  {
    key: "human",
    label: "人做什麼",
    question: "誰負責哪一件事，寫得出名字或職稱嗎？",
    why: "沒有名字，就沒有人要在會後去追。",
    howToFix: "補一句「由 某某（職稱）負責 □□，□月□日前交」，一個人對一件事，不要寫「大家」。",
    example: "由 王小明（客服主管）負責整理客戶名單，12/18 前交出。",
  },
  {
    key: "ai",
    label: "AI 做什麼",
    question: "AI 產出什麼、範圍到哪裡為止？",
    why: "沒寫範圍，AI 會一路做到沒人預期的地方。",
    howToFix: "補一句「由 □□（AI／agent 名稱）產出 □□，只處理 □□ 範圍」。",
    example: "由 客服 agent 產出第一輪回覆草稿，範圍只到制式問答，不含退款承諾。",
  },
  {
    key: "failure",
    label: "失敗定義",
    question: "什麼情況算沒做好？",
    why: "沒有失敗定義，就沒人知道什麼時候該停下來修。",
    howToFix: "補一句可數的門檻：錯幾處、逾時多久、退回幾次算失敗。",
    example: "錯字或錯誤超過 3 處，或逾 1 天未回，即算失敗，退回重做。",
  },
  {
    key: "approval",
    label: "核准權",
    question: "誰是最後核准的人，超過什麼門檻要往上簽？",
    why: "沒有署名的人，出事時只能各說各話。",
    howToFix: "補一句「由 □□ 最後核准；超過 □□ 要 □□ 同意」。",
    example: "對外回覆由 行銷主管 最後核准；折讓超過 5% 要業務主管同意。",
  },
];

/** 補完順序：先指定核准權（出事找誰），再定義失敗（什麼時候該停），最後補人與 AI 的分工。 */
export const FIX_PRIORITY: DimensionKey[] = ["approval", "failure", "human", "ai"];

interface RuleSet {
  strong: RegExp[];
  weak: RegExp[];
}

const RULES: Record<DimensionKey, RuleSet> = {
  human: {
    strong: [
      /(?:由|請|指派|指定|交給|交代|委託|授權給)\s*(?:(?!廠商|客戶|客人|外部|對方|大家|各位|每個人)[^\s，。,]){1,16}\s*(?:負責|處理|執行|確認|審核|審閱|撰寫|整理|回覆|聯絡|寄送|檢查|修正|追蹤|擔當)/,
      /(?:(?!廠商|客戶|客人|外部|對方|大家|各位|每個人)[\u4e00-\u9fff]){2,4}\s*負責/,
      /人工(?:確認|覆核|審核|把關|處理|檢查|判斷)/,
      /(?:負責人|負責窗口|owner|當責)[：:\s]/i,
      /(?:責任歸屬|指派給|各自負責)/,
    ],
    weak: [/人工|人手|有人|同事|成員|團隊|部門|大家|分工|看過|審過|核過|確認過|檢查過|點過|誰負責/],
  },
  ai: {
    strong: [
      /(?:\b(?:AI|Agent|ChatGPT|Claude|Copilot|Gemini|bot)\b|機器人)[^。；\n]{0,16}(?:產出|生成|整理|摘要|回覆|分類|標記|寄送|草稿|起草|翻譯|抓取|比對|檢查|計算|建議|撰寫|處理|確認|審核|核准|簽核|校對)/i,
      /(?:由|交給|讓)\s*(?:AI|Agent|ChatGPT|Claude|Copilot|Gemini|bot|機器人)\s*(?:負責|產出|生成|整理|撰寫|起草|回覆|做|處理|確認|審核|核准)/i,
      /\b(?:AI|Agent|bot)\s*[：:]\s*\S/i,
      /(?:產出|生成|起草|摘要|翻譯|分類|回覆)[^。；\n]{0,6}(?:由|用)\s*(?:AI|Agent|ChatGPT|Claude|Copilot)/i,
    ],
    weak: [/\b(?:AI|Agent|ChatGPT|Claude|Copilot|Gemini|bot)\b|機器人|自動化|腳本|RPA|模型/i],
  },
  failure: {
    strong: [
      /失敗定義|失敗的定義|失敗條件|失敗標準|怎樣算失敗|什麼算失敗|算失敗|視為失敗|視同失敗|即屬失敗/,
      /驗收標準|驗收條件|通過標準|檢查點|檢查標準|品質標準|退件條件/,
      /(?:未達|不到|低於|高於|超過|少於|大於)[^。；\n]{0,12}(?:就|即|算|視為|退回|重做|重來)/,
      /(?:退回|退件|出錯|錯誤|異常|延遲|錯漏|遺漏)[^。；\n]{0,10}(?:就|即|算|視為)/,
      /(?:錯|錯字|錯誤)[^。；\n]{0,6}\d+\s*(?:處|次|個)[^。；\n]{0,8}(?:就|即|算|視為)/,
    ],
    weak: [/品質|正確率|準確率|時效|出錯|錯誤|返工|重工|退件|驗收|檢核|抽查|稽核|風險|檢查/],
  },
  approval: {
    strong: [
      /核准權|簽核權|核決權|覆核人|核准人|簽核人|批准人|放行人/,
      /(?:核准|簽核|核決|批准|放行|決行)[^。；\n]{0,12}(?:由|人|者|單位|負責)/,
      /(?:由|須經|要經|上呈)[^。；\n]{0,10}(?:核准|簽核|核決|批准|放行)/,
      /(?:超過|逾|高於|未達|低於)[^。；\n]{0,12}(?:要|須|需|得)[^。；\n]{0,8}(?:核准|簽核|同意|批准|放行)/,
    ],
    weak: [/核准|簽核|核決|批准|同意|審批|放行/],
  },
};

/** 否定句：講「還沒定」不算填了這一格。 */
const NEGATION =
  /(?:尚未|還沒|沒有)(?:指定|指派|訂定|定義|決定|確定|確認|寫|填|提到|約定|設定|定案?)|(?:沒有?|無(?!機))人(?:負責|指派|在|管|看)?|沒寫(?:負責|清楚|到)|未(?:定|指派|指定|確認)|待(?:確認|指派|補|定|討論|決定|回覆|研究|定案)|尚無(?:人|指定|定義)|(?:下次|之後|會後|改天|要|需|得)\s*再(?:談|討論|研究)|再(?:談|討論|研究)(?=\s|$|[。！？])|再看看|無法(?:確認|確定|決定)|TBD|\bN\/A\b/i;

/** 問句不算明確：問「誰負責」「要不要做」不是已經指派。 */
const QUESTION_LIKE = /[?？]|誰|嗎/;

export const MIN_CHARS = 30;
export const MAX_CHARS = 20000;

export interface DimensionResult extends DimensionMeta {
  score: DimensionScore;
  status: DimensionStatus;
  evidence: string | null;
  negatedEvidence: string | null;
}

export interface BasicCheck {
  key: string;
  label: string;
  passed: boolean;
  hint: string;
}

/** 紀錄基本盤：不計分，只提醒這四格之外最常缺的東西。 */
export const BASIC_CHECKS: { key: string; label: string; re: RegExp; hint: string }[] = [
  {
    key: "date",
    label: "會議日期",
    re: /\d{4}\s*[年\/\-.]\s*\d{1,2}|(?:1[0-2]|0?[1-9])\s*月\s*\d{1,2}\s*日|(?:^|\n)\s*\d{1,2}\s*[\/\-]\s*\d{1,2}/,
    hint: "補上日期，之後才對得出這條決議放了多久。",
  },
  {
    key: "attendees",
    label: "出席者",
    re: /出席|與會|參加|列席|參與者|主席/,
    hint: "補上出席者，才追得到當初是誰在場點頭的。",
  },
  {
    key: "decision",
    label: "決議",
    re: /決議|結論|決定了|共識|拍板/,
    hint: "補一句「本次決議」，沒有決議的紀錄就只是聊天。",
  },
  {
    key: "due",
    label: "期限",
    re: /截止|期限|deadline|(?:\d+\s*(?:天|日|週|個月)內)|(?:(?:本週|下週|月底|年底|週[一二三四五])\s*前)|\d{1,2}\/\d{1,2}\s*(?:前|以前|之前)/i,
    hint: "補上期限，沒有時間的任務等於沒有指派。",
  },
];

export interface MeetingNotesResult {
  ok: boolean;
  tooShortMessage: string | null;
  totalChars: number;
  sentenceCount: number;
  aiInvolved: boolean;
  earned: number;
  possible: number;
  score: number;
  level: CheckLevel;
  headline: string;
  summary: string;
  dims: DimensionResult[];
  fixFirst: DimensionKey[];
  basics: BasicCheck[];
  report: string;
}

function truncate(s: string, n = 72): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/** 把會議紀錄切成句子：換行、句號、問號、驚嘆號、分號都算斷點；行首的條列符號先剝掉。 */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine
      .replace(/^\s*(?:[-*•·]|\d+[.、)）]|[（(]\d+[)）])\s*/, "")
      .trim();
    if (!line) continue;
    let buf = "";
    for (const ch of line) {
      buf += ch;
      if ("。！？!?；;".includes(ch)) {
        const s = buf.trim();
        if (s.length >= 2) out.push(s);
        buf = "";
      }
    }
    const rest = buf.trim();
    if (rest.length >= 2) out.push(rest);
  }
  return out;
}

/** 一個句子再切成子句（只切逗號；頓號留著，「由王小明、陳怡君負責」才不會被切斷）。 */
export function splitClauses(sentence: string): string[] {
  return sentence
    .split(/[，,]/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

/**
 * 判斷「人做什麼」前先把 AI 當主詞的片段剝掉：
 * 「由客服 agent 負責回覆客戶」是 AI 的任務，不該算成人的。
 */
const AI_ACTOR_PHRASE =
  /(?:(?:主管|經理|總監|負責人|窗口|專案經理|PM|老闆|執行長|董事長|處長|組長|科長|店長|廠長|客服|業務|會計|財務|法務|人資|HR|MIS|工程師|編輯|設計師|行銷|採購|營運|助理)\s*)?(?:AI|Agent|agent|bot|ChatGPT|Claude|Copilot|Gemini|機器人)(?:\s*(?:主管|經理|總監|專員|人員|團隊|部門|秘書|助理|小幫手|窗口|客服|業務|編輯|翻譯|工程師|設計師|會計|法務))*\s*(?:負責|處理|執行|做|產出|生成|撰寫|寫|回覆|整理|檢查|計算|確認|審核|核准|簽核|校對)?/g;

function analyzeDim(
  key: DimensionKey,
  sentences: string[],
  aiInvolved: boolean
): DimensionResult {
  const meta = DIMENSIONS.find((d) => d.key === key)!;
  if (key === "ai" && !aiInvolved) {
    return {
      ...meta,
      score: 0,
      status: "不適用",
      evidence: null,
      negatedEvidence: null,
    };
  }

  const rules = RULES[key];
  let strong: string | null = null;
  let strongPending: string | null = null;
  let weak: string | null = null;
  let negated: string | null = null;

  for (const sentence of sentences) {
    const clauses = splitClauses(sentence);
    const lastClause = clauses[clauses.length - 1] ?? "";
    // 句尾只掛一句很短的不確定子句（「還沒定」「細節待確認」）→ 前面的指派只算模糊；
    // 不確定的子句自己有主詞（「決議：預算待確認」）就不連坐。
    const trailingPending =
      clauses.length >= 2 && lastClause.length <= 10 && NEGATION.test(lastClause);

    for (const rawClause of clauses) {
      const clause =
        key === "human" ? rawClause.replace(AI_ACTOR_PHRASE, " ").trim() : rawClause;
      if (clause.length < 2) continue;

      let sm = rules.strong.some((r) => r.test(clause));
      const wm = sm || rules.weak.some((r) => r.test(clause));
      if (!wm) continue;

      if (NEGATION.test(clause)) {
        if (!negated) negated = clause;
        continue;
      }
      if (QUESTION_LIKE.test(clause)) sm = false; // 問句只算模糊，不算已經指派

      if (sm) {
        if (trailingPending && clause !== lastClause) {
          if (!strongPending) strongPending = clause;
          if (!negated) negated = lastClause;
        } else if (!strong) {
          strong = clause;
        }
      } else if (!weak) {
        weak = clause;
      }
    }
  }

  const negatedEvidence = negated ? truncate(negated) : null;
  if (strong) {
    return { ...meta, score: 2, status: "明確", evidence: truncate(strong), negatedEvidence };
  }
  const fuzzy = strongPending ?? weak;
  if (fuzzy) {
    return { ...meta, score: 1, status: "模糊", evidence: truncate(fuzzy), negatedEvidence };
  }
  return { ...meta, score: 0, status: "缺", evidence: null, negatedEvidence };
}

function evaluateBasics(text: string): BasicCheck[] {
  return BASIC_CHECKS.map((b) => ({
    key: b.key,
    label: b.label,
    passed: b.re.test(text),
    hint: b.hint,
  }));
}

function emptyResult(text: string, aiInvolved: boolean, message: string): MeetingNotesResult {
  return {
    ok: false,
    tooShortMessage: message,
    totalChars: text.trim().length,
    sentenceCount: 0,
    aiInvolved,
    earned: 0,
    possible: 0,
    score: 0,
    level: "有缺口",
    headline: "",
    summary: "",
    dims: [],
    fixFirst: [],
    basics: [],
    report: "",
  };
}

export function evaluateMeetingNotes(
  text: string,
  opts: { aiInvolved?: boolean; today?: string } = {}
): MeetingNotesResult {
  const aiInvolved = opts.aiInvolved !== false;
  const trimmed = text.trim();
  if (trimmed.length < MIN_CHARS) {
    return emptyResult(
      text,
      aiInvolved,
      `貼上的內容不到 ${MIN_CHARS} 字，請貼一段完整的會議紀錄（至少要有決議或分工）。`
    );
  }

  const clipped = trimmed.length > MAX_CHARS ? trimmed.slice(0, MAX_CHARS) : trimmed;
  const sentences = splitSentences(clipped);
  const dims = DIMENSIONS.map((d) => analyzeDim(d.key, sentences, aiInvolved));

  const scored = dims.filter((d) => d.status !== "不適用");
  const earned = scored.reduce((n, d) => n + d.score, 0);
  const possible = scored.length * 2;
  const score = possible > 0 ? Math.round((earned / possible) * 100) : 0;

  const missing = dims.filter((d) => d.status === "缺");
  const fuzzy = dims.filter((d) => d.status === "模糊");
  const numWord = ["零", "一", "二", "三", "四"][scored.length] ?? String(scored.length);
  const activeLabels = scored.map((d) => d.label).join("、");

  const fixFirst = [...missing, ...fuzzy]
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      return FIX_PRIORITY.indexOf(a.key) - FIX_PRIORITY.indexOf(b.key);
    })
    .map((d) => d.key);

  let level: CheckLevel;
  let headline: string;
  let summary: string;

  if (missing.length === 0 && fuzzy.length === 0) {
    level = "齊備";
    headline = `${numWord}格都寫到了`;
    summary = `${activeLabels}都寫到明確的層級（${score} 分）。發出去之前，再對一次名字與數字是不是現場真的講定的。`;
  } else if (missing.length === 0) {
    level = "待補";
    headline = `${fuzzy.length} 格只寫到一半`;
    summary = `${numWord}格都提到了，但 ${fuzzy.map((d) => d.label).join("、")} 還停在「有講到」的層級。補上名字或門檻，這份紀錄才擋得住會後各說各話。`;
  } else {
    level = "有缺口";
    headline = `還缺 ${missing.length} 格：${missing.map((d) => d.label).join("、")}`;
    const first = dims.find((d) => d.key === fixFirst[0])!;
    summary = `這份紀錄發出去，會後大概會出現不只一種版本。最少先把「${first.label}」補起來，再談其他。`;
  }

  const basics = evaluateBasics(clipped);

  const result: MeetingNotesResult = {
    ok: true,
    tooShortMessage: null,
    totalChars: trimmed.length,
    sentenceCount: sentences.length,
    aiInvolved,
    earned,
    possible,
    score,
    level,
    headline,
    summary,
    dims,
    fixFirst,
    basics,
    report: "",
  };
  result.report = buildReport(result, opts.today ?? todayTaipei());
  return result;
}

function todayTaipei(): string {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
    d.getUTCDate()
  ).padStart(2, "0")}`;
}

const MARK: Record<DimensionStatus, string> = {
  明確: "✓",
  模糊: "!",
  缺: "✗",
  不適用: "-",
};

export function buildReport(r: MeetingNotesResult, today: string): string {
  const lines: string[] = [];
  lines.push(`人機協作會議紀錄檢查｜${today}`);
  lines.push(`分數：${r.score}/100（${r.level}）`);
  lines.push("");

  for (const d of r.dims) {
    lines.push(`${MARK[d.status]} ${d.label}（${d.status}）`);
    if (d.evidence) lines.push(`   證據：「${d.evidence}」`);
    if (d.negatedEvidence) lines.push(`   但這句是未定案：「${d.negatedEvidence}」`);
    if (d.status === "缺" || d.status === "模糊") lines.push(`   補法：${d.howToFix}`);
  }

  lines.push("");
  if (r.fixFirst.length) {
    lines.push("先補這幾格（照順序）：");
    r.fixFirst.slice(0, 4).forEach((k, i) => {
      const d = r.dims.find((x) => x.key === k)!;
      lines.push(`  ${i + 1}. ${d.label}——${d.howToFix}`);
    });
  } else {
    lines.push("沒有要補的格子。發出去之前對一次名字與數字。");
  }

  lines.push("");
  lines.push("紀錄基本盤（不計分）：");
  lines.push(
    "  " +
      r.basics
        .map((b) => `${b.passed ? "✓" : "✗"} ${b.label}`)
        .join("　")
  );
  const failedBasics = r.basics.filter((b) => !b.passed);
  for (const b of failedBasics) lines.push(`  - ${b.label}：${b.hint}`);

  lines.push("");
  const rowCount = r.aiInvolved ? 4 : 3;
  lines.push(`可以直接貼進會議紀錄的${rowCount === 4 ? "四" : "三"}行：`);
  lines.push("  - 人：＿＿＿＿負責＿＿＿＿，＿＿前交。");
  if (r.aiInvolved) {
    lines.push("  - AI：＿＿＿＿產出＿＿＿＿，範圍只到＿＿＿＿。");
  }
  lines.push("  - 失敗定義：＿＿＿＿以上即算失敗，退回重做。");
  lines.push("  - 核准權：＿＿＿＿最後核准；超過＿＿＿＿要＿＿＿＿同意。");
  lines.push("");
  lines.push("規則只檢查「有沒有寫到」，不判斷內容對不對；貼完請自己再讀一次。");
  lines.push("出處：榕耀管顧｜https://rong-rise.com/ai-meeting-notes-check/");
  return lines.join("\n");
}
