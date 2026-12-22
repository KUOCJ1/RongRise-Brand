import assert from "node:assert";
import { describe, it } from "node:test";
import {
  buildJd,
  deriveConsequence,
  splitLines,
  LEVEL_DUTY,
  type JdInputs,
} from "./ai-agent-jd.ts";
import { MAX_LEVEL_BY_CONSEQUENCE } from "./ai-agent-performance-card.ts";

function base(over: Partial<JdInputs> = {}): JdInputs {
  return {
    agentName: "小幫手",
    purpose: "回官網訪客的問題並導引留資",
    inScope: ["回答官網訪客問題", "導引留資"],
    outOfScope: ["不談價格", "不承諾交期"],
    dataSensitivity: "public",
    externalImpact: "reply",
    level: "L2",
    reviewerName: "王小明",
    checkpoints: ["每批抽 5 件看，紀錄放固定一頁"],
    retireCondition: "",
    today: "2026-12-22",
    ...over,
  };
}

describe("ai-agent-jd", () => {
  it("deriveConsequence 對照表", () => {
    assert.strictEqual(deriveConsequence("public", "none"), "low");
    assert.strictEqual(deriveConsequence("internal", "none"), "low");
    assert.strictEqual(deriveConsequence("personal", "none"), "mid");
    assert.strictEqual(deriveConsequence("public", "reply"), "mid");
    assert.strictEqual(deriveConsequence("internal", "reply"), "mid");
    assert.strictEqual(deriveConsequence("personal", "reply"), "high");
    assert.strictEqual(deriveConsequence("public", "represent"), "high");
    assert.strictEqual(deriveConsequence("personal", "represent"), "high");
  });

  it("授權上限與績效檢核卡同一張表", () => {
    const low = buildJd(base({ dataSensitivity: "public", externalImpact: "none", level: "L4" }));
    assert.strictEqual(low.consequence, "low");
    assert.strictEqual(low.maxRank, MAX_LEVEL_BY_CONSEQUENCE.low);
    assert.strictEqual(low.overCeiling, false);

    const high = buildJd(base({ dataSensitivity: "personal", externalImpact: "reply", level: "L3" }));
    assert.strictEqual(high.consequence, "high");
    assert.ok(high.overCeiling);
    assert.strictEqual(high.warnings.length, 1);
    assert.ok(high.warnings[0].includes("L2 不可逆") === false); // 文案只引用 ceiling.label
    assert.ok(high.warnings[0].includes("L2 可逆執行"));
  });

  it("缺口：沒覆核人／沒不做什麼／沒檢查點 各自出現", () => {
    const r = buildJd(base({ reviewerName: "  ", outOfScope: [], checkpoints: [] }));
    assert.strictEqual(r.gaps.length, 3);
    assert.ok(r.gaps.some((g) => g.includes("覆核人")));
    assert.ok(r.gaps.some((g) => g.includes("不做什麼")));
    assert.ok(r.gaps.some((g) => g.includes("檢查點")));
    const intake = Object.fromEntries(r.intake.map((f) => [f.key, f.filled]));
    assert.strictEqual(intake.reviewer, false);
    assert.strictEqual(intake.checkRecord, false);
    assert.strictEqual(intake.failureDef, true);
  });

  it("修正紀錄與使用量是上路後欄位，不算缺口", () => {
    const r = buildJd(base());
    const byKey = Object.fromEntries(r.intake.map((f) => [f.key, f]));
    assert.strictEqual(byKey.fixes.later, true);
    assert.strictEqual(byKey.usage.later, true);
    assert.strictEqual(byKey.failureDef.later ?? false, false);
    assert.strictEqual(r.gaps.length, 0);
    assert.ok(r.jdText.includes("○（上路後） 修正紀錄"));
    assert.ok(r.jdText.includes("○（上路後） 使用量"));
  });

  it("六個入職欄位齊全且順序對齊績效檢核卡", () => {
    const r = buildJd(base());
    assert.deepStrictEqual(
      r.intake.map((f) => f.label),
      ["失敗定義", "檢查紀錄", "覆核人", "版本紀錄", "修正紀錄", "使用量"]
    );
    assert.strictEqual(r.gaps.length, 0);
    assert.strictEqual(r.warnings.length, 0);
  });

  it("JD 文字包含必要段落與覆核人名字", () => {
    const r = buildJd(base());
    for (const h of ["一、任務邊界", "二、會接觸到什麼資料", "三、對外影響與授權", "四、失敗定義", "五、核准權與覆核人", "六、檢查點", "七、退場條件", "八、入職時要留的六個欄位", "版本紀錄"]) {
      assert.ok(r.jdText.includes(h), h);
    }
    assert.ok(r.jdText.includes("王小明"));
    assert.ok(r.jdText.includes("L2 可逆執行"));
    assert.ok(r.jdText.includes("https://rong-rise.com/ai-agent-jd"));
  });

  it("退場條件沒填時給預設兩條", () => {
    const r = buildJd(base({ retireCondition: "" }));
    assert.ok(r.jdText.includes("連續兩週沒有人用"));
    assert.ok(r.jdText.includes("修過兩次還沒好"));
    const custom = buildJd(base({ retireCondition: "課程停辦就停用" }));
    assert.ok(custom.jdText.includes("課程停辦就停用"));
    assert.ok(!custom.jdText.includes("連續兩週沒有人用"));
  });

  it("每一級授權都有 duty 與 approval 文案", () => {
    for (const k of ["L1", "L2", "L3", "L4"] as const) {
      assert.ok(LEVEL_DUTY[k].duty.length > 0);
      assert.ok(LEVEL_DUTY[k].approval.length > 0);
    }
    const l4 = buildJd(base({ level: "L4", dataSensitivity: "public", externalImpact: "none" }));
    assert.ok(l4.jdText.includes("一律人工核准"));
  });

  it("splitLines 去掉編號與清單符號、去空行", () => {
    assert.deepStrictEqual(splitLines("- 甲乙\n\n1. 丙丁\n• 戊\n  "), ["甲乙", "丙丁", "戊"]);
    assert.deepStrictEqual(splitLines("   "), []);
  });
});
