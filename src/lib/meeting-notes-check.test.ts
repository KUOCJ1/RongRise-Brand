import assert from "node:assert";
import { describe, it } from "node:test";
import {
  DIMENSIONS,
  evaluateMeetingNotes,
  splitSentences,
  splitClauses,
  MIN_CHARS,
} from "./meeting-notes-check.ts";

const GOOD = `2026-12-15 內容週會
出席：CJ、小賀、阿明

決議：
1. 由阿明（行銷）負責整理 12 月客戶名單，12/18 前交出。
2. 由客服 agent 產出第一輪回覆草稿，範圍只到制式問答，不含退款承諾；由小賀確認後發出。
3. 失敗定義：錯字超過 3 處，或逾 1 天未回，即算失敗，退回重做。
4. 核准權：對外貼文由 CJ 最後核准；折讓超過 5% 要業務主管同意。
`;

const NO_AI = `11/20 營運週會
出席：CJ、阿明
決議：由阿明負責整理客戶名單，11/25 前交出。
失敗定義：錯字超過 3 處即算失敗，退回重做。
核准權：由 CJ 最後核准。`;

const BAD = `12/15 開會，大家聊了 AI 怎麼幫忙寫貼文，聽起來還不錯，之後再看看。
阿明說他會追一下進度。
核准權待確認。`;

function dim(res: ReturnType<typeof evaluateMeetingNotes>, key: string) {
  return res.dims.find((d) => d.key === key)!;
}

