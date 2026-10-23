import { Link } from "@tanstack/react-router";

export function Logo({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-10 w-10" : "h-14 w-14";
  return (
    <Link to="/" aria-label="Página inicial" className={`inline-flex items-center ${className}`}>
      <img
        src="/logo-focli.webp"
        alt="Focli"
        width={112}
        height={112}
        className={`${box} h-auto object-contain select-none ${size === "sm" ? "w-9" : "w-12"}`}
        draggable={false}
      />
    </Link>
  );
}

export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      <path
        d="M12 2c.6 5.4 4.6 9.4 10 10-5.4.6-9.4 4.6-10 10-.6-5.4-4.6-9.4-10-10 5.4-.6 9.4-4.6 10-10Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}
