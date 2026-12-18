import type { StudyPlan, StudyPlanInput } from "./rules";

export const STUDY_PLAN_STORAGE_KEY = "focli-plano-estudos";
export const STUDY_PLAN_VERSION = 1;

export type StoredStudyPlan = {
  version: typeof STUDY_PLAN_VERSION;
  savedAt: string;
  inputs: StudyPlanInput;
  plan: StudyPlan;
};

type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function saveStudyPlan(
  stored: StoredStudyPlan,
  storage: KeyValueStore = localStorage,
): void {
  storage.setItem(STUDY_PLAN_STORAGE_KEY, JSON.stringify(stored));
}

export function loadStudyPlan(
  storage: Pick<KeyValueStore, "getItem"> = localStorage,
): StoredStudyPlan | null {
  const raw = storage.getItem(STUDY_PLAN_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredStudyPlan>;
    if (parsed.version !== STUDY_PLAN_VERSION) return null;
    if (!parsed.inputs || !parsed.plan || !Array.isArray(parsed.plan.weeks)) return null;
    if (typeof parsed.plan.courseId !== "string" || typeof parsed.inputs.courseId !== "string")
      return null;
    return parsed as StoredStudyPlan;
  } catch {
    return null;
  }
}
