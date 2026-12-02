export const GUEST_QUOTA_COOKIE = "focli_guest_quota";
export const FREE_LIMIT = 5;

export function quotaDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Fortaleza",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function readQuotaIds(raw: string | undefined, now = new Date()) {
  const day = quotaDay(now);
  if (!raw) return [];
  const [storedDay, ids = ""] = raw.split("|");
  if (storedDay !== day) return [];
  return [...new Set(ids.split(",").filter(Boolean))];
}

export function writeQuotaCookie(ids: readonly string[], now = new Date()) {
  return `${quotaDay(now)}|${ids.join(",")}`;
}

export function quotaAllows(ids: readonly string[], questionId: string) {
  return ids.includes(questionId) || ids.length < FREE_LIMIT;
}
