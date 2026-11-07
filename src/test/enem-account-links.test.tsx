import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, type ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AccountLinkForm } from "@/components/enem/AccountLinkForm";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/enem/remote", () => ({ enemRequest: api }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));
beforeEach(() => {
  api.mockReset().mockResolvedValue({});
  window.history.replaceState({}, "", "/entrar?conta=confirmar#token=" + "a".repeat(64));
});
afterEach(cleanup);
it("abrir o link preserva o token em memória e aguarda confirmação por botão", async () => {
  const complete = vi.fn();
  render(
    <StrictMode>
      <AccountLinkForm kind="verify" onComplete={complete} />
    </StrictMode>,
  );
  expect(window.location.hash).toBe("");
  expect(api).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Confirmar e-mail" }));
  expect(await screen.findByRole("status")).toHaveTextContent("E-mail confirmado");
  expect(api).toHaveBeenCalledWith("/verify-email", { token: "a".repeat(64) });
  expect(complete).toHaveBeenCalledTimes(1);
});
it("só redefine a senha após confirmar senhas iguais e exibe o erro do link expirado", async () => {
  const complete = vi.fn();
  api.mockRejectedValueOnce(new Error("Link inválido ou expirado."));
  render(<AccountLinkForm kind="reset" onComplete={complete} />);
  fireEvent.change(screen.getByLabelText("Nova senha", { exact: true }), {
    target: { value: "Synthetic-new-password-12" },
  });
  fireEvent.change(screen.getByLabelText("Repita a nova senha"), {
    target: { value: "Synthetic-other-password-12" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
  expect(screen.getByRole("alert")).toHaveTextContent("As senhas precisam ser iguais");
  expect(api).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Repita a nova senha"), {
    target: { value: "Synthetic-new-password-12" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Link inválido ou expirado");
  expect(complete).not.toHaveBeenCalled();
  api.mockResolvedValueOnce({});
  fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Senha atualizada");
  expect(complete).toHaveBeenCalledTimes(1);
});
