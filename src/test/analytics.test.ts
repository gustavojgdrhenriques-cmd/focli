import { afterEach, describe, expect, it, vi } from "vitest";
import { trackEvent } from "@/lib/analytics";

describe("trackEvent", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete window.gtag;
  });

  it("does nothing when gtag is missing", () => {
    delete window.gtag;
    expect(() => trackEvent("guest_started", { origin: "/" })).not.toThrow();
  });

  it("does nothing when gtag is not a function", () => {
    Object.defineProperty(window, "gtag", { configurable: true, value: "blocked" });
    expect(() => trackEvent("guest_started", { origin: "/cadastro" })).not.toThrow();
  });

  it("does nothing when window is unavailable", () => {
    vi.stubGlobal("window", undefined);
    expect(() =>
      trackEvent("checkout_started", { provider: "stripe", plan: "premium_monthly" }),
    ).not.toThrow();
  });

  it("forwards a typed event to gtag", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackEvent("enem_question_answered", {
      user_type: "guest",
      area: "Matemática",
      is_correct: true,
      daily_count: 1,
    });
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "enem_question_answered", {
      user_type: "guest",
      area: "Matemática",
      is_correct: true,
      daily_count: 1,
    });
  });

  it("calls gtag without params when none are provided", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackEvent("guest_started");
    expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "guest_started");
  });
});
