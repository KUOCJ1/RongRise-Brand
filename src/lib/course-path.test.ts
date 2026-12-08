import assert from "node:assert";
import { describe, it } from "node:test";
import {
  encodeCourseFitCode,
  decodeCourseFitCode,
} from "./course-fit.ts";
import {
  encodeDiagnosisCode,
  decodeDiagnosisCode,
} from "./ai-employee-diagnosis.ts";
import {
  evaluatePath,
  parseImportedCodes,
  pathReportText,
  encodePathSource,
  type QuickInput,
} from "./course-path.ts";

const courses = {
  beginner: {
    slug: "b",
    title: "初階班",
    date: "2026-11-14",
    dateLabel: "2026年11月14日 週六",
    url: "/courses/b",
    enrollable: false,
    full: false,
    statusLabel: "報名未開放",
    ended: false,
  },
  advanced: {
    slug: "a",
    title: "進階班",
    date: "2026-12-05",
    dateLabel: "2026年12月5日 週六",
    url: "/courses/a",
    enrollable: false,
    full: false,
    statusLabel: "報名未開放",
    ended: false,
  },
  not_ready: {
    slug: "b",
    title: "初階班",
    date: "",
    dateLabel: "建議先預習完成後再報名",
    url: "/courses/b",
    enrollable: false,
    full: false,
    statusLabel: "建議先完成預習",
    ended: false,
  },
};

