import { describe, expect, it } from "vitest";
import { oauthReturnPath } from "@/lib/oauth-return-path";

describe("OAuth return path", () => {
  it("keeps the local consent request after login", () => {
    expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=synthetic-local")).toBe(
      "/.lovable/oauth/consent?authorization_id=synthetic-local",
    );
  });

  it.each([
    "https://attacker.example/",
    "//attacker.example/",
    "/\\attacker.example/",
    "/\u0000attacker.example/",
    "/\u001fattacker.example/",
    "/\u007fattacker.example/",
    42,
    null,
  ])("rejects an unsafe return destination: %s", (input) => {
    expect(oauthReturnPath(input)).toBe("/");
  });
});
