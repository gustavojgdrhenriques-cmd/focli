import { describe, expect, it } from "vitest";
import { isGaClientId, readGaClientId } from "@/lib/ga4-client-id";

describe("GA4 client id cookie", () => {
  it("reads the numeric client id from GA1.1 and GA1.2 cookies", () => {
    expect(readGaClientId("_ga=GA1.1.1234567890.9876543210")).toBe("1234567890.9876543210");
    expect(readGaClientId("theme=light; _ga=GA1.2.111.222; other=1")).toBe("111.222");
  });

  it("returns null when the cookie is missing or malformed", () => {
    expect(readGaClientId(undefined)).toBeNull();
    expect(readGaClientId(null)).toBeNull();
    expect(readGaClientId("")).toBeNull();
    expect(readGaClientId("theme=light")).toBeNull();
    expect(readGaClientId("_ga=GA1.1.not-a-client")).toBeNull();
    expect(readGaClientId("not_ga=GA1.1.111.222")).toBeNull();
    expect(isGaClientId("111.222")).toBe(true);
    expect(isGaClientId("GA1.1.111.222")).toBe(false);
  });
});
