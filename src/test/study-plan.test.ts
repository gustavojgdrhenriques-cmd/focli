import { describe, expect, it } from "vitest";
import {
  PLAN_AREAS,
  TRI_FACTOR,
  buildPlan,
  planoGeradoParams,
  priorities,
  sharesForWeights,
  type CourseWeights,
} from "@/lib/study-plan/rules";
import {
  loadStudyPlan,
  saveStudyPlan,
  STUDY_PLAN_VERSION,
  type StoredStudyPlan,
} from "@/lib/study-plan/storage";

const equalWeights: CourseWeights = {
  linguagens: 1,
  humanas: 1,
  natureza: 1,
  matematica: 1,
  redacao: 1,
};
const input = {
  courseId: "medicina",
  deadline: "2027-03-31",
  hoursPerDay: 2,
  weekdays: [1, 2, 3, 4, 5],
  weakAreas: [],
};

function memory() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

describe("study plan rules", () => {
  it("sums area shares and daily question slots", () => {
    const plan = buildPlan(input, "2026-12-17");
    const shareSum = PLAN_AREAS.reduce((sum, area) => sum + plan.shares[area], 0);
    expect(shareSum).toBeCloseTo(1);
    for (const week of plan.weeks) {
      for (const day of week.days) {
        const slots = day.blocks.reduce((sum, block) => sum + block.minutes / 4, 0);
        expect(slots).toBe(plan.slotsPerDay);
        expect(day.blocks.reduce((sum, block) => sum + block.questions, 0)).toBe(
          plan.questionsPerDay,
        );
        expect(
          day.blocks.every(
            (block) => block.questions + (block.area === "redacao" ? block.minutes / 4 : 0) >= 1,
          ),
        ).toBe(true);
      }
    }
  });

  it("ranks areas by SISU weight times the TRI factor", () => {
    const weights: CourseWeights = {
      linguagens: 2,
      humanas: 1,
      natureza: 3,
      matematica: 4,
      redacao: 2,
    };
    const ranked = priorities(weights, []);
    expect(ranked.matematica).toBeCloseTo(4 * TRI_FACTOR.matematica);
    expect(ranked.natureza).toBeCloseTo(3 * TRI_FACTOR.natureza);
    expect(ranked.linguagens).toBeCloseTo(2 * TRI_FACTOR.linguagens);
  });

  it("uses the TRI factor alone when every median weight is 1", () => {
    const ranked = priorities(equalWeights, []);
    expect(ranked).toEqual({ ...TRI_FACTOR });
    const shares = sharesForWeights(equalWeights);
    expect(shares.matematica).toBeGreaterThan(shares.natureza);
    expect(shares.natureza).toBeGreaterThan(shares.redacao);
    expect(shares.redacao).toBeGreaterThan(shares.humanas);
    expect(shares.humanas).toBeGreaterThan(shares.linguagens);
    const agronomia = buildPlan({ ...input, courseId: "agronomia" }, "2026-12-17");
    expect(agronomia.triOnly).toBe(true);
    expect(agronomia.shares.matematica).toBeCloseTo(shares.matematica);
  });

  it("keeps a minimum share for every area", () => {
    const shares = sharesForWeights({ ...equalWeights, matematica: 5 });
    for (const area of PLAN_AREAS) expect(shares[area]).toBeGreaterThanOrEqual(0.08 - 1e-9);
    const rawLinguagens =
      TRI_FACTOR.linguagens /
      (5 * TRI_FACTOR.matematica +
        TRI_FACTOR.natureza +
        TRI_FACTOR.redacao +
        TRI_FACTOR.humanas +
        TRI_FACTOR.linguagens);
    expect(rawLinguagens).toBeLessThan(0.08);
  });

  it("boosts a weak area above the same course without that mark", () => {
    const base = sharesForWeights(equalWeights);
    const boosted = sharesForWeights(equalWeights, ["linguagens"]);
    expect(boosted.linguagens).toBeGreaterThan(base.linguagens);
  });

  it("flags a day above the free limit of 5 questions", () => {
    const full = buildPlan(input, "2026-12-17");
    expect(full.questionsPerDay).toBeGreaterThan(5);
    expect(full.exceedsFreeLimit).toBe(true);
    for (const day of full.weeks.flatMap((week) => week.days)) {
      expect(day.freeQuestions).toBe(5);
      const freeSlots = day.blocks.reduce((sum, block) => sum + block.freeQuestions, 0);
      expect(freeSlots).toBe(5);
    }
    const params = planoGeradoParams(full, "guest");
    expect(params).toMatchObject({
      curso: "medicina",
      questoes_dia: full.questionsPerDay,
      excede_limite_gratis: true,
    });
    expect(params).not.toHaveProperty("goal");
  });

  it("recalculates the remaining days from a later today and keeps the inputs", () => {
    const first = buildPlan({ ...input, goal: "estudar com calma" }, "2026-12-17");
    const next = buildPlan({ ...input, goal: "estudar com calma" }, "2027-02-01");
    expect((next.weeks[0]?.days[0]?.date ?? "") >= "2027-02-01").toBe(true);
    expect(next.courseId).toBe(first.courseId);
    expect(next.hoursPerDay).toBe(first.hoursPerDay);
    expect(next.weekdays).toEqual(first.weekdays);
    expect(next.questionsPerDay).toBe(first.questionsPerDay);
    expect(next.weeks.length).toBeLessThan(first.weeks.length);
    expect(next.goal).toBe("estudar com calma");
  });

  it("marks review days and a final stretch only when the plan is longer than the window", () => {
    const long = buildPlan(input, "2026-12-17");
    const kinds = long.weeks.flatMap((week) => week.days.map((day) => day.kind));
    expect(kinds).toContain("revisao");
    expect(kinds).toContain("reta_final");
    expect(kinds.at(-1)).toBe("revisao_geral");
    const short = buildPlan({ ...input, deadline: "2026-12-20" }, "2026-12-17");
    expect(short.weeks.every((week) => !week.finalStretch)).toBe(true);
    expect(short.weeks.flatMap((week) => week.days.map((day) => day.kind))).toContain("revisao");
  });

  it("round-trips a versioned plan and rejects other versions", () => {
    const store = memory();
    const plan = buildPlan(input, "2026-12-17");
    const stored: StoredStudyPlan = {
      version: STUDY_PLAN_VERSION,
      savedAt: "2026-12-17T15:00:00.000Z",
      inputs: input,
      plan,
    };
    saveStudyPlan(stored, store);
    expect(loadStudyPlan(store)).toEqual(stored);
    store.setItem("focli-plano-estudos", JSON.stringify({ ...stored, version: 2 }));
    expect(loadStudyPlan(store)).toBeNull();
    store.setItem("focli-plano-estudos", "{");
    expect(loadStudyPlan(store)).toBeNull();
  });
});
