"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { DESTINATIONS, type DestinationId } from "@/lib/sceneConfig";
import { TARGET_CURSOR } from "@/lib/cursor";
import { registerMarker } from "@/lib/registry";
import { universe, useUniverse } from "@/lib/universeStore";

/**
 * HTML label for a destination. Its anchor element is positioned every frame
 * by the 3D ScreenProjector (or by percentage fallback without WebGL).
 * Fully keyboard accessible: it's a real button.
 */
export function DestinationMarker({ id }: { id: DestinationId }) {
  const router = useRouter();
  const anchor = useRef<HTMLDivElement>(null);
  const config = DESTINATIONS[id];
  const layout = useUniverse((s) => s.layout);
  const projected = useUniverse((s) => s.webgl === "ok");
  const active = useUniverse((s) => s.hovered === id || s.travelTarget === id);
  const visited = useUniverse((s) => s.visited.includes(id));
  const placement = config.placement[layout];
  const side = placement.labelSide;

  useEffect(() => {
    registerMarker(id, { anchor: projected ? anchor.current : null });
    return () => registerMarker(id, { anchor: null });
  }, [id, projected]);

  const enter = () => {
    const s = universe.get();
    if (s.travelTarget) return;
    universe.hover("dom", id);
    router.prefetch(config.route);
  };
  const leave = () => {
    universe.unhover("dom", id);
  };

  const fallbackPos = config.fallback[layout];

  return (
    <div
      ref={anchor}
      data-marker
      className="pointer-events-none invisible absolute left-0 top-0 will-change-transform"
      style={projected ? undefined : { left: `${fallbackPos.x}%`, top: `${fallbackPos.y}%` }}
    >
      <button
        type="button"
        onPointerEnter={enter}
        onPointerLeave={leave}
        onFocus={enter}
        onBlur={leave}
        onClick={() => universe.travel(id)}
        aria-label={`Travel to ${config.name.toLowerCase()}: ${config.description}`}
        data-active={active}
        style={{ cursor: TARGET_CURSOR }}
        // The button has a real box (keyboard focus, hit area); the diamond is
        // offset inside it so its centre sits exactly on the anchor point.
        className={`group pointer-events-auto absolute top-[-11px] block outline-offset-4 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ice/70 ${
          side === "right" ? "left-[-12px] pl-[30px] text-left" : "right-[-12px] pr-[30px] text-right"
        }`}
      >
        {/* Diamond, centred on the anchor point */}
        <span aria-hidden className={`absolute top-[11px] ${side === "right" ? "left-[12px]" : "right-[12px]"}`}>
          {active && (
            <span
              className="marker-pulse absolute left-0 top-0 h-3 w-3 border border-ice/70"
              style={{ transform: "translate(-50%,-50%) rotate(45deg)" }}
            />
          )}
          <span
            className={`absolute left-0 top-0 h-[15px] w-[15px] -translate-x-1/2 -translate-y-1/2 rotate-45 border transition-all duration-500 ${
              active
                ? "border-ice bg-ice/15 shadow-[0_0_14px_rgba(143,220,255,0.75)]"
                : "border-hud/60 bg-[#060a16]/60"
            }`}
          />
          <span
            className={`absolute left-0 top-0 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rotate-45 transition-colors duration-500 ${
              active ? "bg-white" : "bg-ice/80"
            }`}
          />
        </span>

        {/* Text block */}
        <span className="relative block whitespace-nowrap [text-shadow:0_1px_10px_rgba(2,4,10,0.95)]">
          <span
            className={`hud-text absolute bottom-full mb-0.5 text-[10px] tracking-[0.22em] transition-opacity duration-500 md:text-[11px] ${
              side === "right" ? "left-0" : "right-0"
            } ${active ? "opacity-100" : "opacity-75"}`}
            style={{ color: config.accent }}
          >
            {config.epoch} · {config.epochCode}
            {visited && <span className="text-hud-dim"> · CHARTED</span>}
          </span>
          <span className="block font-hud text-[13px] uppercase leading-[22px] tracking-[0.06em] md:text-[15px]">
            <span className={`transition-colors duration-500 ${active ? "text-ice" : "text-hud"}`}>DESTINATION: </span>
            <span
              className={`font-semibold transition-all duration-500 ${
                active ? "text-white [text-shadow:0_0_12px_rgba(160,210,255,0.8)]" : "text-[#eef3fb]"
              }`}
            >
              {config.name}
            </span>
          </span>
          <span
            className={`mt-0.5 block max-w-[46vw] whitespace-normal text-[12px] leading-snug transition-colors duration-500 sm:max-w-none sm:whitespace-nowrap md:text-[14px] ${
              active ? "text-white" : "text-[#c3cee0]"
            }`}
          >
            {config.description}
          </span>
        </span>
      </button>
    </div>
  );
}

/** SVG leader line from the celestial object to its marker. */
export function LeaderLine({ id }: { id: DestinationId }) {
  const line = useRef<SVGLineElement>(null);
  const active = useUniverse((s) => s.hovered === id || s.travelTarget === id);
  const visited = useUniverse((s) => s.visited.includes(id));

  useEffect(() => {
    registerMarker(id, { line: line.current });
    return () => registerMarker(id, { line: null });
  }, [id]);

  return (
    <line
      ref={line}
      data-leader
      x1={0}
      y1={0}
      x2={0}
      y2={0}
      style={{ visibility: "hidden" }}
      stroke={active ? "rgba(143,220,255,0.85)" : "rgba(159,179,214,0.45)"}
      strokeWidth={1}
      className="transition-[stroke] duration-500"
    />
  );
}
