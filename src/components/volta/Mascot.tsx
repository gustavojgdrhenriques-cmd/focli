export type MascotColor = "lavanda" | "menta" | "dourado" | "rosa" | "oceano";

const MASCOT_SRC = "/mascote-capivara.webp";
const MASCOT_WIDTH = 310;
const MASCOT_HEIGHT = 237;
const DEFAULT_ALT = "Mascote capivara do Focli";

/** Single Focli capybara mascot. Legacy stage/color/float props are accepted and ignored. */
export function Mascot({
  className,
  alt,
  size,
  loading = "lazy",
  decoding = "async",
  stage: _stage,
  color: _color,
  float: _float,
}: {
  className?: string;
  alt?: string;
  size?: number;
  loading?: "lazy" | "eager";
  decoding?: "async" | "auto" | "sync";
  stage?: 1 | 2 | 3;
  color?: MascotColor;
  float?: boolean;
}) {
  const resolvedAlt = alt ?? DEFAULT_ALT;
  const decorative = resolvedAlt === "";
  return (
    <img
      src={MASCOT_SRC}
      alt={resolvedAlt}
      width={MASCOT_WIDTH}
      height={MASCOT_HEIGHT}
      decoding={decoding}
      loading={loading}
      aria-hidden={decorative ? true : undefined}
      className={["block h-auto max-w-full object-contain", className].filter(Boolean).join(" ")}
      style={size ? { width: size, height: "auto" } : undefined}
    />
  );
}
