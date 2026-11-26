"use client";

import { useUniverse } from "@/lib/universeStore";

/**
 * CSS-only deep-space backdrop. Painted on first load (before the 3D scene is
 * ready) and kept as the full experience when WebGL isn't available.
 */
const STARS = [
  "radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,0.8) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 27% 64%, rgba(210,225,255,0.7) 50%, transparent 51%)",
  "radial-gradient(1.5px 1.5px at 41% 32%, rgba(255,255,255,0.9) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 55% 81%, rgba(255,255,255,0.6) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 68% 12%, rgba(220,230,255,0.8) 50%, transparent 51%)",
  "radial-gradient(1.5px 1.5px at 79% 47%, rgba(255,255,255,0.7) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 91% 72%, rgba(255,240,220,0.7) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 6% 88%, rgba(255,255,255,0.6) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 35% 94%, rgba(210,225,255,0.6) 50%, transparent 51%)",
  "radial-gradient(1px 1px at 86% 26%, rgba(255,255,255,0.7) 50%, transparent 51%)",
].join(",");

export function StaticBackdrop() {
  const webgl = useUniverse((s) => s.webgl);
  const layout = useUniverse((s) => s.layout);
  const fallback = webgl === "unsupported";

  return (
    <div aria-hidden className="fixed inset-0 overflow-hidden bg-void">
      <div
        className="absolute inset-0"
        style={{
          background: [
            "radial-gradient(40% 35% at 42% 40%, rgba(90,50,160,0.28), transparent 70%)",
            "radial-gradient(30% 30% at 75% 35%, rgba(70,60,170,0.18), transparent 70%)",
            "radial-gradient(35% 30% at 10% 80%, rgba(90,45,150,0.2), transparent 70%)",
            "radial-gradient(45% 30% at 50% 8%, rgba(40,70,150,0.2), transparent 70%)",
            "radial-gradient(70% 60% at 55% 50%, #0a1024, #02040a 80%)",
          ].join(","),
        }}
      />
      <div className="absolute inset-0" style={{ backgroundImage: STARS, backgroundSize: "340px 340px" }} />
      <div
        className="absolute inset-0 opacity-60"
        style={{ backgroundImage: STARS, backgroundSize: "230px 230px", backgroundPosition: "60px 110px" }}
      />
      {fallback && (
        // A painted stand-in for the giant planet when there's no WebGL.
        <div
          className="absolute rounded-full"
          style={{
            width: layout === "wide" ? "58vh" : "70vw",
            height: layout === "wide" ? "58vh" : "70vw",
            left: layout === "wide" ? "4%" : "-30%",
            top: layout === "wide" ? "18%" : "2%",
            background:
              "radial-gradient(circle at 78% 42%, #aeb9cb 0%, #6c7a94 24%, #34405a 52%, #111829 76%, #04060d 100%)",
            boxShadow: "8px 0 40px rgba(90,130,220,0.3), inset -6px 0 18px rgba(120,160,255,0.25)",
          }}
        />
      )}
    </div>
  );
}
