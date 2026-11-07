import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { VoltaProvider } from "@/lib/volta-store";
import { SELF_HOSTED_ENEM } from "@/lib/enem/remote";
import { SelfHostedApp } from "@/components/enem/SelfHostedApp";

function NotFoundComponent() {
  return (
    <main
      id="conteudo-principal"
      tabIndex={-1}
      className="flex min-h-screen items-center justify-center bg-background px-4"
    >
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Esse caminho não existe. Mas sempre dá para voltar.
        </p>
        <div className="mt-6">
          <Link to="/" className="btn-primary px-5 py-2.5 text-sm">
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <main
      id="conteudo-principal"
      tabIndex={-1}
      className="flex min-h-screen items-center justify-center bg-background px-4"
    >
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Tente de novo.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-primary px-5 py-2.5 text-sm"
          >
            Tentar de novo
          </button>
          <a href="/" className="btn-outline px-5 py-2.5 text-sm">
            Início
          </a>
        </div>
      </div>
    </main>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { property: "og:site_name", content: "Focli" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "google-adsense-account", content: "ca-pub-1264583565053867" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return SELF_HOSTED_ENEM ? (
    <SelfHostedRootShell>{children}</SelfHostedRootShell>
  ) : (
    <DocumentShell>{children}</DocumentShell>
  );
}

function SelfHostedRootShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <DocumentShell
      accountLinkPage={["/entrar", "/cadastro", "/redefinir-senha"].includes(pathname)}
    >
      {children}
    </DocumentShell>
  );
}

function DocumentShell({
  children,
  accountLinkPage = false,
}: {
  children: ReactNode;
  accountLinkPage?: boolean;
}) {
  return (
    <html lang="pt-BR">
      <head>
        {!accountLinkPage && (
          <>
            <script
              async
              src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1264583565053867"
              crossOrigin="anonymous"
            />
            <script
              async
              src="https://www.googletagmanager.com/gtag/js?id=G-NSWHCDRVK0"
              data-focli-gtag="true"
            />
            <script
              data-focli-gtag-config="true"
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-NSWHCDRVK0');`,
              }}
            />
          </>
        )}
        <HeadContent />
      </head>
      <body>
        <a
          href="#conteudo-principal"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-3 focus:text-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
        >
          Pular para o conteúdo principal
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      {SELF_HOSTED_ENEM ? (
        <SelfHostedApp />
      ) : (
        <VoltaProvider>
          <Outlet />
          <Toaster position="top-center" richColors />
        </VoltaProvider>
      )}
    </QueryClientProvider>
  );
}
