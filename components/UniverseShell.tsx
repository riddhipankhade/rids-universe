"use client";

import { useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { usePathname, useRouter } from "next/navigation";
import { DESTINATIONS, getLayout, viewFromPath, type View } from "@/lib/sceneConfig";
import { detectQuality, detectReducedMotion, detectWebGL, loadVisited, writeStorage } from "@/lib/environment";
import { pointer, universe, useUniverse } from "@/lib/universeStore";
import { HUD } from "./interface/HUD";
import { NavigationControls } from "./interface/NavigationControls";
import { StaticBackdrop } from "./interface/StaticBackdrop";

// Keep animations on wall-clock time: if the GPU stalls, the interface still
// finishes its choreography on schedule instead of crawling.
gsap.ticker.lagSmoothing(0);

// The 3D scene is client-only and code-split: the HTML interface paints first.
const UniverseCanvas = dynamic(() => import("./universe/UniverseCanvas"), { ssr: false });

/**
 * Persistent root shell. Lives in the root layout so the 3D universe survives
 * route changes — navigating between destinations is a camera move, not a
 * page reload.
 */
export default function UniverseShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const pathView = viewFromPath(pathname);

  const webgl = useUniverse((s) => s.webgl);
  const sceneReady = useUniverse((s) => s.sceneReady);
  const travelTarget = useUniverse((s) => s.travelTarget);
  const reducedMotion = useUniverse((s) => s.reducedMotion);

  // One-time client environment detection + global listeners.
  useEffect(() => {
    const updateLayout = () =>
      universe.set({ layout: getLayout(window.innerWidth / Math.max(window.innerHeight, 1)) });
    updateLayout();
    universe.set({
      webgl: detectWebGL() ? "ok" : "unsupported",
      quality: detectQuality(),
      reducedMotion: detectReducedMotion(),
      visited: loadVisited(),
      hydrated: true,
    });

    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", updateLayout);
    return () => {
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", updateLayout);
    };
  }, []);

  // Keep the store's view in sync with the route; record discoveries.
  useEffect(() => {
    const { travelTarget: tt, visited } = universe.get();
    universe.clearHover();
    universe.set({ view: pathView, travelTarget: tt === pathView ? null : tt });
    if (pathView !== "home" && !visited.includes(pathView)) {
      const next = [...visited, pathView];
      universe.set({ visited: next });
      writeStorage("rid:visited", JSON.stringify(next));
    }
  }, [pathView]);

  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? "reduced" : "full";
  }, [reducedMotion]);

  // Called by the camera once a journey lands.
  const handleArrive = useCallback(
    (view: View) => {
      if (view !== "home" && viewFromPath(window.location.pathname) !== view) {
        router.push(DESTINATIONS[view].route);
      }
    },
    [router],
  );

  // Without a 3D scene there is no camera to wait for: navigate after the fade.
  useEffect(() => {
    if (!travelTarget || travelTarget === "home") return;
    if (webgl === "ok" && sceneReady) return;
    const id = window.setTimeout(() => router.push(DESTINATIONS[travelTarget].route), 450);
    return () => window.clearTimeout(id);
  }, [travelTarget, webgl, sceneReady, router]);

  const cameraView: View = travelTarget ?? pathView;

  return (
    <>
      <StaticBackdrop />
      {webgl === "ok" && (
        <div
          className="fixed inset-0 transition-opacity duration-[1600ms] ease-out"
          style={{ opacity: sceneReady ? 1 : 0 }}
        >
          <UniverseCanvas view={cameraView} onArrive={handleArrive} />
        </div>
      )}
      <HUD view={pathView} />
      <main className="pointer-events-none fixed inset-0 z-10">{children}</main>
      <NavigationControls view={pathView} />
    </>
  );
}
