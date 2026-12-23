import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRouter,
  HeadContent,
  RouterContextProvider,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { routeTree } from "@/routeTree.gen";

describe("404 page", () => {
  afterEach(cleanup);

  it("renders the public header and title without throwing", async () => {
    const errors: unknown[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });
    const router = createRouter({
      routeTree,
      history: createMemoryHistory({ initialEntries: ["/rota-inexistente"] }),
      context: { queryClient: new QueryClient() },
    });
    await router.load().catch(() => undefined);
    expect(() => render(<RouterProvider router={router} />)).not.toThrow();
    expect(
      screen.getByRole("heading", { level: 1, name: "Página não encontrada" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Página inicial do Focli" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Hoje" })).toHaveAttribute("href", "/hoje");
    expect(screen.getByRole("link", { name: "Questões" })).toHaveAttribute("href", "/questoes");
    expect(screen.getByRole("link", { name: "Materiais" })).toHaveAttribute("href", "/materiais");
    expect(screen.getByRole("link", { name: "Focli Plus" })).toHaveAttribute("href", "/premium");
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
    const head = renderToStaticMarkup(
      <RouterContextProvider router={router}>
        <HeadContent />
      </RouterContextProvider>,
    );
    expect(`${document.title}\n${head}\n${document.head.innerHTML}`).toContain(
      "Página não encontrada",
    );
    expect(errors.flat().join("\n")).not.toMatch(/useVolta fora do VoltaProvider/);
    spy.mockRestore();
  });
});
