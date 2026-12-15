import assert from "node:assert";
import { describe, it } from "node:test";
import {
  CHECKS,
  evaluateCard,
  levelOf,
  scorePercent,
  authorizationGap,
  MAX_LEVEL_BY_CONSEQUENCE,
  type CardInputs,
  type CheckKey,
  type CheckScore,
} from "./ai-agent-performance-card.ts";

const all2 = {
  failureDef: 2,
  checkRecord: 2,
  reviewer: 2,
  version: 2,
  fixes: 2,
  usage: 2,
} as Record<CheckKey, CheckScore>;

function base(over: Partial<CardInputs> = {}): CardInputs {
  return {
    agentName: "小幫手",
    scope: "官網訪客問答與留資",
    level: "L2",
    consequence: "mid",
    checks: { ...all2 },
    ...over,
  };
}

describe("ai-agent-performance-card", () => {
  it("levelOf thresholds", () => {
    assert.strictEqual(levelOf(2), "到位");
    assert.strictEqual(levelOf(1), "半套");
    assert.strictEqual(levelOf(0), "缺");
  });

  it("scorePercent maps 6x2 to 0-100", () => {
    assert.strictEqual(scorePercent(all2), 100);
    assert.strictEqual(
      scorePercent({
        failureDef: 0,
        checkRecord: 0,
        reviewer: 0,
        version: 0,
        fixes: 0,
        usage: 0,
      }),
      0
    );
    assert.strictEqual(
      scorePercent({
        failureDef: 2,
        checkRecord: 1,
        reviewer: 2,
        version: 1,
        fixes: 2,
        usage: 1,
      }),
      75
    );
  });

  it("all six at 2 with matching authorization expands", () => {
    const r = evaluateCard(base(), "2026-12-15");
    assert.strictEqual(r.decision, "擴大");
    assert.strictEqual(r.score, 100);
    assert.strictEqual(r.checks.length, 6);
    assert.ok(r.cardText.includes("判定：擴大"));
    assert.ok(r.cardText.includes("出處：榕耀管顧"));
    assert.ok(r.cardText.includes("2026-12-15"));
  });

  it("below full marks means fix, not expand", () => {
    // 9/12 = 75 分，沒有觸發停用類規則
    const r = evaluateCard(
      base({
        checks: { ...all2, reviewer: 1, version: 1, checkRecord: 1 },
      }),
      "2026-12-15"
    );
    assert.strictEqual(r.score, 75);
    assert.strictEqual(r.decision, "修");
  });

  it("a single half-check blocks expansion even at 92 分", () => {
    const r = evaluateCard(base({ checks: { ...all2, reviewer: 1 } }), "2026-12-15");
    assert.strictEqual(r.score, 92);
    assert.strictEqual(r.decision, "修");
    assert.ok(r.expandThreshold.includes("覆核人"));
  });

  it("over-authorized with full marks still cannot say 'can expand'", () => {
    const r = evaluateCard(base({ level: "L4", consequence: "high" }), "2026-12-15");
    assert.strictEqual(r.decision, "修");
    assert.ok(!r.expandThreshold.includes("可以直接判"));
    assert.ok(r.expandThreshold.includes("授權"));
  });

  it("at the consequence ceiling, expansion only widens scope", () => {
    const r = evaluateCard(base({ level: "L2", consequence: "high" }), "2026-12-15");
    assert.strictEqual(r.decision, "擴大");
    assert.strictEqual(r.score, 100);
    assert.ok(r.nextSteps[0].includes("只加任務範圍"));
    assert.ok(!r.nextSteps[0].includes("放一級授權"));
  });

  it("two failed fixes force retire even with high score", () => {
    const r = evaluateCard(base({ checks: { ...all2, fixes: 0 } }), "2026-12-15");
    assert.strictEqual(r.decision, "刪");
    assert.ok(r.headline.includes("重寫"));
  });

  it("unused tool is retired", () => {
    const r = evaluateCard(base({ checks: { ...all2, usage: 0 } }), "2026-12-15");
    assert.strictEqual(r.decision, "刪");
  });

  it("no failure definition and no check record asks for records first", () => {
    const r = evaluateCard(
      base({ checks: { ...all2, failureDef: 0, checkRecord: 0 } }),
      "2026-12-15"
    );
    assert.strictEqual(r.decision, "先補紀錄");
  });

  it("over-authorized agent is downgraded to the cap for that consequence", () => {
    const r = evaluateCard(base({ level: "L4", consequence: "high" }), "2026-12-15");
    assert.strictEqual(r.decision, "修");
    assert.ok(r.authorizationNote);
    assert.ok(r.nextSteps[0].includes("先降到 L2"));
    const mid = evaluateCard(base({ level: "L4", consequence: "mid" }), "2026-12-15");
    assert.ok(mid.nextSteps[0].includes("先降到 L3"));
  });

  it("mid consequence with L4 is also over-authorized", () => {
    const g = authorizationGap("L4", "mid");
    assert.strictEqual(g.over, true);
    assert.strictEqual(authorizationGap("L3", "mid").over, false);
    assert.strictEqual(authorizationGap("L2", "high").over, false);
    assert.strictEqual(authorizationGap("L2", "low").over, false);
  });

  it("level ceiling tightens with consequence severity", () => {
    assert.strictEqual(MAX_LEVEL_BY_CONSEQUENCE.high, 2);
    assert.strictEqual(MAX_LEVEL_BY_CONSEQUENCE.mid, 3);
    assert.strictEqual(MAX_LEVEL_BY_CONSEQUENCE.low, 4);
    assert.strictEqual(authorizationGap("L2", "high").atCeiling, true);
    assert.strictEqual(authorizationGap("L3", "mid").atCeiling, true);
    assert.strictEqual(authorizationGap("L2", "low").atCeiling, false);
  });

  it("partial score reports weakest gap and concrete fix", () => {
    const r = evaluateCard(
      base({ checks: { ...all2, reviewer: 0, version: 1 } }),
      "2026-12-15"
    );
    assert.strictEqual(r.decision, "修");
    assert.ok(r.fixItems.some((f) => f.startsWith("覆核人")));
    assert.ok(r.expandThreshold.includes("覆核人"));
    assert.strictEqual(r.nextSteps.length > 0, true);
  });

  it("missing labels are exactly the checks below 2", () => {
    const r = evaluateCard(
      base({ checks: { ...all2, failureDef: 1, checkRecord: 1 } }),
      "2026-12-15"
    );
    assert.ok(r.expandThreshold.includes("失敗定義"));
    assert.ok(r.expandThreshold.includes("檢查紀錄"));
    assert.ok(!r.expandThreshold.includes("覆核人"));
    assert.strictEqual(r.checks.find((c) => c.key === "failureDef")?.level, "半套");
  });

  it("every check key has three options and a fix action covered by meta", () => {
    assert.strictEqual(CHECKS.length, 6);
    for (const c of CHECKS) {
      assert.deepStrictEqual(
        c.options.map((o) => o.value).sort(),
        [0, 1, 2]
      );
      assert.ok(c.label.length > 0 && c.question.includes("？"));
    }
  });
});
