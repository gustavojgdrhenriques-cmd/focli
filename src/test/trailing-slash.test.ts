import { describe, expect, it } from "vitest";
import { trailingSlashRedirect } from "@/lib/trailing-slash";

function redirect(method: string, href: string) {
  return trailingSlashRedirect(new Request(href, { method }));
}

describe("trailing slash redirect", () => {
  it("sends GET and HEAD to the same path without the trailing slash and keeps the query", () => {
    const materiais = redirect("GET", "https://focli.com.br/materiais/");
    expect(materiais?.status).toBe(301);
    expect(materiais?.headers.get("location")).toBe("/materiais");

    const guide = redirect("HEAD", "https://focli.com.br/guia-timer-de-estudo/");
    expect(guide?.status).toBe(301);
    expect(guide?.headers.get("location")).toBe("/guia-timer-de-estudo");

    expect(
      redirect("GET", "https://focli.com.br/materiais/?q=1&b=2")?.headers.get("location"),
    ).toBe("/materiais?q=1&b=2");
    expect(redirect("GET", "http://localhost:3000/premium/")?.headers.get("location")).toBe(
      "/premium",
    );
  });

  it("leaves the root, paths without a slash, other methods, and /api/ alone", () => {
    expect(redirect("GET", "https://focli.com.br/")).toBeNull();
    expect(redirect("GET", "https://focli.com.br/materiais")).toBeNull();
    expect(redirect("POST", "https://focli.com.br/materiais/")).toBeNull();
    expect(redirect("GET", "https://focli.com.br/api/")).toBeNull();
    expect(redirect("POST", "https://focli.com.br/api/public/payments/webhook/")).toBeNull();
    expect(redirect("GET", "https://focli.com.br/api/public/payments/webhook/?sig=1")).toBeNull();
    expect(redirect("GET", "https://focli.com.br/api/public/payments/cakto-webhook/")).toBeNull();
  });

  it("does not turn a double-slash path into a protocol-relative redirect", () => {
    expect(redirect("GET", "https://focli.com.br//evil.com/")).toBeNull();
  });
});
