import { Link } from "@tanstack/react-router";

export function Logo({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const text = size === "sm" ? "text-[1.7rem]" : "text-[2.1rem]";
  return (
    <Link to="/" aria-label="Página inicial" className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className={`${box} grid place-items-center rounded-[10px] bg-primary text-primary-foreground`}>
        <svg viewBox="0 0 32 32" fill="none" className="h-[70%] w-[70%]">
          <path d="m8 10 8 15 8-15" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="m16 5 2 5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </span>
      <span className={`font-display ${text} font-extrabold leading-none tracking-tight text-primary`}>
        volta<span className="text-mint-foreground">.</span>
      </span>
    </Link>
  );
}

export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z" strokeLinejoin="round" />
    </svg>
  );
}
