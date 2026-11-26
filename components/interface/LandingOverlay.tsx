"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { DESTINATION_IDS, DESTINATIONS, PHILOSOPHY, TIMELINE } from "@/lib/sceneConfig";
import { universe, useUniverse } from "@/lib/universeStore";
import { DestinationMarker, LeaderLine } from "./DestinationMarker";
import { Identity } from "./Identity";
import { TargetPreview } from "./TargetPreview";

/** First visit plays the long entrance; returning from a destination is quicker. */
let hasEntered = false;

/**
 * Landing-page interface layered over the universe: identity, destination
 * markers + leader lines, the downward indicator and the footer.
 */
export function LandingOverlay() {
  const root = useRef<HTMLDivElement>(null);
  const hydrated = useUniverse((s) => s.hydrated);
  const layout = useUniverse((s) => s.layout);
  const targeting = useUniverse((s) => s.hovered !== null);
  // Visitor's current year, set after mount (the footer is hidden until the
  // entrance animation anyway) so static HTML never mismatches on hydration.
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(new Date().getFullYear()), []);
  const traveling = useUniverse((s) => s.travelTarget !== null && s.travelTarget !== "home");

  // Entrance choreography.
  useEffect(() => {
    if (!hydrated || !root.current) return;
    const reduced = universe.get().reducedMotion;
    const first = !hasEntered;
    hasEntered = true;

    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.fromTo(
          "[data-identity-title], [data-identity-tagline], [data-marker], [data-leader], [data-footer]",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.6, stagger: 0.05 },
        );
        return;
      }
      const tl = gsap.timeline({ delay: first ? 1.5 : 0.9 });
      tl.set("[data-identity-title]", { autoAlpha: 1 })
        .fromTo(
          "[data-identity-letter]",
          { autoAlpha: 0, y: 18, filter: "blur(10px)" },
          { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1.6, ease: "power3.out", stagger: 0.14 },
        )
        .fromTo(
          "[data-identity-title]",
          { letterSpacing: "0.55em" },
          { letterSpacing: "0.2em", duration: 2.2, ease: "power3.out" },
          0,
        )
        .fromTo(
          "[data-identity-tagline]",
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 1.2, ease: "power2.out" },
          "-=0.9",
        )
        .fromTo(
          "[data-leader]",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.8, stagger: 0.15 },
          "-=0.6",
        )
        .fromTo(
          "[data-marker]",
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.9, ease: "power2.out", stagger: 0.18 },
          "<",
        )
        .fromTo("[data-footer]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, stagger: 0.1 }, "-=0.4");
    }, root);
    return () => ctx.revert();
  }, [hydrated]);

  // Fade the interface away when a journey begins.
  useEffect(() => {
    if (!root.current) return;
    gsap.to(root.current, {
      autoAlpha: traveling ? 0 : 1,
      duration: traveling ? 0.7 : 0.4,
      ease: "power2.out",
    });
  }, [traveling]);

  return (
    <div ref={root} className="absolute inset-0">
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
        {DESTINATION_IDS.map((id) => (
          <LeaderLine key={id} id={id} />
        ))}
      </svg>

      <Identity />

      <nav aria-label="Destinations">
        {DESTINATION_IDS.map((id) => (
          <DestinationMarker key={id} id={id} />
        ))}
      </nav>

      {/* Bottom-left slot: the philosophy at rest, the target readout on hover. */}
      {layout === "wide" && (
        <div data-footer className="invisible absolute bottom-9 left-7 w-[250px] md:bottom-10 md:left-9">
          <div className={`transition-opacity duration-500 ${targeting ? "opacity-0" : "opacity-100"}`}>
            <p className="hud-text text-[10px] tracking-[0.24em]">
              {TIMELINE.map((id, i) => (
                <span key={id}>
                  {i > 0 && <span className="text-hud-dim"> · </span>}
                  <span style={{ color: DESTINATIONS[id].accent }}>{DESTINATIONS[id].epoch}</span>
                </span>
              ))}
            </p>
            <p className="mt-1.5 text-[12.5px] font-light leading-relaxed text-[#b9c6dc] [text-shadow:0_1px_8px_rgba(2,4,10,0.9)]">
              {PHILOSOPHY}
            </p>
          </div>
        </div>
      )}
      {layout === "wide" && <TargetPreview />}

      {/* Downward indicator */}
      <div
        data-footer
        aria-hidden
        className="invisible absolute bottom-9 left-1/2 -translate-x-1/2 md:bottom-11"
      >
        <svg viewBox="0 0 24 16" className="animate-hud-bob h-4 w-6 text-hud">
          <path d="M3 2l9 6 9-6M3 8l9 6 9-6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.8" />
        </svg>
      </div>

      <p
        data-footer
        className="hud-text invisible absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] normal-case tracking-[0.04em] text-hud-dim md:bottom-3.5 md:text-[11px]"
      >
        © {year ?? ""} Riddhi Pankhade. All rights reserved.
      </p>
    </div>
  );
}
