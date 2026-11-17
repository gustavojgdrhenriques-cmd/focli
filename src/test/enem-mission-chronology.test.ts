import { expect, it } from "vitest";
import { DAILY_MISSION } from "@/lib/enem/catalog";
import { dailyMissionProgress } from "@/lib/enem/mission";

it("ordena o combo pelo instante real quando as datas têm fusos diferentes", () => {
  const [first, second, third] = DAILY_MISSION;
  const progress = dailyMissionProgress(
    [
      { questionId: first!.id, selected: 0, correct: true, at: "2026-11-08T11:30:00-03:00" },
      { questionId: second!.id, selected: 0, correct: true, at: "2026-11-08T14:45:00Z" },
      { questionId: third!.id, selected: 0, correct: false, at: "2026-11-08T12:00:00-03:00" },
    ],
    "account",
    true,
    new Date("2026-11-08T16:00:00Z"),
  );

  expect(progress).toMatchObject({ correct: 2, combo: 0, bestCombo: 2 });
});
