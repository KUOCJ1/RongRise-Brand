/**
 * 管理幅度反轉配置器（純函數規則引擎）
 *
 * 在解什麼：導 AI 之後，「編制該怎麼擺」沒人算得出來。
 * 傳統的管理幅度＝一位主管直屬幾個人；AI 員工進來之後，
 * 每一個同仁都變成帶兵的人——管理幅度從「只有主管那一層」，
 * 反轉到「每一層都有一個幅度」。
 *
 * 這支只做編制算術，不給分數、不排名：
 *   輸入：團隊總人數、主管人數、每位同仁平均帶幾個 AI 員工、AI 產出折算率
 *   產出：反轉後的組織形狀、有效管理幅度、三個情境的編制帳、要先過的三道門檻
 *
 * 每一個數字都是「情境推估」，不是實測：
 *   - AI 產出的折算率（aiYieldPct）是使用者自己填的假設，不是研究數據
 *   - 每位同仁每天要主管看的檢查點（reviewPerPersonPerDay）也是使用者填的
 *   - 三道門檻（SPAN_WARN / AGENT_COMFORT_MAX / REVIEW_LOAD_WARN）是本工具自訂的
 *     提示線，不是學術定論，也不是法規
 */

/** 一位主管直屬人數的提示線（工具自訂，不是行業定論） */
export const SPAN_WARN = 8;

/** 每位同仁帶幾個 AI 員工該分階段開的提示線（實務上 5–6 個算上手區間） */
export const AGENT_COMFORT_MAX = 6;

/** 每位主管每天要看的檢查點件數提示線 */
export const REVIEW_LOAD_WARN = 10;

/** AI 產出折算率高於這個數字，就要先問「你拿什麼當量尺」 */
export const YIELD_WARN = 70;

export const DEFAULTS = {
  headcount: 25,
  managers: 5,
  agentsPerPerson: 5,
  aiYieldPct: 50,
  reviewPerPersonPerDay: 2,
};

export interface SpanInputs {
  /** 團隊總人數（含主管，不含你自己） */
  headcount: number;
  /** 其中主管人數 */
  managers: number;
  /** 每位同仁平均帶幾個 AI 員工（把還沒在用的也算進去） */
  agentsPerPerson: number;
  /** 一個 AI 員工折算成幾個人的產能（0–100，%） */
  aiYieldPct: number;
  /** 每位同仁每天要主管看的檢查點件數 */
  reviewPerPersonPerDay: number;
}

export interface LadderRow {
  role: string;
  count: number;
  note: string;
}

export interface Scenario {
  key: "hold" | "same" | "double";
  title: string;
  line: string;
  note: string;
}

export interface SpanResult {
  inputs: SpanInputs;
  /** 非主管的同仁人數 */
  ic: number;
  /** 現況：每位主管直屬幾個人 */
  spanNow: number;
  /** 平均分配下，AI 員工總數 */
  agents: number;
  /** 工作單元＝同仁 ＋ AI 員工 */
  units: number;
  /** 反轉後：每位主管的有效管理幅度（單位數） */
  spanAfter: number;
  /** 產能倍數＝（主管數 ＋ 同仁數 ×（1 ＋ 每人 agent 數 × 折算率））÷ 總人數 */
  capacity: number;
  /** 人當量：同樣編制下團隊等於幾個人 */
  effectiveHeadcount: number;
  /** 同等工作量理論上需要的同仁數 */
  equalHeadcount: number;
  /** 理論上釋出的人數 */
  released: number;
  /** 釋出比例（%） */
  releasedPct: number;
  /** 要接 2 倍工作量，需要幾人 */
  needForDouble: number;
  /** 每位主管每天要看的檢查點件數 */
  reviewLoadPerManager: number;
  ladder: LadderRow[];
  scenarios: Scenario[];
  gates: string[];
  headline: string;
  summary: string;
  reportText: string;
}

const r0 = (n: number) => Math.round(n);
const r1 = (n: number) => Math.round(n * 10) / 10;

