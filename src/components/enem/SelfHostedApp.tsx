import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { EnemBrand, PlusGate } from "./ui";
import { Bank, Notebook, Today } from "./StudyPages";
import { Mission, Quiz } from "./Quiz";
import { PracticeContext } from "./context";
import { QUESTIONS_BY_ID } from "@/lib/enem/catalog";
import {
  EnemApiError,
  correctionSchema,
  enemRequest,
  snapshotSchema,
  type Snapshot,
} from "@/lib/enem/remote";
import { Progress } from "./Progress";
import { AccountLinkForm } from "./AccountLinkForm";
import type { Attempt } from "@/lib/enem/attempts";
import "./study.css";

const sessionEvent = "focli:enem:session-changed";
const nav = [
  ["/hoje", "Hoje"],
  ["/questoes", "Questões"],
  ["/caderno-de-erros", "Caderno de Erros"],
  ["/progresso-enem", "Progresso"],
  ["/planos-enem", "Plus"],
] as const;

export function SelfHostedApp() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const active = useRef(false);
  const mutationPending = useRef(false);
  const refreshQueued = useRef(false);
  const { pathname, searchStr } = useLocation();
  const navigate = useNavigate();
  const refresh = useCallback(async () => {
    if (mutationPending.current) {
      refreshQueued.current = true;
      return;
    }
    const current = ++generation.current;
    try {
      const value = snapshotSchema.parse(await enemRequest("/state"));
      if (current === generation.current && active.current) {
        setSnapshot(value);
        setError("");
      }
    } catch (failure) {
      if (current !== generation.current || !active.current) return;
      setSnapshot(null);
      setError(
        failure instanceof EnemApiError && failure.status === 401 ? "" : (failure as Error).message,
      );
    } finally {
      if (current === generation.current && active.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    active.current = true;
    void refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === sessionEvent || event.key === null) {
        generation.current++;
        setSnapshot(null);
        setLoading(true);
        void refresh();
      }
    };
    const onFocus = () => {
      void refresh();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    return () => {
      active.current = false;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  function announceSession() {
    try {
      window.localStorage.setItem(sessionEvent, crypto.randomUUID());
    } catch {
      /* Focus also refreshes the session. */
    }
  }
  async function authenticate(mode: "login" | "register", email: string, password: string) {
    await enemRequest("/" + mode, { email, password });
    if (mode === "register") return;
    announceSession();
    await refresh();
    await navigate({ to: "/hoje" });
  }
  async function logout() {
    const owner = snapshot?.id;
    mutationPending.current = true;
    ++generation.current;
    setSnapshot(null);
    setLoading(true);
    try {
      await enemRequest("/logout", {}, owner);
      announceSession();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      ++generation.current;
      setSnapshot(null);
      mutationPending.current = false;
      refreshQueued.current = false;
      setLoading(false);
    }
  }
  async function record(attempt: Attempt, requestId?: string) {
    if (!snapshot || !requestId) throw new Error("Entre novamente para salvar sua resposta.");
    if (mutationPending.current) throw new Error("Aguarde a resposta anterior terminar.");
    const current = ++generation.current;
    mutationPending.current = true;
    try {
      const value = correctionSchema.parse(
        await enemRequest(
          "/attempts",
          {
            requestId,
            questionId: attempt.questionId,
            selected: attempt.selected,
          },
          snapshot.id,
        ),
      );
      if (current !== generation.current || !active.current)
        throw new Error("A sessão mudou. Confira sua conta.");
      setSnapshot((previous) =>
        previous?.id === snapshot.id
          ? {
              ...previous,
              attempts: [
                ...previous.attempts.filter((item) => item.requestId !== value.requestId),
                value,
              ],
            }
          : previous,
      );
      return value;
    } catch (failure) {
      if (failure instanceof EnemApiError && [401, 409].includes(failure.status)) void refresh();
      throw failure;
    } finally {
      mutationPending.current = false;
      if (refreshQueued.current) {
        refreshQueued.current = false;
        void refresh();
      }
    }
  }

  return (
    <div className="enem-shell min-h-screen">
      <div className="mx-auto max-w-[1280px] px-5 pb-8 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <EnemBrand />
          <p className="text-xs text-[#625b72]">Ambiente local de teste</p>
          {snapshot && (
            <button className="enem-button enem-button-secondary" onClick={() => void logout()}>
              Sair
            </button>
          )}
        </header>
        <main id="conteudo-principal">
          {pathname === "/redefinir-senha" ||
          new URLSearchParams(searchStr).get("conta") === "confirmar" ? (
            <AccountLinkForm
              key={pathname + searchStr}
              kind={pathname === "/redefinir-senha" ? "reset" : "verify"}
              onComplete={() => {
                announceSession();
                void refresh();
              }}
            />
          ) : loading ? (
            <p role="status">Carregando sua conta…</p>
          ) : error ? (
            <div role="alert" className="enem-card space-y-4 p-6">
              <p>{error}</p>
              <button
                className="enem-button"
                onClick={() => {
                  setLoading(true);
                  void refresh();
                }}
              >
                Tentar novamente
              </button>
            </div>
          ) : !snapshot ? (
            <AccountForm
              key={pathname}
              register={pathname === "/cadastro"}
              onSubmit={authenticate}
            />
          ) : (
            <PracticeContext.Provider
              key={snapshot.id}
              value={{
                ready: true,
                hasPlus: snapshot.hasPlus,
                attempts: snapshot.attempts,
                record,
              }}
            >
              <nav aria-label="Navegação do ENEM" className="mb-6 flex flex-wrap gap-2">
                {nav.map(([to, label]) => (
                  <Link
                    key={to}
                    to={to}
                    className="enem-button enem-button-secondary"
                    aria-current={pathname === to ? "page" : undefined}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
              <SelfHostedPage pathname={pathname} searchStr={searchStr} />
            </PracticeContext.Provider>
          )}
        </main>
      </div>
    </div>
  );
}

function AccountForm({
  register,
  onSubmit,
}: {
  register: boolean;
  onSubmit: (mode: "login" | "register", email: string, password: string) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  async function requestLink(path: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await enemRequest(path, { email });
      setMessage("Se o endereço estiver cadastrado e elegível, você receberá um link por e-mail.");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await onSubmit(
        register ? "register" : "login",
        String(data.get("email")),
        String(data.get("password")),
      );
      if (register) setMessage("Confira seu e-mail para confirmar a conta antes de entrar.");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="enem-card mx-auto max-w-md space-y-5 p-6 sm:p-8">
      <h1 className="font-display text-3xl font-extrabold">
        {register ? "Crie sua conta no Focli" : "Entre para continuar seu ENEM"}
      </h1>
      <p className="text-sm text-[#625b72]">Guarde suas respostas e acompanhe seu progresso.</p>
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <fieldset className="space-y-4" disabled={busy}>
          <label className="block text-sm font-bold">
            E-mail
            <input
              className="field mt-2"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
          <label className="block text-sm font-bold">
            Senha
            <input
              className="field mt-2"
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
              required
            />
          </label>
          {register && <p className="text-xs text-[#625b72]">Use pelo menos 12 caracteres.</p>}
          <button className="enem-button w-full" type="submit">
            {busy ? "Aguarde…" : register ? "Criar conta" : "Entrar"}
          </button>
        </fieldset>
        {!register && (
          <div className="flex flex-wrap gap-3">
            <button
              className="enem-source text-sm"
              disabled={busy}
              type="button"
              onClick={() => void requestLink("/forgot-password")}
            >
              Esqueci minha senha
            </button>
            <button
              className="enem-source text-sm"
              disabled={busy}
              type="button"
              onClick={() => void requestLink("/resend-verification")}
            >
              Reenviar confirmação
            </button>
          </div>
        )}
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-[#9c3224]">
            {error}
          </p>
        )}
      </form>
      <Link to={register ? "/entrar" : "/cadastro"} className="enem-source text-sm">
        {register ? "Já tenho uma conta" : "Criar uma conta"}
      </Link>
    </section>
  );
}

function SelfHostedPage({ pathname, searchStr }: { pathname: string; searchStr: string }) {
  const search = new URLSearchParams(searchStr);
  if (pathname === "/questoes") {
    if (search.get("sessao") === "missao") return <Mission />;
    const question = QUESTIONS_BY_ID.get(search.get("questao") ?? "");
    if (question)
      return (
        <Quiz
          key={question.id + searchStr}
          question={question}
          retry={search.get("sessao") === "revisao"}
        />
      );
    return <Bank key={search.get("area") ?? "all"} initialArea={search.get("area") ?? undefined} />;
  }
  if (pathname === "/caderno-de-erros") return <Notebook />;
  if (pathname === "/progresso-enem") return <Progress remote />;
  if (pathname === "/planos-enem")
    return (
      <div className="space-y-4">
        <h1 className="font-display text-3xl font-extrabold">Focli Plus</h1>
        <PlusGate />
        <p className="text-sm text-[#625b72]">O acesso Plus é definido na sua conta de teste.</p>
      </div>
    );
  return <Today />;
}
