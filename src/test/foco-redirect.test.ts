import { isRedirect } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { Route } from "@/routes/_volta.foco";

describe("/foco redirect", () => {
  it("sends /foco to the study plan with HTTP 301", () => {
    const beforeLoad = Route.options.beforeLoad;
    expect(beforeLoad).toBeTypeOf("function");
    try {
      beforeLoad?.({} as never);
      throw new Error("missing redirect");
    } catch (error) {
      expect(isRedirect(error)).toBe(true);
      if (!isRedirect(error)) throw error;
      expect(error.options).toMatchObject({
        to: "/plano-de-estudos-enem",
        statusCode: 301,
      });
    }
  });
});
