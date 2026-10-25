import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Logo } from "@/components/volta/Logo";
import { useVolta } from "@/lib/volta-store";

const LANDING_SECTIONS = [
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#companheiro", label: "Seu companheiro" },
  { href: "#planos", label: "Planos" },
] as const;

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const { mode } = useVolta();
  const inside = mode === "user" || mode === "guest";
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header className="relative mx-auto flex max-w-[1240px] items-center justify-between gap-3 px-5 py-5 md:px-10 md:py-7">
      <span className="hidden sm:block">
        <Logo />
      </span>
      <span className="sm:hidden">
        <Logo size="sm" />
      </span>
      <nav
        className="hidden items-center gap-8 text-sm text-muted-foreground lg:flex"
        aria-label="Seções da página"
      >
        {LANDING_SECTIONS.map((section) => (
          <a key={section.href} href={section.href} className="hover:text-foreground">
            {section.label}
          </a>
        ))}
      </nav>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4 lg:gap-6">
        {inside ? (
          <Link to="/hoje" className="btn-primary px-4 py-2.5 text-xs md:px-5 md:py-3 md:text-sm">
            Ir para Hoje <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <>
            <Link to="/entrar" className="text-sm font-semibold text-primary">
              Entrar
            </Link>
            <Link
              to="/cadastro"
              className="btn-primary inline-flex min-h-11 items-center justify-center px-3 text-[0.7rem] md:min-h-0 md:px-5 md:py-3 md:text-sm"
            >
              <span className="sm:hidden">Começar</span>
              <span className="hidden sm:inline">Começar gratuitamente</span>
              <ArrowRight className="hidden h-4 w-4 md:block" />
            </Link>
          </>
        )}
        <button
          type="button"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-foreground hover:bg-primary-softer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <nav
          id={menuId}
          aria-label="Seções da página"
          className="absolute inset-x-4 top-20 z-20 flex flex-col gap-1 rounded-[1.25rem] border border-border bg-card p-3 text-sm shadow-[var(--shadow-card)] lg:hidden"
        >
          {LANDING_SECTIONS.map((section) => (
            <a
              key={section.href}
              href={section.href}
              className="rounded-xl px-3 py-3 text-foreground hover:bg-primary-softer"
              onClick={() => setOpen(false)}
            >
              {section.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
