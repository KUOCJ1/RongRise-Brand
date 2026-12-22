import assert from "node:assert";
import { describe, it } from "node:test";
import { ITEMS, STATUS_META, statusOf, evaluateCheck, type ItemKey } from "./ai-labor-rights-check.ts";

const all2: Record<ItemKey, 0 | 1 | 2> = {
  decisions: 2,
  finalDecider: 2,
  notice: 2,
  recheck: 2,
  records: 2,
};

function base(over: Partial<Record<ItemKey, 0 | 1 | 2>> = {}) {
  return { answers: { ...all2, ...over }, company: "○○科技", scene: "招募履歷整理", today: "2026-12-22" };
}

describe("ai-labor-rights-check", () => {
  it("五問對照指引五原則／附錄，順序固定", () => {
    assert.deepStrictEqual(
      ITEMS.map((i) => i.key),
      ["decisions", "finalDecider", "notice", "recheck", "records"]
    );
    for (const i of ITEMS) {
      assert.ok(i.ref.length > 0);
      assert.ok(i.fix.length > 0);
      assert.strictEqual(i.options.length, 3);
    }
  });

  it("statusOf 門檻", () => {
    assert.strictEqual(statusOf(2), "到位");
    assert.strictEqual(statusOf(1), "半套");
    assert.strictEqual(statusOf(0), "缺");
  });

  it("全到位：沒有要補的句子", () => {
    const r = evaluateCheck(base());
    assert.strictEqual(r.counts["到位"], 5);
    assert.strictEqual(r.missing.length, 0);
    assert.strictEqual(r.todoLines.length, 0);
    assert.ok(r.reportText.includes("到位 5／半套 0／缺 0"));
  });

  it("三缺：每缺一項都給一句可貼的句子", () => {
    const r = evaluateCheck(base({ decisions: 0, finalDecider: 0, notice: 1, recheck: 0 }));
    assert.strictEqual(r.counts["缺"], 3);
    assert.strictEqual(r.counts["半套"], 1);
    assert.strictEqual(r.counts["到位"], 1);
    assert.strictEqual(r.todoLines.length, 4);
    assert.ok(r.todoLines.some((t) => t.startsWith("最終決定者：")));
    assert.ok(r.reportText.includes("要補的句子"));
    assert.ok(r.headline.includes("3 格"));
  });

  it("缺 0、半套 > 0 時，摘要不可寫「缺的是」", () => {
    const r = evaluateCheck(base({ notice: 1, records: 1 }));
    assert.strictEqual(r.counts["缺"], 0);
    assert.strictEqual(r.counts["半套"], 2);
    assert.ok(!r.summary.includes("缺的是："));
    assert.ok(r.summary.includes("還沒到位的是："));
  });

  it("到位項目的 fix 是 null；半套與缺都有要補的句子", () => {
    const r = evaluateCheck(base({ notice: 1, records: 0 }));
    const byKey = Object.fromEntries(r.items.map((i) => [i.key, i]));
    assert.strictEqual(byKey.decisions.fix, null);
    assert.strictEqual(byKey.decisions.status, "到位");
    assert.strictEqual(byKey.notice.status, "半套");
    assert.ok(byKey.notice.fix && byKey.notice.fix.length > 0);
    assert.strictEqual(byKey.records.status, "缺");
    assert.ok(byKey.records.fix && byKey.records.fix.length > 0);
  });

  it("報告文字含對象、場景、指引出處與免責", () => {
    const r = evaluateCheck(base());
    assert.ok(r.reportText.includes("對象：○○科技"));
    assert.ok(r.reportText.includes("使用場景：招募履歷整理"));
    assert.ok(r.reportText.includes("2026-12-15"));
    assert.ok(r.reportText.includes("不是法律意見"));
    assert.ok(r.reportText.includes("https://rong-rise.com/ai-labor-rights-check"));
  });

  it("狀態說明三種都有", () => {
    for (const k of ["到位", "半套", "缺"] as const) {
      assert.ok(STATUS_META[k].desc.length > 0);
    }
  });
});
