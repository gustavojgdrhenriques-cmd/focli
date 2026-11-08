import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Chip, EnemBrand } from "@/components/enem/ui";
import { APPLICATIONS } from "@/lib/enem/catalog";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

export const Route = createFileRoute("/enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Um pouco de ENEM todo dia — Focli" },
      {
        name: "description",
        content: "Pratique com questões oficiais do ENEM e entenda como resolvê-las.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EnemLanding,
});

function EnemLanding() {
  const { mode, startGuest } = useVolta();
  const navigate = useNavigate();
  return (
    <div className="enem-shell min-h-screen">
      <div className="mx-auto max-w-[1440px] px-5 pb-7 sm:px-10 xl:px-16">
        <header className="flex flex-wrap items-center justify-between gap-4 py-6">
          <EnemBrand />
          <div className="flex flex-wrap gap-2">
            <Link to="/entrar" className="enem-button enem-button-secondary">
              Entrar
            </Link>
            <Link to="/cadastro" className="enem-button">
              Começar grátis
            </Link>
          </div>
        </header>
        <main id="conteudo-principal" className="space-y-6">
          <section className="enem-hero flex flex-wrap items-center gap-6 rounded-[30px] p-6 sm:p-12 xl:gap-[60px]">
            <div className="min-w-0 flex-1 space-y-4">
              <Chip>QUESTÕES OFICIAIS DO ENEM</Chip>
              <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                Um pouco de ENEM
                <br /> todo dia.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#e2d3f5] sm:text-lg">
                Pratique com questões que já caíram, descubra como resolver cada uma e acompanhe a
                sua evolução.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to="/cadastro" className="enem-button enem-button-lime">
                  Começar grátis →
                </Link>
                <button
                  type="button"
                  disabled={mode === "loading"}
                  className="enem-button enem-button-secondary"
                  onClick={() => {
                    if (mode === "none") startGuest();
                    void navigate({ to: "/questoes" });
                  }}
                >
                  Explorar questões
                </button>
              </div>
            </div>
            <div className="hidden size-[342px] shrink-0 place-items-center lg:grid">
              <img
                src="/enem/study-orbit.svg"
                width="156"
                height="156"
                alt=""
                className="scale-[2.19]"
              />
            </div>
          </section>
          <section className="flex flex-wrap items-center justify-between gap-3">
            <p className="enem-kicker">Direto das provas do Inep</p>
            <div className="flex flex-wrap gap-2">
              {APPLICATIONS.map((application) => (
                <Chip tone="gray" key={application}>
                  {application}
                </Chip>
              ))}
            </div>
          </section>
          <section aria-label="Como funciona" className="grid gap-4 lg:grid-cols-3">
            {[
              [
                "01",
                "Pratique todo dia",
                "Abra a missão de hoje e responda um bloco curto de questões.",
                "bg-[#ede4ff]",
              ],
              [
                "02",
                "Entenda seu raciocínio",
                "Veja o gabarito depois de responder. No Plus, consulte a explicação nas questões comentadas.",
                "bg-[#ddf6ea]",
              ],
              [
                "03",
                "Volte aos seus erros",
                "No Plus, reúna tudo o que errou e refaça quando quiser.",
                "bg-[#effbdd]",
              ],
            ].map(([step, title, copy, color]) => (
              <article
                key={step}
                className={`space-y-2 rounded-[18px] border border-[#e4e0eb] p-5 ${color}`}
              >
                <p className="enem-kicker">{step}</p>
                <h2 className="font-display text-xl font-extrabold">{title}</h2>
                <p className="text-sm text-[#625b72]">{copy}</p>
              </article>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
