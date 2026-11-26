"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { DESTINATIONS, type DestinationId } from "@/lib/sceneConfig";
import { useUniverse } from "@/lib/universeStore";

/**
 * Holographic "target lock" readout: a spinning wireframe schematic beside a
 * rendered close-up of the targeted destination. Pure SVG/CSS — no second
 * WebGL context.
 */

const STROKE = "rgba(143,220,255,0.85)";
const FAINT = "rgba(143,220,255,0.35)";

/** Meridian that appears to spin: its rx oscillates between r and 0. */
function Meridian({ cx, cy, r, ry, dur, begin = 0, animate }: { cx: number; cy: number; r: number; ry: number; dur: number; begin?: number; animate: boolean }) {
  return (
    <ellipse cx={cx} cy={cy} rx={r} ry={ry} fill="none" stroke={STROKE} strokeWidth={0.6}>
      {animate && <animate attributeName="rx" values={`${r};0;${r}`} dur={`${dur}s`} begin={`${-begin}s`} repeatCount="indefinite" />}
    </ellipse>
  );
}

function Wireframe({ id, animate }: { id: DestinationId; animate: boolean }) {
  if (id === "lab") {
    return (
      <svg viewBox="0 0 80 60" className="h-full w-full">
        <circle cx="34" cy="30" r="19" fill="none" stroke={STROKE} strokeWidth="0.8" />
        {[-10, 0, 10].map((dy) => (
          <ellipse key={dy} cx="34" cy={30 + dy} rx={dy ? 16.2 : 19} ry="4" fill="none" stroke={FAINT} strokeWidth="0.6" />
        ))}
        <Meridian cx={34} cy={30} r={19} ry={19} dur={5} animate={animate} />
        <Meridian cx={34} cy={30} r={19} ry={19} dur={5} begin={1.7} animate={animate} />
        <Meridian cx={34} cy={30} r={19} ry={19} dur={5} begin={3.4} animate={animate} />
        {/* station */}
        <g stroke={STROKE} strokeWidth="0.8" fill="none">
          <path d="M50 38h20" />
          <rect x="54" y="35" width="4" height="6" />
          <rect x="62" y="35" width="4" height="6" />
          <path d="M70 33v10M50 33v10" />
        </g>
      </svg>
    );
  }
  if (id === "archive") {
    return (
      <svg viewBox="0 0 80 60" className="h-full w-full">
        <circle cx="40" cy="30" r="8" fill="rgba(255,176,103,0.25)" stroke="rgba(255,190,120,0.9)" strokeWidth="0.8" />
        {[0, 60, 120].map((rot, i) => (
          <g key={rot} transform={`rotate(${rot} 40 30)`}>
            <ellipse cx="40" cy="30" rx="24" ry="9" fill="none" stroke={STROKE} strokeWidth="0.7">
              {animate && <animate attributeName="ry" values="9;24;9" dur={`${6 + i * 1.5}s`} repeatCount="indefinite" />}
            </ellipse>
          </g>
        ))}
        <path d="M18 50L62 10" stroke={FAINT} strokeWidth="0.6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 60" className="h-full w-full">
      <circle cx="40" cy="33" r="12" fill="none" stroke={STROKE} strokeWidth="0.8" />
      <Meridian cx={40} cy={33} r={12} ry={12} dur={6} animate={animate} />
      <Meridian cx={40} cy={33} r={12} ry={12} dur={6} begin={3} animate={animate} />
      <ellipse cx="40" cy="34" rx="30" ry="7" fill="none" stroke={STROKE} strokeWidth="0.8" transform="rotate(-8 40 34)" />
      {/* dish */}
      <g transform="translate(36 15)" stroke={STROKE} strokeWidth="0.8" fill="none">
        {animate && <animateTransform attributeName="transform" type="rotate" values="-15 0 6;15 0 6;-15 0 6" dur="7s" additive="sum" repeatCount="indefinite" />}
        <path d="M-7 0 Q0 9 7 0" />
        <path d="M0 4.5V-5" />
        <path d="M0 4.5V8" />
      </g>
    </svg>
  );
}

/** Rendered close-up: a lit sphere painted with gradients. */
const RENDER: Record<DestinationId, { sphere: CSSProperties; ring?: CSSProperties }> = {
  lab: {
    sphere: {
      background:
        "radial-gradient(circle at 30% 28%, rgba(255,255,255,0.75) 0%, transparent 18%), radial-gradient(circle at 62% 58%, #4d6b3e 0%, transparent 22%), radial-gradient(circle at 34% 40%, #8fc8ff 0%, #2d6db0 35%, #0e2c58 64%, #02060f 100%)",
      boxShadow: "0 0 14px rgba(110,190,255,0.6)",
    },
  },
  archive: {
    sphere: {
      background: "radial-gradient(circle at 42% 40%, #fff3cc 0%, #ffb24f 28%, #d9561b 58%, #571603 88%)",
      boxShadow: "0 0 22px rgba(255,140,60,0.85)",
    },
    ring: { border: "1px solid rgba(255,200,140,0.75)", transform: "rotate(-24deg) scaleY(0.38)" },
  },
  observatory: {
    sphere: {
      background:
        "radial-gradient(circle at 60% 62%, rgba(40,42,48,0.6) 0%, transparent 18%), radial-gradient(circle at 34% 34%, #eceff4 0%, #9aa0aa 38%, #454a54 70%, #0d0f13 100%)",
      boxShadow: "0 0 10px rgba(200,225,255,0.4)",
    },
    ring: {
      border: "1.5px solid rgba(220,238,255,0.95)",
      boxShadow: "0 0 8px rgba(180,215,255,0.9)",
      transform: "rotate(-8deg) scaleY(0.26)",
    },
  },
};

/**
 * Target-lock readout, docked in the empty bottom-left corner of the HUD so it
 * never covers the scene or other labels. Shows whichever destination is
 * targeted (by hovering its object or its label).
 */
export function TargetPreview() {
  const hovered = useUniverse((s) => (s.view === "home" && !s.travelTarget ? s.hovered : null));
  const reducedMotion = useUniverse((s) => s.reducedMotion);
  // Keep showing the last target while the panel fades out.
  const [shown, setShown] = useState<DestinationId>("archive");
  useEffect(() => {
    if (hovered) setShown(hovered);
  }, [hovered]);

  const id = hovered ?? shown;
  const active = hovered !== null;
  const config = DESTINATIONS[id];
  const render = RENDER[id];

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute bottom-9 left-7 w-[232px] origin-bottom-left transition-[opacity,transform] ease-out md:bottom-10 md:left-9 ${
        active ? "scale-100 opacity-100 duration-500" : "scale-95 opacity-0 duration-300"
      }`}
    >
      <div className="relative overflow-hidden border border-ice/40 bg-[rgba(8,26,44,0.42)] p-2 shadow-[0_0_24px_rgba(90,180,255,0.18),inset_0_0_18px_rgba(90,180,255,0.12)] backdrop-blur-[3px]">
        {/* corner brackets */}
        <span className="absolute left-0 top-0 h-2 w-2 border-l border-t border-ice" />
        <span className="absolute right-0 top-0 h-2 w-2 border-r border-t border-ice" />
        <span className="absolute bottom-0 left-0 h-2 w-2 border-b border-l border-ice" />
        <span className="absolute bottom-0 right-0 h-2 w-2 border-b border-r border-ice" />

        <p className="hud-text flex items-center gap-1.5 px-0.5 pb-1.5 text-[10px] text-ice/90">
          <span className={`inline-block h-1 w-1 rounded-full bg-ice ${reducedMotion ? "" : "animate-pulse"}`} />
          TARGET LOCK <span className="text-hud-dim">//</span> <span style={{ color: config.accent }}>{config.epoch}</span>
          <span className="text-hud-dim">// {config.code}</span>
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="relative h-[70px] border border-ice/25 bg-[rgba(10,40,70,0.25)]">
            <Wireframe id={id} animate={active && !reducedMotion} />
          </div>
          <div className="relative grid h-[70px] place-items-center overflow-hidden border border-ice/25 bg-[rgba(2,6,14,0.55)]">
            <div className="relative h-10 w-10 rounded-full" style={render.sphere} />
            {render.ring && <div className="absolute h-[60px] w-[60px] rounded-full" style={render.ring} />}
            {!reducedMotion && <div className="hologram-scan absolute inset-x-0 h-4" />}
          </div>
        </div>
        <p className="mt-2 px-0.5 font-hud text-[13px] uppercase tracking-[0.08em]">
          <span className="font-semibold text-white">[TARGET {config.name.replace(/^THE /, "")}]</span>
          <span className="text-ice"> — CLICK TO ACCESS</span>
        </p>
      </div>
    </div>
  );
}
