"use client";

import { useCallback, useEffect, useRef } from "react";
import gsap from "gsap";
import { useRouter } from "next/navigation";
import { DESTINATIONS, type DestinationId } from "@/lib/sceneConfig";
import { universe, useUniverse } from "@/lib/universeStore";

/**
 * Placeholder destination page. The camera is already parked at the object
 * (the universe persists in the layout); this panel docks beside it.
 */
export function DestinationView({ id }: { id: DestinationId }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const config = DESTINATIONS[id];
  const hydrated = useUniverse((s) => s.hydrated);
  const departing = useUniverse((s) => s.travelTarget !== null && s.travelTarget !== id);

  useEffect(() => {
    if (!hydrated || !root.current) return;
    const reduced = universe.get().reducedMotion;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-reveal]",
        { autoAlpha: 0, y: reduced ? 0 : 14 },
        { autoAlpha: 1, y: 0, duration: reduced ? 0.4 : 1, ease: "power3.out", stagger: 0.08, delay: reduced ? 0 : 0.35 },
      );
    }, root);
    return () => ctx.revert();
  }, [hydrated]);

  // Fade out if the camera is flying to another destination.
  useEffect(() => {
    if (departing && root.current) gsap.to(root.current, { autoAlpha: 0, duration: 0.6 });
  }, [departing]);

  const returnHome = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    const el = root.current;
    if (!el) return router.push("/");
    gsap.to(el, { autoAlpha: 0, duration: 0.35, ease: "power2.in", onComplete: () => router.push("/") });
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[role=dialog]")) returnHome();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [returnHome]);

  return (
    <div
      ref={root}
      className="absolute inset-0 flex items-end md:items-center"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(2,4,10,0.92)_0%,rgba(2,4,10,0.6)_45%,transparent_70%)] md:bg-[linear-gradient(to_right,rgba(2,4,10,0.85)_0%,rgba(2,4,10,0.55)_38%,transparent_62%)]"
      />
      <button
        data-reveal
        onClick={returnHome}
        className="focus-ring hud-text pointer-events-auto invisible absolute left-5 top-10 flex items-center gap-2 text-[12px] text-hud transition-colors hover:text-white md:left-8 md:top-12 md:text-[13px]"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden>
          <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
        RETURN TO UNIVERSE
        <span className="hidden text-hud-dim md:inline">[ESC]</span>
      </button>

      <section
        aria-labelledby="destination-title"
        className="pointer-events-auto relative mx-4 mb-24 max-h-[55vh] w-full overflow-y-auto border-l border-line pl-5 md:mx-0 md:mb-0 md:ml-[7vw] md:max-h-none md:max-w-[34rem] md:pl-8"
      >
        <p data-reveal className="hud-text invisible text-ice">
          DESTINATION REACHED <span className="text-hud-dim">//</span>{" "}
          <span style={{ color: config.accent }}>{config.epoch}</span> <span className="text-hud-dim">// {config.code}</span>
        </p>
        <h1
          id="destination-title"
          data-reveal
          className="text-glow invisible mt-3 font-sans font-extralight uppercase leading-none tracking-[0.14em] text-[#e9f0fc]"
          style={{ fontSize: "clamp(2.2rem, 4.6vw, 4.4rem)" }}
        >
          {config.name}
        </h1>
        <p data-reveal className="hud-text invisible mt-4 text-hud-dim">
          {config.page.eyebrow}
        </p>
        <p data-reveal className="invisible mt-5 max-w-md text-[15px] leading-relaxed text-[#c9d4e6] md:text-base">
          {config.page.intro}
        </p>

        <ul className="mt-7 grid gap-2 sm:grid-cols-3 md:mt-9">
          {config.page.modules.map((m) => (
            <li
              key={m.title}
              data-reveal
              className="invisible border border-line bg-[#060a16]/55 px-3.5 py-3 backdrop-blur-sm"
            >
              <p className="font-hud text-[13px] font-semibold uppercase tracking-[0.08em] text-[#e4ecf8]">{m.title}</p>
              <p className="mt-1 text-[12px] leading-snug text-[#9fb0cc]">{m.detail}</p>
              <p className="hud-text mt-2.5 flex items-center gap-1.5 text-[10px] text-hud-dim">
                <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-ice/70" aria-hidden />
                SIGNAL PENDING
              </p>
            </li>
          ))}
        </ul>

        <p data-reveal className="hud-text invisible mt-7 text-[10px] text-hud-dim md:text-[11px]">
          THIS SECTOR IS STILL BEING CHARTED. TRANSMISSIONS WILL ARRIVE SOON.
        </p>
      </section>
    </div>
  );
}
