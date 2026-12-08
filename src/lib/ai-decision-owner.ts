/**
 * AI 人事決策覆核人盤點（純函數規則引擎）
 *
 * 為什麼是這四類：招募淘汰、考績、升遷、資遣——涉及勞工重大權益，
 * 也是勞動部「AI 運用與勞工權益保障指引」點名不能全交給演算法的地方。
 *
 * 為什麼是三題：指定人（有名字）、否決權（能不能說不）、紀錄（有沒有留下理由）。
 * 三題任一為 0 就是缺口；只有「有人名 + 能說不 + 留理由」才算到位。
 *
 * 模型刻意保守且透明：每題 0/1/2 分，每類滿分 6 分，四類加權後換算 0–100。
 * 權重反映影響範圍（資遣 > 考績 > 招募淘汰 > 升遷），不反映法律責任高低。
 */

export type OwnerScore = 0 | 1 | 2;
export type DecisionKey = "termination" | "performance" | "hiring" | "promotion";
export type Level = "到位" | "半套" | "空";

export interface CategoryInput {
  owner: OwnerScore;
  veto: OwnerScore;
  record: OwnerScore;
}

export type OwnerInputs = Record<DecisionKey, CategoryInput>;

export interface CategoryMeta {
  key: DecisionKey;
  label: string;
  why: string;
  weight: number;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: "termination",
    label: "資遣與不續約",
    why: "不可逆，也最容易被質疑動機。沒有署名的人，事後只能各說各話。",
    weight: 1.3,
  },
  {
    key: "performance",
    label: "考績與獎酬",
    why: "影響收入與升遷順序，偏見最容易在這裡被放大。",
    weight: 1.15,
  },
  {
    key: "hiring",
    label: "招募與履歷淘汰",
    why: "量最大、最常全自動，也最難解釋「為什麼是他不是我」。",
    weight: 1.0,
  },
  {
    key: "promotion",
    label: "升遷與調動",
    why: "爭議較少，但一旦出事，通常是制度問題不是個人問題。",
    weight: 0.85,
  },
];

export const OWNER_OPTIONS = [
  { value: 2 as OwnerScore, label: "有，寫得出名字與職稱" },
  { value: 1 as OwnerScore, label: "只有職稱或部門，沒指定到人" },
  { value: 0 as OwnerScore, label: "沒有，AI 或系統直接決定" },
];

export const VETO_OPTIONS = [
  { value: 2 as OwnerScore, label: "可以，他能直接擋下來" },
  { value: 1 as OwnerScore, label: "可以，但要先問上面的" },
  { value: 0 as OwnerScore, label: "不行，他的角色只是簽名" },
];

export const RECORD_OPTIONS = [
  { value: 2 as OwnerScore, label: "有，留下理由與依據" },
  { value: 1 as OwnerScore, label: "只留結果，沒留理由" },
  { value: 0 as OwnerScore, label: "沒有紀錄，或只有系統 log" },
];

export interface CategoryResult extends CategoryMeta {
  score: number;
  max: number;
  pct: number;
  level: Level;
  gaps: string[];
}

export interface Priority {
  key: DecisionKey;
  label: string;
  reason: string;
}

export interface OwnerResult {
  inputs: OwnerInputs;
  score: number;
  level: Level;
  categories: CategoryResult[];
  priorities: Priority[];
  actions: string[];
  headline: string;
  summary: string;
  onePager: string;
}

const GAP_TEXT: Record<keyof CategoryInput, Record<number, string>> = {
  owner: {
    0: "沒有人名：AI 或系統直接決定",
    1: "只有職稱或部門，出事找不到人",
  },
  veto: {
    0: "覆核者沒有否決權，只是簽名",
    1: "要否決得先問上面，等於沒有授權",
  },
  record: {
    0: "沒有留理由，只剩結果",
    1: "只留結果，沒留判斷依據",
  },
};

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function levelOf(pct: number): Level {
  if (pct >= 85) return "到位";
  if (pct >= 55) return "半套";
  return "空";
}

