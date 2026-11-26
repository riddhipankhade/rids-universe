"use client";

import { IDENTITY_POSITION, PHILOSOPHY } from "@/lib/sceneConfig";
import { useUniverse } from "@/lib/universeStore";

/** Central identity: "RID" in thin, wide-tracked type with a cold glow. */
export function Identity() {
  const layout = useUniverse((s) => s.layout);
  const pos = IDENTITY_POSITION[layout];

  return (
    <div
      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center"
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
    >
      <h1
        data-identity-title
        className="text-glow invisible font-sans font-extralight leading-none text-[#e4eeff]"
        style={{ fontSize: "clamp(3.25rem, 5.4vw, 6.5rem)", letterSpacing: "0.2em", marginRight: "-0.2em" }}
      >
        {"RID".split("").map((ch, i) => (
          <span key={i} data-identity-letter className="inline-block">
            {ch}
          </span>
        ))}
        <span className="sr-only"> — Riddhi Pankhade</span>
      </h1>
      <p
        data-identity-tagline
        aria-hidden
        className="hud-text invisible mt-3 text-[11px] tracking-[0.42em] text-hud md:mt-4 md:text-[13px]"
        style={{ marginRight: "-0.42em" }}
      >
        Riddhi Pankhade
      </p>
      <p
        data-identity-tagline
        className="invisible mt-2 font-sans font-light tracking-[0.02em] text-[#c9d6ec] md:mt-3"
        style={{ fontSize: "clamp(1rem, 1.35vw, 1.45rem)" }}
      >
        A universe still unfolding.
      </p>
      {/* On phones the bottom-left slot isn't available, so the philosophy sits here. */}
      {layout === "tall" && (
        <p
          data-identity-tagline
          className="invisible mx-auto mt-3 w-[78vw] max-w-[300px] text-[11.5px] font-light leading-relaxed text-[#aebbd2]"
        >
          {PHILOSOPHY}
        </p>
      )}
    </div>
  );
}
