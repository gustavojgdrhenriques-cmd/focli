import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("brand button focus styles", () => {
  it("declara anel visível de teclado em btn-primary e btn-outline", () => {
    const css = readFileSync(path.resolve("src/styles.css"), "utf8");
    expect(css).toMatch(/@utility btn-primary[\s\S]*&:focus-visible \{/);
    expect(css).toMatch(/@utility btn-outline[\s\S]*&:focus-visible \{/);
  });
});