describe("course-path", () => {
  it("course-fit score-code roundtrip", () => {
    const roles = ["hr", "owner", "consultant", "it", "other"] as const;
    const exps = ["none", "tool_user", "agent_builder", "team_runner"] as const;
    const ready = ["no", "partial", "yes"] as const;
    const commits = ["half", "full", "two_days"] as const;
    for (const role of roles)
      for (const experience of exps)
        for (const hasTask of ready)
          for (const hasData of ready)
            for (const hasSupport of ready)
              for (const commitment of commits) {
                const input = {
                  role,
                  experience,
                  hasTask,
                  hasData,
                  hasSupport,
                  commitment,
                };
                const code = encodeCourseFitCode(input);
                const back = decodeCourseFitCode(code);
                assert.deepStrictEqual(back, input);
              }
  });

  it("diagnosis score-code roundtrip", () => {
    const scores = {
      recruit: [1, 2, 3],
      onboard: [4, 5, 1],
      appraise: [2, 2, 2],
      govern: [5, 5, 5],
      grow: [3, 4, 2],
    };
    const code = encodeDiagnosisCode(scores);
    assert.strictEqual(code, "ae1123451222555342");
    const back = decodeDiagnosisCode(code);
    assert.deepStrictEqual(back, scores);
    assert.strictEqual(decodeDiagnosisCode("ae100000000000000"), null);
    assert.strictEqual(decodeDiagnosisCode("ae13453345334533"), null);
    assert.strictEqual(decodeDiagnosisCode("xx134533453345334"), null);
  });

  it("parseImportedCodes filters valid codes", () => {
    assert.deepStrictEqual(parseImportedCodes("cf1032221\nae1111111111111111"), {
      courseFitCode: "cf1032221",
      diagnosisCode: "ae1111111111111111",
    });
    assert.deepStrictEqual(parseImportedCodes(""), {});
    assert.deepStrictEqual(parseImportedCodes("hello cf1032221 extra"), {
      courseFitCode: "cf1032221",
    });
  });

  it("quick-mode decisions", () => {
    const r1 = evaluatePath({
      quick: {
        role: "hr",
        experience: "none",
        hasTask: "no",
        hasData: "no",
        hasSupport: "no",
        governance: "no",
        commitment: "full",
      },
      courses,
    });
    assert.strictEqual(r1.level, "not_ready");

    const r2 = evaluatePath({
      quick: {
        role: "hr",
        experience: "tool_user",
        hasTask: "partial",
        hasData: "partial",
        hasSupport: "partial",
        governance: "partial",
        commitment: "full",
      },
      courses,
    });
    assert.strictEqual(r2.level, "beginner");

    const r3 = evaluatePath({
      quick: {
        role: "hr",
        experience: "team_runner",
        hasTask: "yes",
        hasData: "yes",
        hasSupport: "yes",
        governance: "yes",
        commitment: "two_days",
      },
      courses,
    });
    assert.strictEqual(r3.level, "advanced");

    const r4 = evaluatePath({
      quick: {
        role: "hr",
        experience: "none",
        hasTask: "no",
        hasData: "no",
        hasSupport: "no",
        governance: "no",
        commitment: "half",
      },
      courses,
    });
    assert.strictEqual(r4.level, "not_ready");
  });

  it("import mode requires course-fit code", () => {
    assert.throws(
      () => evaluatePath({ imported: {}, courses }),
      /至少需要一組有效的 course-fit/
    );
    assert.throws(
      () =>
        evaluatePath({
          imported: { diagnosisCode: "ae1123451222555342" },
          courses,
        }),
      /至少需要一組有效的 course-fit/
    );
  });

  it("import mode diagnosis influences recommendation", () => {
    const courseFitCode = encodeCourseFitCode({
      role: "hr",
      experience: "agent_builder",
      hasTask: "yes",
      hasData: "yes",
      hasSupport: "yes",
      commitment: "full",
    });
    // Without diagnosis: course-fit alone says advanced
    const without = evaluatePath({
      imported: { courseFitCode },
      courses,
    });
    assert.strictEqual(without.level, "advanced");

    // With low diagnosis score, downgraded to beginner
    const lowDiagnosisCode = encodeDiagnosisCode({
      recruit: [1, 1, 1],
      onboard: [1, 1, 1],
      appraise: [1, 1, 1],
      govern: [1, 1, 1],
      grow: [1, 1, 1],
    });
    const withLowDiag = evaluatePath({
      imported: { courseFitCode, diagnosisCode: lowDiagnosisCode },
      courses,
    });
    assert.strictEqual(withLowDiag.level, "beginner");
  });

  it("summary readinessScore matches displayed score", () => {
    const q: QuickInput = {
      role: "hr",
      experience: "agent_builder",
      hasTask: "yes",
      hasData: "partial",
      hasSupport: "yes",
      governance: "yes",
      commitment: "two_days",
    };
    const r = evaluatePath({ quick: q, courses });
    const m = r.summary.match(/\u4f60\u7684\u6e96\u5099\u5ea6 (\d+) \u5206/);
    assert.ok(m, "summary should contain readiness score");
    assert.strictEqual(Number(m![1]), r.readinessScore);
  });

  it("pathReportText includes correct level and score", () => {
    const r = evaluatePath({
      quick: {
        role: "hr",
        experience: "tool_user",
        hasTask: "partial",
        hasData: "partial",
        hasSupport: "partial",
        governance: "partial",
        commitment: "full",
      },
      courses,
    });
    const text = pathReportText(r);
    assert.ok(text.includes(r.title));
    assert.ok(text.includes(String(r.readinessScore)));
  });

  it("encodePathSource returns input codes", () => {
    assert.strictEqual(
      encodePathSource({ courseFitCode: "cf1032221" }),
      "cf1032221"
    );
    assert.strictEqual(
      encodePathSource({
        courseFitCode: "cf1032221",
        diagnosisCode: "ae1111111111111111",
      }),
      "cf1032221\nae1111111111111111"
    );
    assert.strictEqual(encodePathSource({}), "");
  });

  it("ended course propagates to result", () => {
    const endedCourses = {
      ...courses,
      beginner: { ...courses.beginner, ended: true },
    };
    const r = evaluatePath({
      quick: {
        role: "hr",
        experience: "tool_user",
        hasTask: "partial",
        hasData: "partial",
        hasSupport: "partial",
        governance: "partial",
        commitment: "full",
      },
      courses: endedCourses,
    });
    assert.strictEqual(r.level, "beginner");
    assert.strictEqual(r.ended, true);
  });
});