export function evaluateDecisionOwner(inputs: OwnerInputs, today: string): OwnerResult {
  const categories: CategoryResult[] = CATEGORIES.map((meta) => {
    const v = inputs[meta.key];
    const score = v.owner + v.veto + v.record;
    const max = 6;
    const pct = Math.round((score / max) * 100);
    const gaps: string[] = [];
    (["owner", "veto", "record"] as (keyof CategoryInput)[]).forEach((field) => {
      if (v[field] < 2) gaps.push(GAP_TEXT[field][v[field]]);
    });
    return { ...meta, score, max, pct, level: levelOf(pct), gaps };
  });

  const weightSum = CATEGORIES.reduce((s, c) => s + c.weight, 0);
  const weighted = categories.reduce((s, c) => s + (c.score / c.max) * c.weight, 0);
  const score = Math.round((weighted / weightSum) * 100);
  const level = levelOf(score);

  const priorities: Priority[] = categories
    .filter((c) => c.score < c.max)
    .map((c) => ({
      key: c.key,
      label: c.label,
      reason:
        c.gaps[0] ??
        `${c.label}還有 ${c.max - c.score} 分沒補滿`,
    }))
    .sort((a, b) => {
      const ca = categories.find((c) => c.key === a.key)!;
      const cb = categories.find((c) => c.key === b.key)!;
      return (6 - ca.score) * ca.weight < (6 - cb.score) * cb.weight ? 1 : -1;
    })
    .slice(0, 3);

  const actions: string[] = [];
  const noName = categories.filter((c) => inputs[c.key].owner === 0);
  const noVeto = categories.filter((c) => inputs[c.key].veto === 0);
  const noRecord = categories.filter((c) => inputs[c.key].record === 0);

  if (noName.length) {
    actions.push(
      `先把名字補上：${noName.map((c) => c.label).join("、")}這幾類，指定一位具名主管，寫進職務說明，不要只寫部門。`
    );
  }
  if (noVeto.length) {
    actions.push(
      `把否決權寫清楚：${noVeto.map((c) => c.label).join("、")}的覆核人要能直接擋，不用先請示；否則他只是在蓋章。`
    );
  }
  if (noRecord.length) {
    actions.push(
      `留理由，不只留結果：被刷掉、被評低、被資遣的那一次，寫下三行判斷依據，事後才解釋得出來。`
    );
  }
  if (actions.length === 0) {
    actions.push("四類都有人名、有否決權、有紀錄。下一步是抽樣：每季抽 5 件，看覆核人有沒有真的看過。");
  }
  if (score >= 85) {
    actions.push("維持：把這張清單放進新人訓練，讓每個接位的人知道自己簽的是什麼。");
  } else if (score < 55) {
    actions.push("別急著買工具：先把四格的人名寫出來，再談系統怎麼配合。");
  }

  const gapCount = categories.filter((c) => c.score < 6).length;
  const headline =
    level === "到位"
      ? "四類都有人負責"
      : level === "半套"
      ? `${gapCount} 類決策的覆核還是半套`
      : "多數決策還沒有人真正負責";

  const summary =
    level === "到位"
      ? `覆核完整度 ${score} 分。四類決策都有人名、能不能說不也寫清楚了，接下來要驗的是「有沒有真的在看」。`
      : level === "半套"
      ? `覆核完整度 ${score} 分。有幾類只做到一半——通常是有流程節點，但沒有指定人、或那個人不能說不。`
      : `覆核完整度 ${score} 分。目前的狀態比較像「把決定交給系統」，不是「把決定交給一個負責的人」。`;

  const onePager = buildOnePager(categories, priorities, today);

  return { inputs, score, level, categories, priorities, actions, headline, summary, onePager };
}

export function buildOnePager(
  categories: CategoryResult[],
  priorities: Priority[],
  today: string
): string {
  const rows = categories.map((c, i) => {
    return [
      `${i + 1}. ${c.label}`,
      `   覆核人（寫名字）：＿＿＿＿＿＿＿＿`,
      `   能不能說不：□可以，直接擋　□要先問上面　□不行，只是簽名`,
      `   有沒有留理由：□有　□只有結果　□沒有`,
      `   目前判定：${c.level}（${c.score}/6）`,
    ].join("\n");
  });

  const todo = priorities.length
    ? priorities.map((p, i) => `${i + 1}) ${p.label}——${p.reason}`).join("\n")
    : "四類都到位，改成每季抽樣 5 件檢查。";

  return [
    `AI 人事決策覆核清單（${today} 產出）`,
    "",
    "規則：這四類決策，每一類都要有一個寫得出名字的人，而且他能說不。",
    "",
    ...rows,
    "",
    "優先補位：",
    todo,
    "",
    "出處：榕耀管顧｜https://rong-rise.com/ai-decision-owner",
  ].join("\n");
}

export function reportText(result: OwnerResult): string {
  return [
    result.onePager,
    "",
    `覆核完整度：${result.score}/100（${result.level}）`,
    "",
    "建議動作：",
    ...result.actions.map((a, i) => `${i + 1}. ${a}`),
  ].join("\n");
}
