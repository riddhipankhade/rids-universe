"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useRouter } from "next/navigation";
import { DESTINATION_IDS, DESTINATIONS, type View } from "@/lib/sceneConfig";
import { writeStorage } from "@/lib/environment";
import { pointer, universe, useUniverse } from "@/lib/universeStore";

type Panel = "nav" | "settings" | null;

/**
 * Bottom-right exploration controls:
 *  ◇ compass   — navigation menu (fast travel / return)
 *  + expand    — fullscreen
 *  ⚙ settings  — render quality + motion
 */
export function NavigationControls({ view }: { view: View }) {
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(null);
  const root = useRef<HTMLDivElement>(null);
  const needle = useRef<SVGGElement>(null);
  const hydrated = useUniverse((s) => s.hydrated);
  const quality = useUniverse((s) => s.quality);
  const reducedMotion = useUniverse((s) => s.reducedMotion);
  const webgl = useUniverse((s) => s.webgl);

  // Compass needle follows the pointer heading.
  useEffect(() => {
    let raf = 0;
    let a = 0;
    const tick = () => {
      const target = Math.atan2(pointer.x, pointer.y || 0.0001) * (180 / Math.PI) * 0.25;
      a += (target - a) * 0.05;
      needle.current?.setAttribute("transform", `rotate(${(45 + a).toFixed(2)} 24 24)`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!hydrated || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-control]",
        { autoAlpha: 0, scale: 0.8 },
        {
          autoAlpha: 1,
          scale: 1,
          duration: 0.8,
          ease: "back.out(1.6)",
          stagger: 0.08,
          delay: universe.get().reducedMotion ? 0 : 1.6,
        },
      );
    }, root);
    return () => ctx.revert();
  }, [hydrated]);

  // Close panels on Escape / outside click.
  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [panel]);

  const goTo = (target: View) => {
    setPanel(null);
    if (target === view) return;
    if (target === "home") {
      router.push("/");
    } else if (view === "home") {
      universe.travel(target);
    } else {
      // Destination → destination: let the camera fly directly.
      universe.set({ travelTarget: target });
    }
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    } catch {
      /* not supported (iOS Safari) */
    }
  };

  const setQuality = (q: "high" | "low") => {
    universe.set({ quality: q });
    writeStorage("rid:quality", q);
  };
  const setMotion = (reduced: boolean) => {
    universe.set({ reducedMotion: reduced });
    writeStorage("rid:motion", reduced ? "reduced" : "full");
  };

  const btn =
    "focus-ring pointer-events-auto grid place-items-center text-hud transition-colors duration-300 hover:text-white";

  return (
    <div
      ref={root}
      className="fixed bottom-7 right-4 z-30 flex items-end gap-2 md:bottom-9 md:right-6"
      style={{ marginBottom: "env(safe-area-inset-bottom)", marginRight: "env(safe-area-inset-right)" }}
    >
      {panel && (
        <div
          role="dialog"
          aria-label={panel === "nav" ? "Navigation" : "Settings"}
          className="pointer-events-auto absolute bottom-full right-0 mb-3 w-60 border border-line bg-[#060a16]/85 p-4 backdrop-blur-md"
        >
          {panel === "nav" ? (
            <nav aria-label="Destinations">
              <p className="hud-text mb-3 text-hud-dim">NAVIGATION // SET COURSE</p>
              <ul className="space-y-1">
                {(["home", ...DESTINATION_IDS] as View[]).map((id) => {
                  const active = id === view;
                  const label = id === "home" ? "THE UNIVERSE" : DESTINATIONS[id].name;
                  return (
                    <li key={id}>
                      <button
                        onClick={() => goTo(id)}
                        disabled={active}
                        className="focus-ring hud-text flex w-full items-center gap-2 py-1.5 text-left text-[13px] text-[#dfe8f7] transition-colors hover:text-ice disabled:cursor-default disabled:text-hud-dim"
                      >
                        <span aria-hidden className="inline-block h-1.5 w-1.5 rotate-45 border border-current" />
                        {label}
                        {active && <span className="ml-auto text-[10px] text-hud-dim">CURRENT</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : (
            <div className="space-y-4">
              <p className="hud-text text-hud-dim">SYSTEM // SETTINGS</p>
              <Toggle
                label="RENDER QUALITY"
                options={[
                  ["high", "HIGH"],
                  ["low", "LIGHT"],
                ]}
                value={quality}
                onChange={(v) => setQuality(v as "high" | "low")}
                disabled={webgl !== "ok"}
              />
              <Toggle
                label="MOTION"
                options={[
                  ["full", "FULL"],
                  ["reduced", "REDUCED"],
                ]}
                value={reducedMotion ? "reduced" : "full"}
                onChange={(v) => setMotion(v === "reduced")}
              />
            </div>
          )}
        </div>
      )}

      {/* ◇ Compass / navigation */}
      <button
        data-control
        aria-label="Open navigation"
        aria-expanded={panel === "nav"}
        title="Navigation"
        onClick={() => setPanel(panel === "nav" ? null : "nav")}
        className={`${btn} invisible h-12 w-12 md:h-14 md:w-14`}
      >
        <svg viewBox="0 0 48 48" className="h-full w-full" aria-hidden>
          <rect x="10" y="10" width="28" height="28" transform="rotate(45 24 24)" fill="rgba(6,10,22,0.6)" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
          <circle cx="24" cy="5.5" r="0.8" fill="currentColor" />
          <g ref={needle} transform="rotate(45 24 24)">
            <path d="M24 13 L26.6 24 L24 35 L21.4 24 Z" fill="none" stroke="currentColor" strokeWidth="1" />
            <path d="M24 13 L26.6 24 L21.4 24 Z" fill="currentColor" opacity="0.85" />
          </g>
          <circle cx="24" cy="24" r="1.3" fill="currentColor" />
        </svg>
      </button>

      <div data-control className="invisible ml-2 flex flex-col items-center gap-2 md:ml-3">
        {/* + Fullscreen */}
        <button aria-label="Toggle fullscreen" title="Fullscreen" onClick={toggleFullscreen} className={`${btn} h-7 w-7`}>
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
            <path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
        <div className="h-px w-6 bg-line" aria-hidden />
        {/* ⚙ Settings */}
        <button
          aria-label="Settings"
          aria-expanded={panel === "settings"}
          title="Settings"
          onClick={() => setPanel(panel === "settings" ? null : "settings")}
          className={`${btn} h-7 w-7`}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="currentColor">
            <path d="M19.14 12.94a7.07 7.07 0 0 0 .05-.94 7.07 7.07 0 0 0-.05-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54a7.36 7.36 0 0 0-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58a7.4 7.4 0 0 0 0 1.88l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54a7.36 7.36 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 0 0-.12-.61l-2.01-1.58ZM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2Z" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function Toggle({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: [string, string][];
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="disabled:opacity-40">
      <legend className="hud-text mb-1.5 text-[11px] text-hud-dim">{label}</legend>
      <div className="flex border border-line">
        {options.map(([v, text]) => (
          <button
            key={v}
            onClick={() => onChange(v)}
            aria-pressed={value === v}
            className={`focus-ring hud-text flex-1 py-1.5 text-[12px] transition-colors ${
              value === v ? "bg-ice/15 text-white" : "text-hud hover:text-white"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
