import { Link } from "@tanstack/react-router";

export function FocliLogo() {
  return (
    <Link
      to="/"
      aria-label="Página inicial do Focli"
      className="inline-flex min-h-11 items-center gap-2 text-foreground"
    >
      <svg viewBox="0 0 26 34" className="h-8 w-[1.55rem] shrink-0" aria-hidden>
        <path
          fill="currentColor"
          d="M2.4 1.2h20.4c.7 0 1.2.5 1.2 1.2v3.3c0 .7-.5 1.2-1.2 1.2H8.6v4.4h11.3c.7 0 1.2.5 1.2 1.2v3.2c0 .7-.5 1.2-1.2 1.2H8.6v8.3c0 .7-.5 1.2-1.2 1.2H3.6c-.7 0-1.2-.5-1.2-1.2V1.2Z"
        />
        <circle cx="13" cy="30.6" r="2.15" fill="currentColor" />
      </svg>
      <span className="font-display text-[1.7rem] font-semibold leading-none tracking-tight">
        Focli
      </span>
    </Link>
  );
}
