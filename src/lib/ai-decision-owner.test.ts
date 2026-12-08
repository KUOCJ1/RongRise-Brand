import assert from "node:assert";
import { describe, it } from "node:test";
import {
  evaluateDecisionOwner,
  levelOf,
  clamp,
  reportText,
  type OwnerInputs,
} from "./ai-decision-owner.ts";

const full: OwnerInputs = {
  termination: { owner: 2, veto: 2, record: 2 },
  performance: { owner: 2, veto: 2, record: 2 },
  hiring: { owner: 2, veto: 2, record: 2 },
  promotion: { owner: 2, veto: 2, record: 2 },
};

const empty: OwnerInputs = {
  termination: { owner: 0, veto: 0, record: 0 },
  performance: { owner: 0, veto: 0, record: 0 },
  hiring: { owner: 0, veto: 0, record: 0 },
  promotion: { owner: 0, veto: 0, record: 0 },
};

const half: OwnerInputs = {
  termination: { owner: 1, veto: 1, record: 1 },
  performance: { owner: 1, veto: 1, record: 1 },
  hiring: { owner: 1, veto: 1, record: 1 },
  promotion: { owner: 1, veto: 1, record: 1 },
};

describe("ai-decision-owner", () => {
  it("clamp bounds values", () => {
    assert.strictEqual(clamp(150, 0, 100), 100);
    assert.strictEqual(clamp(-5, 0, 100), 0);
    assert.strictEqual(clamp(42, 0, 100), 42);
  });

  it("levelOf thresholds", () => {
    assert.strictEqual(levelOf(85), "到位");
    assert.strictEqual(levelOf(55), "半套");
    assert.strictEqual(levelOf(54), "空");
    assert.strictEqual(levelOf(100), "到位");
    assert.strictEqual(levelOf(0), "空");
  });

  it("full coverage scores 100 and 到位", () => {
    const r = evaluateDecisionOwner(full, "2026-12-08");
    assert.strictEqual(r.score, 100);
    assert.strictEqual(r.level, "到位");
    assert.strictEqual(r.priorities.length, 0);
    assert.ok(r.headline.includes("都有人負責"));
  });

  it("empty coverage scores 0 and 空", () => {
    const r = evaluateDecisionOwner(empty, "2026-12-08");
    assert.strictEqual(r.score, 0);
    assert.strictEqual(r.level, "空");
    assert.ok(r.priorities.length > 0);
    assert.ok(r.actions.some((a) => a.includes("名字")));
  });

  it("half coverage scores 50 and 空", () => {
    const r = evaluateDecisionOwner(half, "2026-12-08");
    assert.strictEqual(r.score, 50);
    assert.strictEqual(r.level, "空");
    assert.strictEqual(r.categories.length, 4);
  });

  it("reportText contains score and one-pager header", () => {
    const r = evaluateDecisionOwner(full, "2026-12-08");
    const text = reportText(r);
    assert.ok(text.includes("AI 人事決策覆核清單"));
    assert.ok(text.includes("100/100"));
    assert.ok(text.includes("到位"));
  });
});
