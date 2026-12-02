import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { enemRequest } from "@/lib/enem/remote";

export function AccountLinkForm({
  kind,
  onComplete,
}: {
  kind: "verify" | "reset";
  onComplete: () => void;
}) {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    const incoming = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (incoming) setToken(incoming);
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (kind === "reset" && password !== data.get("confirmation")) {
      setError("As senhas precisam ser iguais.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await enemRequest(kind === "verify" ? "/verify-email" : "/reset-password", {
        token,
        ...(kind === "reset" ? { password } : {}),
      });
      setToken("");
      setMessage(
        kind === "verify"
          ? "E-mail confirmado. Entre na sua conta."
          : "Senha atualizada. Entre com a nova senha.",
      );
      onComplete();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="enem-card mx-auto max-w-md space-y-5 p-6 sm:p-8">
      <h1 className="font-display text-3xl font-extrabold">
        {kind === "verify" ? "Confirme seu e-mail" : "Crie sua nova senha"}
      </h1>
      {message ? (
        <p role="status">{message}</p>
      ) : (
        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          {kind === "reset" && (
            <>
              <label className="block text-sm font-bold">
                Nova senha
                <input
                  className="field mt-2"
                  type="password"
                  name="password"
                  minLength={12}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
              </label>
              <label className="block text-sm font-bold">
                Repita a nova senha
                <input
                  className="field mt-2"
                  type="password"
                  name="confirmation"
                  minLength={12}
                  maxLength={128}
                  required
                  autoComplete="new-password"
                />
              </label>
            </>
          )}
          <p className="text-sm text-[#625b72]">
            {token
              ? "Use o botão para concluir a solicitação."
              : "Abra o link recebido por e-mail ou solicite um novo link na tela de entrada."}
          </p>
          <button className="enem-button" type="submit" disabled={busy || !token}>
            {busy ? "Aguarde…" : kind === "verify" ? "Confirmar e-mail" : "Salvar nova senha"}
          </button>
          {error && (
            <p role="alert" className="text-sm text-[#9c3224]">
              {error}
            </p>
          )}
        </form>
      )}
      <Link to="/entrar" className="enem-source text-sm">
        Voltar para entrar
      </Link>
    </section>
  );
}
