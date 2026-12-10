import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/volta/Logo";

type OAuthResult = {
  data: {
    redirect_url?: string;
    redirect_to?: string;
    client?: { name?: string; redirect_uri?: string };
    scope?: string;
    user?: { email?: string };
  } | null;
  error: { message: string } | null;
};
type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<OAuthResult>;
  approveAuthorization: (id: string) => Promise<OAuthResult>;
  denyAuthorization: (id: string) => Promise<OAuthResult>;
};
const oauth = () => (supabase.auth as unknown as { oauth: OAuthApi }).oauth;

export const Route = createFileRoute("/.lovable/oauth/consent")({
  staticData: { sitemap: false },
  ssr: false,
  head: () => ({
    meta: [
      { title: "Conectar aplicativo — Focli" },
      { name: "description", content: "Autorize ou recuse o acesso de um aplicativo à sua conta do Focli." },
      { property: "og:title", content: "Conectar aplicativo — Focli" },
      { property: "og:description", content: "Autorize ou recuse o acesso de um aplicativo à sua conta do Focli." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id:
      typeof s["authorization_id"] === "string" ? (s["authorization_id"] as string) : "",
  }),
  beforeLoad: async ({ search, location }) => {
    if (!search.authorization_id) throw new Error("Pedido de autorização ausente.");
    const { data } = await supabase.auth.getSession();
    const next = location.pathname + location.searchStr;
    if (!data.session) throw redirect({ to: "/entrar", search: { next } });
  },
  loader: async ({ location }) => {
    const id = new URLSearchParams(location.searchStr).get("authorization_id") ?? "";
    const { data, error } = await oauth().getAuthorizationDetails(id);
    if (error) throw new Error("Este pedido expirou ou não é válido.");
    const immediate = data?.redirect_url ?? data?.redirect_to;
    if (immediate && !data?.client) throw redirect({ href: immediate });
    const { data: u } = await supabase.auth.getUser();
    return {
      client: data?.client?.name ?? "Um aplicativo",
      redirectUri: data?.client?.redirect_uri ?? "",
      scope: data?.scope ?? "",
      email: u.user?.email ?? "",
    };
  },
  component: Consent,
  pendingComponent: () => (
    <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">
      Carregando…
    </main>
  ),
  errorComponent: ({ error }) => (
    <main className="grid min-h-screen place-items-center px-6 text-center text-sm">
      Não foi possível carregar este pedido:{" "}
      {error instanceof Error ? error.message : String(error)}
    </main>
  ),
});

const SCOPES: Record<string, string> = {
  openid: "Confirmar sua identidade",
  email: "Compartilhar seu e-mail",
  profile: "Compartilhar seu perfil básico",
};

function Consent() {
  const d = Route.useLoaderData();
  const { authorization_id } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(approve: boolean) {
    setBusy(true);
    const { data, error } = approve
      ? await oauth().approveAuthorization(authorization_id)
      : await oauth().denyAuthorization(authorization_id);
    if (error) {
      setBusy(false);
      setError(
        approve
          ? "Não foi possível aprovar. Tente de novo."
          : "Não foi possível cancelar. Tente de novo.",
      );
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("O servidor não retornou um destino.");
      return;
    }
    window.location.href = target;
  }

  const scopes = d.scope.split(" ").filter(Boolean);
  let host = "";
  try {
    host = d.redirectUri ? new URL(d.redirectUri).host : "";
  } catch {
    host = d.redirectUri;
  }

  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 py-10">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-sm">
        <Logo size="sm" />
        <h1 className="mt-6 text-2xl font-bold">Conectar {d.client} ao Focli</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Isso permite que {d.client} use o Focli como você{d.email ? ` (${d.email})` : ""},
          consultando seu progresso de foco.
        </p>
        {host && <p className="mt-2 text-xs text-muted-foreground">Destino: {host}</p>}
        {scopes.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm">
            {scopes.map((s) => (
              <li key={s}>• {SCOPES[s] ?? `Permissão adicional: ${s}`}</li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          Isso não ignora as permissões do Focli: só seus próprios dados ficam acessíveis.
        </p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="mt-6 grid gap-3">
          <button disabled={busy} onClick={() => decide(true)} className="btn-primary w-full py-3">
            Aprovar
          </button>
          <button
            disabled={busy}
            onClick={() => decide(false)}
            className="btn-outline w-full py-3 text-sm"
          >
            Cancelar conexão
          </button>
        </div>
      </div>
    </main>
  );
}
