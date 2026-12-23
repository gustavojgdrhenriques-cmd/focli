import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import studyCss from "../components/enem/study.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { PublicSiteHeader } from "@/components/site/PublicSiteHeader";
import { Mascot } from "@/components/volta/Mascot";
import { VoltaProvider } from "@/lib/volta-store";

function NotFoundComponent() {
  return (
    <div className="enem-shell min-h-dvh">
      <title>Página não encontrada — Focli</title>
      <PublicSiteHeader />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="grid min-h-[calc(100dvh-4rem)] place-items-center p-4 sm:p-6"
      >
        <div className="enem-card w-full max-w-md p-6 text-center sm:p-8">
          <Mascot alt="" size={88} className="mx-auto" />
          <p className="enem-kicker mt-4">Erro 404</p>
          <h1 className="mt-3 font-display text-[clamp(1.7rem,4vw,2.15rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            Página não encontrada
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--enem-muted)]">
            Esse caminho não existe. Mas sempre dá para voltar.
          </p>
          <div className="mt-6">
            <Link to="/" className="enem-button w-full sm:w-auto">
              Voltar ao início
            </Link>
          </div>
        </div>
      </main>
    </div>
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
      className="enem-shell grid min-h-dvh place-items-center p-4 sm:p-6"
    >
      <div className="enem-card w-full max-w-md p-6 text-center sm:p-8">
        <Mascot alt="" size={88} className="mx-auto" />
        <h1 className="mt-4 font-display text-[clamp(1.7rem,4vw,2.15rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--enem-muted)]">
          Algo deu errado do nosso lado. Tente de novo.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="enem-button w-full sm:w-auto"
          >
            Tentar de novo
          </button>
          <a href="/" className="enem-button enem-button-secondary">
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
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: studyCss },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&family=Source+Serif+4:opsz,wght@8..60,600;8..60,700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const GA_MEASUREMENT_ID = "G-DHFJY10C0W";

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          data-focli-gtag="true"
        />
        <script
          data-focli-gtag-config="true"
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`,
          }}
        />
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
      <VoltaProvider>
        <Outlet />
        <Toaster position="top-center" richColors />
      </VoltaProvider>
    </QueryClientProvider>
  );
}
