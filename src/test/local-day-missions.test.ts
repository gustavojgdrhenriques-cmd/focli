import { afterEach, describe, expect, it, vi } from "vitest";
import { saoPauloDay } from "@/lib/volta-data";

describe("São Paulo day for logged-in missions", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps 23:59Z and the next 02:59Z on the same local date", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-15T23:59:00Z"));
    const day = saoPauloDay();
    expect(day).toBe("2026-06-15");
    vi.setSystemTime(new Date("2026-06-16T00:00:00Z"));
    expect(saoPauloDay()).toBe(day);
    vi.setSystemTime(new Date("2026-06-16T02:59:00Z"));
    expect(saoPauloDay()).toBe(day);
    vi.setSystemTime(new Date("2026-06-16T03:00:00Z"));
    expect(saoPauloDay()).toBe("2026-06-16");
  });
});