describe("meeting-notes-check", () => {
  it("四格都寫到明確 → 100 分、齊備", () => {
    const r = evaluateMeetingNotes(GOOD);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.score, 100);
    assert.strictEqual(r.level, "齊備");
    assert.deepStrictEqual(
      r.dims.map((d) => [d.key, d.status]),
      [
        ["human", "明確"],
        ["ai", "明確"],
        ["failure", "明確"],
        ["approval", "明確"],
      ]
    );
    assert.strictEqual(r.fixFirst.length, 0);
    assert.strictEqual(r.sentenceCount > 5, true);
  });

  it("完美範例的每一個判定都有證據句", () => {
    const r = evaluateMeetingNotes(GOOD);
    for (const d of r.dims) {
      assert.ok(d.evidence && d.evidence.length > 0, `${d.key} 應該要有證據`);
    }
    assert.match(dim(r, "failure").evidence!, /失敗定義/);
    assert.match(dim(r, "approval").evidence!, /核准/);
  });

  it("aiInvolved=false：AI 那格標不適用，滿分只算三格", () => {
    const r = evaluateMeetingNotes(NO_AI, { aiInvolved: false });
    assert.strictEqual(r.score, 100);
    assert.strictEqual(dim(r, "ai").status, "不適用");
    assert.strictEqual(r.possible, 6);
    assert.strictEqual(r.earned, 6);
  });

  it("同一份稿子開 aiInvolved=true 時，AI 那格是缺（75 分）", () => {
    const r = evaluateMeetingNotes(NO_AI, { aiInvolved: true });
    assert.strictEqual(dim(r, "ai").status, "缺");
    assert.strictEqual(r.score, 75);
    assert.strictEqual(r.level, "有缺口");
  });

  it("空洞的會議紀錄：AI 與核准權都不算數，分數很低", () => {
    const r = evaluateMeetingNotes(BAD);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(dim(r, "approval").status, "缺");
    assert.strictEqual(dim(r, "failure").status, "缺");
    assert.strictEqual(dim(r, "ai").status, "模糊");
    assert.ok(r.score < 50, `分數應 < 50，實得 ${r.score}`);
    assert.strictEqual(r.level, "有缺口");
  });

  it("否定句「核准權待確認」不算填了核准權，並標出那一句", () => {
    const r = evaluateMeetingNotes(BAD);
    const a = dim(r, "approval");
    assert.strictEqual(a.score, 0);
    assert.ok(a.negatedEvidence);
    assert.match(a.negatedEvidence!, /待確認/);
  });

  it("「沒有指定核准人」也是否定句，不算明確", () => {
    const notes = `11/20 週會
出席：CJ
今天沒有指定核准人，下次再補。
由阿明負責整理名單。
失敗定義：錯字超過 3 處算失敗。`;
    const r = evaluateMeetingNotes(notes);
    assert.strictEqual(dim(r, "approval").score, 0);
  });

  it("email 不會被當成 AI（弱規則誤判防線）", () => {
    const notes = `11/20 週會
請把 email 寄給客戶，由阿明負責整理名單。
失敗定義：錯字超過 3 處算失敗，退回重做。
核准權：由 CJ 最後核准。`;
    const r = evaluateMeetingNotes(notes, { aiInvolved: true });
    assert.strictEqual(dim(r, "ai").score, 0);
  });

  it("缺兩格時，補的順序是核准權優先於失敗定義", () => {
    const notes = `11/20 週會
出席：CJ、阿明
由阿明負責整理名單。
由客服 agent 產出回覆草稿，範圍只到制式問答。`;
    const r = evaluateMeetingNotes(notes);
    assert.strictEqual(dim(r, "failure").score, 0);
    assert.strictEqual(dim(r, "approval").score, 0);
    assert.strictEqual(r.fixFirst[0], "approval");
    assert.deepStrictEqual(r.fixFirst.slice(0, 2), ["approval", "failure"]);
    assert.strictEqual(r.level, "有缺口");
  });

  it("只缺一格（缺）與只差模糊（待補）分得出來", () => {
    const fuzzyOnly = `11/20 週會
出席：CJ、阿明
由阿明負責整理名單，11/25 前交出。
失敗定義：錯字超過 3 處算失敗，退回重做。
這次我們有討論核准的事情，之後再說。`;
    const r = evaluateMeetingNotes(fuzzyOnly, { aiInvolved: false });
    assert.strictEqual(dim(r, "approval").status, "模糊");
    assert.strictEqual(r.level, "待補");
  });

  it("太短 → ok=false，給訊息不給分數", () => {
    const r = evaluateMeetingNotes("看完了");
    assert.strictEqual(r.ok, false);
    assert.ok(r.tooShortMessage);
    assert.strictEqual(r.dims.length, 0);
    assert.ok(MIN_CHARS > 0);
  });

  it("splitSentences 會剝掉條列符號、切開句號與分號", () => {
    const s = splitSentences("- 由阿明負責名單。\n2. 核准權：由 CJ 核准；折讓超過 5% 要主管同意。");
    assert.strictEqual(s.length, 3);
    assert.match(s[0], /^由阿明負責名單/);
    assert.match(s[1], /^核准權：由 CJ 核准/);
    assert.match(s[2], /^折讓超過 5% 要主管同意/);
  });

  it("report 含分數、補法與可貼回會議紀錄的四行模板", () => {
    const r = evaluateMeetingNotes(BAD);
    assert.match(r.report, /分數：\d+\/100/);
    assert.match(r.report, /失敗定義/);
    assert.match(r.report, /可以直接貼進會議紀錄的四行/);
    assert.match(r.report, /核准權：＿＿＿＿最後核准/);
    assert.match(r.report, /https:\/\/rong-rise\.com\/ai-meeting-notes-check/);
    assert.strictEqual(r.dims.length, DIMENSIONS.length);
  });

  it("紀錄基本盤：四項都有才全過", () => {
    const r = evaluateMeetingNotes(GOOD);
    assert.deepStrictEqual(
      r.basics.map((b) => [b.key, b.passed]),
      [
        ["date", true],
        ["attendees", true],
        ["decision", true],
        ["due", true],
      ]
    );
    const sparse = evaluateMeetingNotes(`由阿明負責整理名單，失敗定義是錯字三處算失敗，核准權由 CJ 最後核准。`);
    assert.strictEqual(
      sparse.basics.filter((b) => b.passed).length < 4,
      true
    );
  });

  it("aiInvolved=false 時文案不得再寫四格或列出 AI", () => {
    const r = evaluateMeetingNotes(NO_AI, { aiInvolved: false });
    assert.match(r.headline, /三格/);
    assert.strictEqual(r.summary.includes("四格"), false);
    assert.strictEqual(r.summary.includes("AI"), false);
    assert.ok(r.report.includes("三行"));
    assert.strictEqual(r.report.includes("- AI："), false);
  });

  it("「還沒定」的 AI 指派不算明確", () => {
    const notes = `討論讓 AI 負責寫貼文這件事，還沒定。
另外由阿明負責整理名單。`;
    const r = evaluateMeetingNotes(notes, { aiInvolved: true });
    assert.strictEqual(dim(r, "ai").status, "模糊");
  });

  it("只是討論 AI 要做什麼，不算明確", () => {
    const notes = `今天討論 AI 要做什麼，下次再談。
由阿明負責整理名單。
失敗定義：錯字 3 處算失敗。
核准權：由 CJ 最後核准。`;
    const r = evaluateMeetingNotes(notes, { aiInvolved: true });
    assert.strictEqual(dim(r, "ai").status, "模糊");
  });

  it("AI 當主詞的任務不算成人的（由客服 agent 負責回覆）", () => {
    const notes = `由客服 agent 負責回覆客戶，每次回覆都要留下紀錄。
失敗定義：錯字超過 3 處算失敗。
核准權：由主管最後核准。`;
    const r = evaluateMeetingNotes(notes, { aiInvolved: true });
    assert.strictEqual(dim(r, "ai").status, "明確");
    assert.strictEqual(dim(r, "human").status, "缺");
  });

  it("同一句附帶待確認 → 只算模糊，不算缺也不算明確", () => {
    const notes = `核准權：由 CJ 最後核准，細節待確認。
由阿明負責整理名單。
失敗定義：錯字超過 3 處算失敗。`;
    const r = evaluateMeetingNotes(notes);
    assert.strictEqual(dim(r, "approval").status, "模糊");
    assert.ok(dim(r, "approval").negatedEvidence);
  });

  it("splitClauses 用逗號切子句，頓號留著", () => {
    assert.deepStrictEqual(splitClauses("由阿明負責名單，12/18 前交出"), [
      "由阿明負責名單",
      "12/18 前交出",
    ]);
    assert.deepStrictEqual(splitClauses("由王小明、陳怡君負責名單"), [
      "由王小明、陳怡君負責名單",
    ]);
  });

  it("單獨的職稱＋動詞不算指派（主管確認一下時間這類）", () => {
    for (const line of ["主管確認一下時間。", "業務反映客戶回覆太慢。", "設計師看稿後回覆。"]) {
      const r = evaluateMeetingNotes(
        `2026-11-20 週會\n出席：CJ\n${line}\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
      );
      assert.notStrictEqual(dim(r, "human").status, "明確", line);
    }
  });

  it("AI 主詞寫在職稱前面也要剝掉（由 AI 客服負責回覆）", () => {
    const r = evaluateMeetingNotes(
      `由 AI 客服負責回覆客戶。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由主管最後核准。`,
      { aiInvolved: true }
    );
    assert.strictEqual(dim(r, "human").status, "缺");
    assert.strictEqual(dim(r, "ai").status, "明確");
  });

  it("同句無關子句的待確認不連坐（預算待確認，由阿明負責…）", () => {
    const r = evaluateMeetingNotes(
      `決議：預算待確認，由阿明負責整理名單，11/25 前交出。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
    );
    assert.strictEqual(dim(r, "human").status, "明確");
  });

  it("多人指派用頓號串接仍算明確", () => {
    const r = evaluateMeetingNotes(
      `由王小明、陳怡君負責整理名單，11/25 前交出。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
    );
    assert.strictEqual(dim(r, "human").status, "明確");
  });

  it("「無法確認」「再研究」也是未定案，不算明確", () => {
    const r = evaluateMeetingNotes(
      `討論用 AI 做客服回覆，方向無法確認。\n由阿明負責整理名單。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`,
      { aiInvolved: true }
    );
    assert.notStrictEqual(dim(r, "ai").status, "明確");
  });

  it("問號結尾的指派不算明確", () => {
    const r = evaluateMeetingNotes(
      `由 AI 負責整理名單？還沒指派。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`,
      { aiInvolved: true }
    );
    assert.notStrictEqual(dim(r, "ai").status, "明確");
  });

  it("會議日期認得行首 12/15 這種寫法", () => {
    const r = evaluateMeetingNotes(GOOD);
    const dateCheck = r.basics.find((b) => b.key === "date")!;
    assert.strictEqual(dateCheck.passed, true);
    assert.strictEqual(evaluateMeetingNotes(GOOD.replace("2026-12-15", "12/15")).basics[0].passed, true);
  });

  it("沒有人／沒人／無人負責的否定句不算指派", () => {
    for (const line of ["沒有人負責追這筆帳。", "沒人負責。", "無人負責。", "沒寫負責人。"]) {
      const r = evaluateMeetingNotes(
        `2026-11-20 週會\n出席：CJ\n${line}\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
      );
      assert.strictEqual(dim(r, "human").status, "缺", line);
    }
  });

  it("團隊分工、請廠商、讓客戶確認都不算內部指派", () => {
    for (const line of ["本次會議討論了團隊分工。", "請廠商處理報價單。", "AI 產出草稿讓客戶確認後寄出。"]) {
      const r = evaluateMeetingNotes(
        `2026-11-20 週會\n出席：CJ\n${line}\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`,
        { aiInvolved: true }
      );
      assert.notStrictEqual(dim(r, "human").status, "明確", line);
    }
  });

  it("「由 AI 主管確認名單」→ 人缺、AI 明確", () => {
    const r = evaluateMeetingNotes(
      `由 AI 主管確認名單。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`,
      { aiInvolved: true }
    );
    assert.strictEqual(dim(r, "human").status, "缺");
    assert.strictEqual(dim(r, "ai").status, "明確");
  });

  it("「不確定性名單」這種詞中字不會被當成否定句", () => {
    const r = evaluateMeetingNotes(
      `由阿明負責整理客戶不確定性名單，11/25 前交出。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
    );
    assert.strictEqual(dim(r, "human").status, "明確");
  });

  it("「細節待討論」句尾未定案 → 只算模糊", () => {
    const r = evaluateMeetingNotes(
      `由阿明負責整理名單，細節待討論。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
    );
    assert.strictEqual(dim(r, "human").status, "模糊");
  });

  it("「需要核准再寄出」沒寫誰核准 → 核准權只算模糊", () => {
    const r = evaluateMeetingNotes(
      `這份文件需要核准再寄出。\n由阿明負責整理名單。\n失敗定義：錯字 3 處算失敗。`
    );
    assert.strictEqual(dim(r, "approval").status, "模糊");
  });

  it("「達標」不是失敗定義", () => {
    const r = evaluateMeetingNotes(
      `今年業績要達標。\n由阿明負責整理名單。\n核准權：由 CJ 最後核准。`
    );
    assert.strictEqual(dim(r, "failure").status, "缺");
  });

  it("廠商負責／大家負責也不算內部指派", () => {
    for (const line of ["由廠商負責出貨。", "大家負責整理場地。"]) {
      const r = evaluateMeetingNotes(
        `2026-11-20 週會\n出席：CJ\n${line}\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`
      );
      assert.notStrictEqual(dim(r, "human").status, "明確", line);
    }
  });

  it("「機器人整理資料」這種中文主詞也抓得到", () => {
    const r = evaluateMeetingNotes(
      `機器人整理資料，每天早上八點寄出週報。\n由阿明負責整理名單。\n失敗定義：錯字超過 3 處算失敗。\n核准權：由 CJ 最後核准。`,
      { aiInvolved: true }
    );
    assert.strictEqual(dim(r, "ai").status, "明確");
  });
});
