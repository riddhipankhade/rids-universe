"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { DESTINATION_IDS, DESTINATIONS, type View } from "@/lib/sceneConfig";
import { pointer, universe, useUniverse } from "@/lib/universeStore";

/**
 * Persistent heads-up display: thin technical frame, sector readout with live
 * coordinates (top-left), exploration progress (top-right) and interaction
 * status (bottom-right). Pure HTML/CSS; coordinates update via rAF without
 * React renders.
 */
export function HUD({ view }: { view: View }) {
  const root = useRef<HTMLDivElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const hydrated = useUniverse((s) => s.hydrated);
  const visitedCount = useUniverse((s) => s.visited.length);
  const traveling = useUniverse((s) => s.travelTarget !== null && s.travelTarget !== s.view);

  // Exploration is earned: each destination visited charts one sector.
  const total = DESTINATION_IDS.length;
  const progress = Math.round((visitedCount / total) * 100);
  const status = traveling ? "IN TRANSIT" : view === "home" ? "NOMINAL" : "DOCKED";

  // Live coordinates drift with the pointer.
  useEffect(() => {
    let raf = 0;
    let x = 0;
    let y = 0;
    const tick = () => {
      x += (pointer.x - x) * 0.06;
      y += (pointer.y - y) * 0.06;
      if (coords.current) {
        const base = view === "home" ? [-42.904, 51.987] : view === "lab" ? [-38.112, 57.403] : view === "archive" ? [-44.67, 47.215] : [-35.02, 50.774];
        coords.current.textContent = `${(base[0] + x * 0.412).toFixed(3)}, ${(base[1] + y * 0.287).toFixed(3)}`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view]);

  // Frame lines draw in, then text fades up.
  useEffect(() => {
    if (!hydrated || !root.current) return;
    const reduced = universe.get().reducedMotion;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set("[data-hud-line]", { scaleX: 1, scaleY: 1, autoAlpha: 1 });
        gsap.fromTo("[data-hud-text]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 });
        return;
      }
      const tl = gsap.timeline({ delay: 0.4 });
      tl.fromTo(
        "[data-hud-line='h']",
        { scaleX: 0, autoAlpha: 0 },
        { scaleX: 1, autoAlpha: 1, duration: 1.4, ease: "expo.out", stagger: 0.08 },
      )
        .fromTo(
          "[data-hud-line='v']",
          { scaleY: 0, autoAlpha: 0 },
          { scaleY: 1, autoAlpha: 1, duration: 1.2, ease: "expo.out", stagger: 0.06 },
          "<0.2",
        )
        .fromTo(
          "[data-hud-text]",
          { autoAlpha: 0, y: 6 },
          { autoAlpha: 1, y: 0, duration: 0.9, ease: "power2.out", stagger: 0.12 },
          "<0.3",
        );
    }, root);
    return () => ctx.revert();
  }, [hydrated]);

  const lineCls = "absolute bg-line";
  const viewLabel = view === "home" ? null : DESTINATIONS[view];

  return (
    <div
      ref={root}
      className="pointer-events-none fixed inset-0 z-20 select-none"
      style={{ padding: "env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)" }}
    >
      <div className="absolute inset-2 md:inset-3">
        {/* Top rule with a brighter progress segment at the right. */}
        <div data-hud-line="h" className={`${lineCls} left-0 right-0 top-0 h-px origin-left invisible`} />
        <div
          data-hud-line="h"
          className="absolute right-[4%] top-[-1px] h-[3px] origin-right bg-ice/70 shadow-[0_0_8px_rgba(143,220,255,0.6)] invisible transition-[width] duration-1000"
          style={{ width: `${Math.max(1.5, progress * 0.12)}%` }}
        />
        {/* Corner verticals */}
        <div data-hud-line="v" className={`${lineCls} left-0 top-0 h-[18%] w-px origin-top invisible`} />
        <div data-hud-line="v" className={`${lineCls} right-0 top-0 h-[18%] w-px origin-top invisible`} />
        <div data-hud-line="v" className={`${lineCls} bottom-0 left-0 h-[18%] w-px origin-bottom invisible`} />
        <div data-hud-line="v" className={`${lineCls} bottom-0 right-0 h-[10%] w-px origin-bottom invisible`} />
        {/* Bottom-left and bottom-right short rules */}
        <div data-hud-line="h" className={`${lineCls} bottom-0 left-0 h-px w-[6%] origin-left invisible`} />
        <div data-hud-line="h" className={`${lineCls} bottom-0 right-0 h-px w-[11%] origin-right invisible`} />
        {/* Small corner ticks */}
        <div data-hud-line="h" className="absolute left-3 top-3 h-px w-3 bg-hud/40 invisible" />
        <div data-hud-line="h" className="absolute right-3 top-3 h-px w-3 bg-hud/40 invisible" />

        {/* Top-left: sector readout */}
        <p data-hud-text className="hud-text invisible absolute left-3 top-3 pl-3 md:left-4 md:top-3.5 md:pl-4">
          <span className="text-hud-dim">SECTOR</span> 7G
          <span className="mx-1.5 text-hud-dim">//</span>
          <span className="hidden sm:inline">
            <span className="text-hud-dim">COORDS:</span> <span ref={coords} className="tabular-nums">-42.904, 51.987</span>
            <span className="mx-1.5 text-hud-dim">//</span>
          </span>
          {viewLabel ? (
            <>
              <span className="text-hud-dim">LOCKED:</span> {viewLabel.name}
              <span className="mx-1.5 text-hud-dim">//</span>
            </>
          ) : null}
          <span className="text-hud-dim">STATUS:</span>{" "}
          <span className={traveling ? "text-ice" : "text-[#dfe8f7]"}>{status}</span>
        </p>

        {/* Top-right: exploration progress */}
        <p data-hud-text className="hud-text invisible absolute right-3 top-3 pr-3 text-right md:right-4 md:top-3.5 md:pr-4">
          <span className="text-hud-dim">
            <span className="hidden sm:inline">EXPLORATION </span>PROGRESS:
          </span>{" "}
          <span className="tabular-nums text-[#dfe8f7]">{progress}%</span>
          <span className="hidden sm:inline">
            <span className="mx-1.5 text-hud-dim">//</span>
            {visitedCount === 0
              ? "DISCOVERIES AWAIT"
              : visitedCount >= total
                ? "ALL SECTORS CHARTED"
                : `${visitedCount}/${total} SECTORS CHARTED`}
          </span>
        </p>

        {/* Bottom-right: interaction status */}
        <p data-hud-text className="hud-text invisible absolute bottom-2 right-3 hidden pr-3 md:block md:pr-4">
          <span className="text-hud-dim">INTERACT MODE:</span> <span className="text-[#dfe8f7]">ENABLED</span>
        </p>
      </div>
    </div>
  );
}
