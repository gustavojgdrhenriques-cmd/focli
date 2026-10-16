import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable/index";
import { useVolta } from "@/lib/volta-store";
import { Logo } from "./Logo";
import { Mascot } from "./Mascot";

export function AuthLayout({ children, stay = false }: { children: ReactNode; stay?: boolean }) {
  const { mode } = useVolta();
  const navigate = useNavigate();
  useEffect(() => {
    if (mode === "user" && !stay) navigate({ to: "/hoje" });
  }, [mode, navigate, stay]);

  return (
    <div className="grid min-h-screen md:grid-cols-[47.5%_1fr]">
      <aside className="relative hidden flex-col bg-primary-soft px-14 py-10 md:flex">
        <Logo />
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="eyebrow">Um passo de cada vez</p>
          <h1 className="mt-6 text-[3.1rem] font-extrabold leading-[1.1]">Todo recomeço<br />merece um<br /><span className="text-primary">companheiro.</span></h1>
          <Mascot className="mt-8 w-64 self-start" />
          <p className="text-sm text-muted-foreground">Menos cobrança. Mais pequenas vitórias.</p>
        </div>
        <p className="text-[0.7rem] text-subtle">Um espaço para voltar para você.</p>
      </aside>
      <main className="flex flex-col bg-card px-6 py-8 md:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-primary"><ArrowLeft className="h-4 w-4" /> Voltar ao início</Link>
          <span className="md:hidden"><Logo size="sm" /></span>
        </div>
        <div className="mx-auto flex w-full max-w-[365px] flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}

export function SocialButtons() {
  const go = async (provider: "google" | "lovable") => {
    const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/entrar" });
    if (r.error) toast.error("Não deu para entrar agora. Tente de novo.");
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      <button type="button" onClick={() => go("google")} className="btn-outline py-3 text-sm text-foreground">
        <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8Z" /><path fill="#34A853" d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23Z" /><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.2a11 11 0 0 0 0 9.9l3.6-2.8Z" /><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4Z" /></svg>
        Google
      </button>
      <button type="button" onClick={() => go("lovable")} className="btn-outline py-3 text-sm text-foreground">
        <span className="h-3.5 w-3.5 rounded-full bg-[conic-gradient(from_180deg,_#ff7a59,_#ff4f9a,_#7b61ff,_#ff7a59)]" />
        Lovable
      </button>
    </div>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-[0.68rem] text-subtle">
      <span className="h-px flex-1 bg-border" />{label}<span className="h-px flex-1 bg-border" />
    </div>
  );
}
