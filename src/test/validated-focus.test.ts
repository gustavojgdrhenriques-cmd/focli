import { describe, expect, it } from "vitest";
import {
  countdownSecondsUntil,
  remainingFocusSeconds,
  type ValidatedFocusAttempt,
} from "@/lib/validated-focus";

const base: ValidatedFocusAttempt = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  user_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  selected_duration_seconds: 300,
  status: "running",
  started_at: "2026-01-01T00:00:00Z",
  running_since: "2026-01-01T00:00:00Z",
  accumulated_seconds: 0,
  completed_at: null,
  expires_at: "2026-01-01T03:00:00Z",
  revision: 0,
};

describe("validated focus display timer", () => {
  it("shows server-accumulated and current elapsed time", () => {
    expect(
      remainingFocusSeconds(
        { ...base, accumulated_seconds: 60 },
        Date.parse("2026-01-01T00:01:00Z"),
      ),
    ).toBe(180);
  });
  it("does not count a paused interval", () => {
    expect(
      remainingFocusSeconds(
        { ...base, status: "paused", running_since: null, accumulated_seconds: 120 },
        Date.parse("2026-01-02T00:00:00Z"),
      ),
    ).toBe(180);
  });
  it("never displays a negative remaining time", () => {
    expect(remainingFocusSeconds(base, Date.parse("2026-01-01T00:10:00Z"))).toBe(0);
  });
  it("keeps one second visible until the real deadline", () => {
    expect(countdownSecondsUntil(300000, 299500)).toBe(1);
    expect(countdownSecondsUntil(300000, 300000)).toBe(0);
  });
});