export function configureSpan(raw: SpanInputs): SpanResult {
  const headcount = Math.max(r0(raw.headcount), 1);
  const managers = Math.min(Math.max(r0(raw.managers), 0), Math.max(headcount - 1, 0));
  const agentsPerPerson = Math.max(r1(raw.agentsPerPerson), 0);
  const aiYieldPct = Math.min(Math.max(r1(raw.aiYieldPct), 0), 100);
  const reviewPerPersonPerDay = Math.max(r1(raw.reviewPerPersonPerDay), 0);

  const ic = Math.max(headcount - managers, 0);
  const spanNow = managers > 0 ? r1(ic / managers) : ic;
  const agents = r0(ic * agentsPerPerson);
  const units = ic + agents;
  const spanAfter = managers > 0 ? r1(units / managers) : units;

  // 不變量：capacityRaw 恆 ≥ 1（同仁的 AI 員工折算只會往上加），所以下面除以它不會爆。
  const capacityRaw = (managers + ic * (1 + agentsPerPerson * (aiYieldPct / 100))) / headcount;
  const capacity = r1(capacityRaw);
  const effectiveHeadcount = r0(managers + ic * (1 + agentsPerPerson * (aiYieldPct / 100)));
  const equalHeadcount = Math.max(r0(headcount / capacityRaw), 1);
  const released = headcount - equalHeadcount;
  const releasedPct = headcount > 0 ? r1((released / headcount) * 100) : 0;
  const needForDouble = Math.ceil((headcount * 2) / capacityRaw);
  const doubleDiff = needForDouble - headcount;
  // 每一位同仁每天產出 reviewPerPersonPerDay 件要直屬主管看的檢查點 → 主管的日負荷。
  // ＝ 直屬人數 × 每人件數；主管 0 人時直屬人數就是全體同仁，等於這份負荷落在你身上
  // （等同 ic × review ÷ max(managers, 1)，兩條路徑同一個數字）。
  const reviewLoadPerManager = r1(spanNow * reviewPerPersonPerDay);

  const ladder: LadderRow[] = [
    {
      role: "你",
      count: 1,
      note: managers > 0 ? `下面 ${managers} 位主管` : `沒有主管，直接帶 ${ic} 位同仁`,
    },
    {
      role: "主管",
      count: managers,
      note: managers > 0 ? `每位直屬 ${r1(spanNow)} 人` : "（沒填主管）",
    },
    {
      role: "同仁",
      count: ic,
      note: `每位平均帶 ${agentsPerPerson} 個 AI 員工`,
    },
    {
      role: "AI 員工",
      count: agents,
      note: "每一位都要有 JD、覆核人與退場條件",
    },
  ];

  const gates: string[] = [];

  if (agents === 0) {
    gates.push(
      "輸入的 AI 員工數是 0——這張表還沒開始反轉。想算反轉後，先把「每位同仁平均帶幾個 AI 員工」填成你要導的數字。"
    );
  }
  if (agentsPerPerson > AGENT_COMFORT_MAX) {
    gates.push(
      `每位同仁帶 ${agentsPerPerson} 個 AI 員工，超過一次上手的 ${AGENT_COMFORT_MAX} 個：JD、覆核人、檢查點通常會先漏。先開 2–3 個跑順，再往上加。`
    );
  }
  if (reviewLoadPerManager > REVIEW_LOAD_WARN) {
    gates.push(
      `每位主管每天要看的檢查點 ${reviewLoadPerManager} 件，超過提示線 ${REVIEW_LOAD_WARN} 件：會開始漏看。先拆一層、把能自動的檢查自動化，或把每人的 AI 員工數降下來。`
    );
  }
  if (aiYieldPct > YIELD_WARN) {
    gates.push(
      `AI 產出折算填了 ${aiYieldPct}%：先講清楚你拿什麼當量尺（件數？工時？）。沒有量尺的折算只是一個好看的數字。`
    );
  }
  if (managers === 0) {
    gates.push(
      `主管人數填 0——這張表把你算成直接帶 ${headcount} 個人。先填真的主管數再回來看，否則幅度會算得比實際大。`
    );
  } else if (spanNow > SPAN_WARN) {
    gates.push(
      `現況一位主管直屬 ${spanNow} 人，超過提示線 ${SPAN_WARN} 人：反轉前先把主管補齊，不然覆核會集中在一兩個人身上。`
    );
  }

  const scenarios: Scenario[] = [
    {
      key: "hold",
      title: "不增員",
      line: `${headcount} 人 ＋ ${agents} 個 AI 員工`,
      note: `以你填的折算率算，產能當量約 ${effectiveHeadcount} 人（${capacity} 倍）。同樣的人，接得住更多。`,
    },
    {
      key: "same",
      title: "同樣工作量",
      line: `理論上 ${equalHeadcount} 人就夠（少 ${released} 人）`,
      note:
        released > 0
          ? `等於 ${releasedPct}% 的人力當量。先想清楚剩下的人要做什麼——不然這張表只會被拿去做裁員。`
          : "目前折算率算下來，人力需求沒有下降。",
    },
    {
      key: "double",
      title: "工作量變 2 倍",
      line: `需要 ${needForDouble} 人（比現在${doubleDiff >= 0 ? `多 ${doubleDiff}` : `少 ${-doubleDiff}`} 人）`,
      note: "反轉不是為了省人，是為了不用「多接一倍就多雇一倍」。",
    },
  ];

  let headline: string;
  if (agents === 0) {
    headline = "還談不上反轉：AI 員工數是 0";
  } else if (capacity <= 1.02) {
    headline = "折算下來產能沒動：反轉只停在名單上";
  } else if (managers === 0 || spanNow > SPAN_WARN) {
    headline = `先把主管補齊：現在一位主管直屬 ${spanNow} 人`;
  } else if (reviewLoadPerManager > REVIEW_LOAD_WARN) {
    headline = `反轉會先卡在覆核：每位主管每天 ${reviewLoadPerManager} 件`;
  } else {
    headline = `同樣 ${headcount} 人，這一層可以多接 ${capacity} 倍的量`;
  }

  const summary =
    managers > 0
      ? `反轉後，一位主管的有效管理幅度從 ${spanNow} 人變成 ${spanAfter} 個工作單元（${ic} 位同仁 ＋ ${agents} 個 AI 員工）。` +
        `編制不動的話，團隊產能當量約 ${effectiveHeadcount} 人；同等工作量理論上 ${equalHeadcount} 人就夠。` +
        `以上是情境推估，不是實測——折算率是你填的假設。`
      : `沒有主管，這張表把 ${headcount} 人全算在你身上：${ic} 位同仁 ＋ ${agents} 個 AI 員工。` +
        `這通常不是你要的編制，先把主管人數填上。`;

  const lines = [
    `管理幅度反轉配置器｜情境推估（不是實測）`,
    "",
    "一、你填的假設",
    `  團隊總人數（含主管）：${headcount} 人`,
    `  其中主管：${managers} 人`,
    `  每位同仁平均帶 AI 員工：${agentsPerPerson} 個`,
    `  一個 AI 員工折算成幾個人的產能：${aiYieldPct}%`,
    `  每位同仁每天要主管看的檢查點：${reviewPerPersonPerDay} 件`,
    "",
    "二、現況",
    `  非主管同仁：${ic} 人`,
    `  每位主管直屬：${r1(spanNow)} 人`,
    "",
    "三、反轉後的形狀",
    `  你 → ${managers} 位主管 → ${ic} 位同仁 → ${agents} 個 AI 員工`,
    `  工作單元（人＋AI 員工）：${units} 個`,
    `  每位主管的有效管理幅度：${r1(spanNow)} → ${spanAfter} 個單位`,
    `  產能倍數：${capacity} 倍（＝（主管數 ＋ 同仁數 ×（1 ＋ 每人 AI 員工數 × 折算率））÷ 總人數；主管不帶 AI 員工）`,
    "",
    "四、三個情境",
    ...scenarios.map((s) => `  ${s.title}：${s.line}　${s.note}`),
    "",
    "五、要先過的門檻",
    ...(gates.length ? gates.map((g) => `  - ${g}`) : ["  （沒有觸發提示線）"]),
    "",
    "六、不能跟著反轉的三件事",
    "  - 核准權：誰能說不、誰簽名，一樣要有名字（見 /ai-decision-owner）",
    "  - 失敗定義：什麼算錯、幾次算失敗，寫在 JD 裡（見 /ai-agent-jd）",
    "  - 覆核紀錄：檢查了什麼、誰看的、怎麼改判，要留得下來（見 /ai-agent-performance-card）",
    "",
    "七、這張表怎麼算的",
    "  有效管理幅度＝（同仁數＋AI 員工數）÷ 主管數",
    "  產能倍數＝（主管數 ＋ 同仁數 ×（1 ＋ 每人 AI 員工數 × 折算率））÷ 總人數",
    "  主管不帶 AI 員工，所以只算同仁那一半的折算（AI 員工數＝同仁數 × 每人平均帶幾個）",
    "  折算率與檢查點件數都是使用者自填的假設；門檻是這支工具自訂的提示線，不是學術定論。",
    "",
    "出處：榕耀管顧｜https://rong-rise.com/ai-span-inversion",
  ];

  return {
    inputs: {
      headcount,
      managers,
      agentsPerPerson,
      aiYieldPct,
      reviewPerPersonPerDay,
    },
    ic,
    spanNow,
    agents,
    units,
    spanAfter,
    capacity,
    effectiveHeadcount,
    equalHeadcount,
    released,
    releasedPct,
    needForDouble,
    reviewLoadPerManager,
    ladder,
    scenarios,
    gates,
    headline,
    summary,
    reportText: lines.join("\n"),
  };
}

export function spanReportText(result: SpanResult): string {
  return result.reportText;
}
