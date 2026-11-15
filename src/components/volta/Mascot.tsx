import { useId } from "react";

export type MascotColor = "lavanda" | "menta" | "dourado" | "rosa" | "oceano";

const palettes: Record<
  MascotColor,
  { a: string; b: string; c: string; feet: string; ear: string; belly: string }
> = {
  lavanda: {
    a: "#E4D8FF",
    b: "#C2ADF0",
    c: "#A58BDD",
    feet: "#AC94DA",
    ear: "#EADFFF",
    belly: "#ECE2FF",
  },
  menta: {
    a: "#DDF5E7",
    b: "#AEDFC3",
    c: "#86C4A2",
    feet: "#8FC2A6",
    ear: "#E3F6EA",
    belly: "#E8F8EE",
  },
  dourado: {
    a: "var(--volti-gold-a)",
    b: "var(--volti-gold-b)",
    c: "var(--volti-gold-c)",
    feet: "var(--volti-gold-c)",
    ear: "var(--volti-gold-a)",
    belly: "var(--volti-gold-a)",
  },
  rosa: {
    a: "var(--volti-rose-a)",
    b: "var(--volti-rose-b)",
    c: "var(--volti-rose-c)",
    feet: "var(--volti-rose-c)",
    ear: "var(--volti-rose-a)",
    belly: "var(--volti-rose-a)",
  },
  oceano: {
    a: "var(--volti-ocean-a)",
    b: "var(--volti-ocean-b)",
    c: "var(--volti-ocean-c)",
    feet: "var(--volti-ocean-c)",
    ear: "var(--volti-ocean-a)",
    belly: "var(--volti-ocean-a)",
  },
};

/** Volti, recriado a partir do SVG do protótipo. stage 1 = Broto, 2 = Companheiro, 3 = Guardião do Foco. */
export function Mascot({
  stage = 1,
  color = "lavanda",
  className,
  float = true,
  mood = "calm",
}: {
  stage?: 1 | 2 | 3;
  color?: MascotColor;
  className?: string;
  float?: boolean;
  mood?: "calm" | "celebrating";
}) {
  const id = useId().replace(/:/g, "");
  const p = palettes[color] ?? palettes.lavanda;
  const body = `url(#${id}b)`;
  const celebrating = mood === "celebrating";
  return (
    <svg
      viewBox="0 0 340 310"
      role="img"
      aria-label={`Volti, estágio ${stage}${celebrating ? ", comemorando" : ""}`}
      className={className}
    >
      <defs>
        <radialGradient id={`${id}b`} cx=".35" cy=".22" r=".8">
          <stop stopColor={p.a} />
          <stop offset=".65" stopColor={p.b} />
          <stop offset="1" stopColor={p.c} />
        </radialGradient>
        <filter id={`${id}s`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      <ellipse
        cx="174"
        cy="278"
        rx="85"
        ry="12"
        fill="#9680B4"
        opacity=".15"
        filter={`url(#${id}s)`}
      />
      {stage === 3 && (
        <>
          <ellipse
            cx="170"
            cy="166"
            rx="122"
            ry="114"
            fill="none"
            stroke="#D9C48E"
            strokeWidth="2"
            strokeDasharray="4 10"
          />
          <path d="m145 42 7-23 18 14 19-14 8 23" fill="#FFD978" />
        </>
      )}
      <g className={float ? "float-slow" : undefined}>
        <path
          d="M103 120C77 102 75 53 90 48c17-6 51 40 50 61M198 107c3-27 33-64 49-58 16 7 8 54-15 74"
          fill={body}
        />
        <path
          d="M102 91c-5-14-7-26-4-28 5-1 17 16 22 27m99 0c7-16 16-27 20-25 3 3 1 16-5 30"
          stroke={p.ear}
          strokeWidth="8"
          strokeLinecap="round"
          opacity=".8"
          fill="none"
        />
        <ellipse cx="113" cy="257" rx="24" ry="17" fill={p.feet} transform="rotate(-14 113 257)" />
        <ellipse cx="225" cy="257" rx="24" ry="17" fill={p.feet} transform="rotate(14 225 257)" />
        <path
          d="M169 88C102 84 74 129 72 189c-3 60 38 81 97 81s103-23 100-81c-3-61-33-105-100-101Z"
          fill={body}
        />
        <path
          d="M91 178c-25-3-34 18-23 29 9 8 21 0 28-8m150-20c25-3 34 18 23 29-9 8-21 0-28-8"
          fill={body}
        />
        <ellipse cx="170" cy="227" rx="49" ry="31" fill={p.belly} opacity=".38" />
        {celebrating ? (
          <path
            d="M119 165q10-14 20 0m62 0q10-14 20 0"
            fill="none"
            stroke="#42354F"
            strokeWidth="4"
            strokeLinecap="round"
          />
        ) : (
          <>
            <ellipse cx="129" cy="164" rx="9" ry="13" fill="#42354F" />
            <ellipse cx="211" cy="164" rx="9" ry="13" fill="#42354F" />
            <circle cx="132" cy="160" r="3" fill="#fff" />
            <circle cx="214" cy="160" r="3" fill="#fff" />
          </>
        )}
        <ellipse cx="111" cy="185" rx="15" ry="8" fill="#EA9BC4" opacity=".48" />
        <ellipse cx="230" cy="185" rx="15" ry="8" fill="#EA9BC4" opacity=".48" />
        <path
          d={celebrating ? "M155 182q15 4 30 0-3 19-15 19t-15-19Z" : "M158 185q12 16 24 0"}
          fill={celebrating ? "#594267" : "none"}
          stroke="#594267"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <path
          d="M160 116q10-8 20 0"
          fill="none"
          stroke="#F3ECFF"
          strokeWidth="5"
          strokeLinecap="round"
          opacity=".75"
        />
        {stage >= 2 && (
          <>
            <path d="m137 215 32 13 33-13-7 26-26-6-24 6Z" fill="#8064D8" />
            <circle cx="170" cy="228" r="8" fill="#FFD978" />
          </>
        )}
        <path d="M167 84c-7-17 0-28 14-30 4 14-2 24-14 30" fill="#A4D5B1" />
        <path d="M166 87c-16-2-23-11-18-22 14 0 21 10 18 22" fill="#C1E4B9" />
      </g>
      <g fill="#D9C28A">
        <path d="m53 108 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" />
        <path d="m284 165 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
      </g>
      <circle cx="275" cy="94" r="3" fill="#C2ADEB" />
      <circle cx="52" cy="217" r="3" fill="#C2ADEB" />
    </svg>
  );
}
