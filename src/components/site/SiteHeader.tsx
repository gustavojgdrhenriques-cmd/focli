import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { FocliLogo } from "@/components/site/FocliLogo";
import { useVolta } from "@/lib/volta-store";

const NAV_ITEMS = [
  { to: "/hoje", label: "Hoje" },
  { to: "/questoes", label: "Questões" },
  { to: "/materiais", label: "Materiais" },
  { to: "/premium", label: "Focli Plus" },
] as const;

function isActivePath(pathname: string, to: (typeof NAV_ITEMS)[number]["to"]) {
  if (to === "/materiais") return pathname === "/materiais" || pathname.startsWith("/materiais/");
  return pathname === to;
}

function navClass(active: boolean) {
  return (
    "inline-flex min-h-11 items-center px-1 text-sm " +
    (active
      ? "font-semibold text-foreground underline decoration-[#1F4ED8] decoration-2 underline-offset-8"
      : "text-muted-foreground hover:text-foreground")
  );
}

export function SiteHeader() {
  const { mode, state, signOut } = useVolta();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const accountId = useId();
  const loggedIn = mode === "user";
  const name = loggedIn ? state.profile.display_name || "Você" : "";
  const initial = (name || "V").charAt(0).toUpperCase();

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !accountOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
      if (accountOpen) {
        setAccountOpen(false);
        accountButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, accountOpen]);

  function renderLinks() {
    return NAV_ITEMS.map(({ to, label }) => {
      const active = isActivePath(pathname, to);
      return (
        <Link
          key={to}
          to={to}
          className={navClass(active)}
          aria-current={active ? "page" : undefined}
          onClick={() => setMenuOpen(false)}
        >
          {label}
        </Link>
      );
    });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-[#F6F1EB]/95">
      <div className="mx-auto flex min-h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <FocliLogo />

        <nav aria-label="Navegação do site" className="hidden items-center gap-6 md:flex">
          {renderLinks()}
        </nav>

        <div className="flex items-center gap-2">
          {loggedIn ? (
            <div className="relative">
              <button
                ref={accountButton}
                type="button"
                aria-label="Menu da conta"
                aria-expanded={accountOpen}
                aria-controls={accountId}
                aria-haspopup="menu"
                className="grid size-11 place-items-center rounded-full border border-border bg-card text-sm font-bold"
                onClick={() => setAccountOpen((open) => !open)}
              >
                {initial}
              </button>
              {accountOpen && (
                <div
                  id={accountId}
                  role="menu"
                  className="absolute right-0 mt-2 min-w-40 rounded-lg border border-border bg-card p-2 shadow-sm"
                >
                  <p className="px-2 py-1 text-xs text-muted-foreground">{name}</p>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex min-h-11 w-full items-center rounded-md px-2 text-sm font-semibold hover:bg-muted"
                    onClick={async () => {
                      setAccountOpen(false);
                      await signOut();
                      void navigate({ to: "/" });
                    }}
                  >
                    Sair
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/entrar"
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-4 text-sm font-semibold"
            >
              Entrar
            </Link>
          )}

          <button
            ref={menuButton}
            type="button"
            className="grid size-11 place-items-center rounded-lg md:hidden"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id={menuId}
          aria-label="Navegação do site"
          className="border-t border-border px-4 py-3 md:hidden"
        >
          <div className="flex flex-col">{renderLinks()}</div>
        </nav>
      )}
    </header>
  );
}
