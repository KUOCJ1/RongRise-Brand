import assert from "node:assert";
import { describe, it } from "node:test";
import {
  AGENT_COMFORT_MAX,
  REVIEW_LOAD_WARN,
  SPAN_WARN,
  YIELD_WARN,
  configureSpan,
  type SpanInputs,
} from "./span-inversion.ts";

function base(over: Partial<SpanInputs> = {}): SpanInputs {
  return {
    headcount: 25,
    managers: 5,
    agentsPerPerson: 5,
    aiYieldPct: 50,
    reviewPerPersonPerDay: 2,
    ...over,
  };
}

describe("span-inversion", () => {
  it("基準情境：25 人／5 主管／每人 5 個 AI 員工／折算 50%", () => {
    const r = configureSpan(base());
    assert.strictEqual(r.ic, 20);
    assert.strictEqual(r.spanNow, 4);
    assert.strictEqual(r.agents, 100);
    assert.strictEqual(r.units, 120);
    assert.strictEqual(r.spanAfter, 24);
    assert.strictEqual(r.capacity, 3);
    assert.strictEqual(r.effectiveHeadcount, 75);
    assert.strictEqual(r.equalHeadcount, 8);
    assert.strictEqual(r.released, 17);
    assert.strictEqual(r.releasedPct, 68);
    assert.strictEqual(r.needForDouble, 17);
    assert.strictEqual(r.reviewLoadPerManager, 8);
    assert.strictEqual(r.gates.length, 0);
    assert.ok(r.headline.includes("3 倍"));
  });

  it("有效管理幅度＝工作單元 ÷ 主管數（不是只算人）", () => {
    const r = configureSpan(base());
    assert.strictEqual(r.spanAfter, Math.round((r.units / r.inputs.managers) * 10) / 10);
    assert.ok(r.spanAfter > r.spanNow);
  });

  it("產能倍數只算同仁那一半（主管不帶 AI 員工）", () => {
    const r = configureSpan(base());
    // (5 主管 + 20 同仁 × 3.5) ÷ 25 = 3
    assert.strictEqual(r.capacity, 3);
    assert.strictEqual(
      r.effectiveHeadcount,
      Math.round(r.inputs.managers + r.ic * (1 + (r.inputs.agentsPerPerson * r.inputs.aiYieldPct) / 100))
    );
    // 主管佔比越高，整體倍數越低
    const r2 = configureSpan(base({ managers: 10, headcount: 25 }));
    assert.ok(r2.capacity < r.capacity);
  });

  it("三個情境的數字互為一致（不增員／同工作量／2 倍量）", () => {
    const r = configureSpan(base());
    assert.deepStrictEqual(
      r.scenarios.map((s) => s.key),
      ["hold", "same", "double"]
    );
    assert.strictEqual(r.equalHeadcount, Math.round(r.inputs.headcount / r.capacity));
    assert.strictEqual(r.needForDouble, Math.ceil((r.inputs.headcount * 2) / r.capacity));
    assert.ok(r.scenarios[1].line.includes(`少 ${r.released} 人`));
  });

  it("AI 員工數 0：明說還沒開始反轉，不給倍數", () => {
    const r = configureSpan(base({ agentsPerPerson: 0 }));
    assert.strictEqual(r.agents, 0);
    assert.strictEqual(r.capacity, 1);
    assert.strictEqual(r.released, 0);
    assert.ok(r.headline.includes("AI 員工數是 0"));
    assert.ok(r.gates.some((g) => g.includes("AI 員工數是 0")));
  });

  it("折算率 0：產能有 AI 員工但沒動，headline 要講實話", () => {
    const r = configureSpan(base({ aiYieldPct: 0 }));
    assert.strictEqual(r.agents, 100);
    assert.strictEqual(r.capacity, 1);
    assert.ok(r.headline.includes("產能沒動"));
  });

  it("折算率超過提示線就觸發門檻（量尺要先講清楚）", () => {
    const r = configureSpan(base({ aiYieldPct: YIELD_WARN + 10 }));
    assert.ok(r.gates.some((g) => g.includes(`${YIELD_WARN + 10}%`)));
  });

  it("每人 AI 員工數超過上限：分階段開", () => {
    const r = configureSpan(base({ agentsPerPerson: AGENT_COMFORT_MAX + 2 }));
    assert.ok(r.gates.some((g) => g.includes(`${AGENT_COMFORT_MAX} 個`)));
  });

  it("覆核負荷超過提示線：headline 改講覆核，並給 3 條出路", () => {
    const r = configureSpan(base({ reviewPerPersonPerDay: 3 }));
    assert.strictEqual(r.reviewLoadPerManager, 12);
    assert.ok(r.reviewLoadPerManager > REVIEW_LOAD_WARN);
    assert.ok(r.headline.includes("覆核"));
    const gate = r.gates.find((g) => g.includes("檢查點"))!;
    assert.ok(gate.includes("拆一層"));
  });

  it("沒有主管：把所有人算在你身上，並提醒先補主管", () => {
    const r = configureSpan(base({ managers: 0 }));
    assert.strictEqual(r.ic, 25);
    assert.strictEqual(r.spanNow, 25);
    assert.strictEqual(r.agents, 125);
    assert.strictEqual(r.spanAfter, 150);
    // 主管 0 人＝覆核負荷落在你身上：25 位同仁 × 每人每天 2 件
    assert.strictEqual(r.reviewLoadPerManager, 50);
    assert.ok(r.gates.some((g) => g.includes("主管人數填 0")));
    assert.ok(r.headline.includes("先把主管補齊"));
  });

  it("主管數超過總人數會被夾住（不會出現負的同仁數）", () => {
    const r = configureSpan(base({ headcount: 10, managers: 20 }));
    assert.strictEqual(r.inputs.managers, 9);
    assert.strictEqual(r.ic, 1);
    assert.ok(r.ic >= 0);
  });

  it("幅度過寬（> SPAN_WARN）會提醒先補主管", () => {
    const r = configureSpan(base({ headcount: 30, managers: 3 }));
    assert.strictEqual(r.spanNow, 9);
    assert.ok(r.spanNow > SPAN_WARN);
    assert.ok(r.gates.some((g) => g.includes("先把主管補齊")));
    assert.ok(r.headline.includes("先把主管補齊"));
  });

  it("負數 / 非數值不會算出負的編制", () => {
    const r = configureSpan({
      headcount: -5,
      managers: -2,
      agentsPerPerson: -1,
      aiYieldPct: 200,
      reviewPerPersonPerDay: -3,
    });
    assert.ok(r.inputs.headcount >= 1);
    assert.ok(r.inputs.managers >= 0);
    assert.ok(r.inputs.agentsPerPerson >= 0);
    assert.ok(r.inputs.aiYieldPct <= 100);
    assert.ok(r.reviewLoadPerManager >= 0);
    assert.ok(r.agents >= 0);
  });

  it("報告文字：標明情境推估、列出三個情境、附出處與不能反轉的三件事", () => {
    const r = configureSpan(base());
    assert.ok(r.reportText.includes("情境推估"));
    assert.ok(r.reportText.includes("不是實測"));
    assert.ok(r.reportText.includes("不增員"));
    assert.ok(r.reportText.includes("同樣工作量"));
    assert.ok(r.reportText.includes("工作量變 2 倍"));
    assert.ok(r.reportText.includes("核准權"));
    assert.ok(r.reportText.includes("主管不帶 AI 員工"));
    assert.ok(!r.reportText.includes("（＝1 ＋ 每人 AI 員工數 × 折算率）"));
    assert.ok(r.reportText.includes("https://rong-rise.com/ai-span-inversion"));
    assert.ok(r.reportText.includes("門檻是這支工具自訂"));
    // 沒有觸發門檻時，報告也要說清楚「沒有」
    assert.ok(r.reportText.includes("沒有觸發提示線"));
  });

  it("組織階梯四層：你／主管／同仁／AI 員工，數字與結果一致", () => {
    const r = configureSpan(base());
    assert.deepStrictEqual(
      r.ladder.map((l) => l.role),
      ["你", "主管", "同仁", "AI 員工"]
    );
    assert.strictEqual(r.ladder[1].count, r.inputs.managers);
    assert.strictEqual(r.ladder[2].count, r.ic);
    assert.strictEqual(r.ladder[3].count, r.agents);
  });
});
