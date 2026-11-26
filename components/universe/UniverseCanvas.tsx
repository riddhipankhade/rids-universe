"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { QUALITY_SETTINGS, SUN_DIRECTION, type View } from "@/lib/sceneConfig";
import { universe, useUniverse } from "@/lib/universeStore";
import { ArchiveStructure } from "./ArchiveStructure";
import { CameraController } from "./CameraController";
import { Destination } from "./Destination";
import { Nebula } from "./Nebula";
import { Observatory } from "./Observatory";
import { Planet } from "./Planet";
import { ResearchStation } from "./ResearchStation";
import { ScreenProjector } from "./ScreenProjector";
import { ShootingStars } from "./ShootingStars";
import { StarField } from "./StarField";
import { TimelinePath } from "./TimelinePath";

interface Props {
  view: View;
  onArrive: (view: View) => void;
}

/** Marks the scene ready after the first rendered frames (shaders compiled). */
function ReadySignal() {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current++ === 2) universe.set({ sceneReady: true });
  });
  return null;
}

export default function UniverseCanvas({ view, onArrive }: Props) {
  const quality = useUniverse((s) => s.quality);
  const layout = useUniverse((s) => s.layout);
  const settings = QUALITY_SETTINGS[quality];
  const [dpr, setDpr] = useState<number>(Math.min(settings.dpr[1], typeof window === "undefined" ? 1 : window.devicePixelRatio));
  const sun = useMemo(() => new THREE.Vector3(...SUN_DIRECTION).multiplyScalar(30), []);

  const onCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    gl.domElement.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      universe.set({ webgl: "unsupported", sceneReady: false });
    });
  }, []);

  return (
    <Canvas
      // Remount the renderer when quality changes (antialias is fixed at creation).
      key={quality}
      flat
      dpr={dpr}
      gl={{ antialias: settings.antialias, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: 45, near: 0.1, far: 400, position: [0, 0, 10] }}
      onCreated={onCreated}
      onPointerMissed={() => universe.hover("scene", null)}
      aria-hidden
    >
      <color attach="background" args={["#02040a"]} />
      <PerformanceMonitor
        flipflops={3}
        onFallback={() => setDpr(1)}
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(Math.min(settings.dpr[1], window.devicePixelRatio))}
      />

      <ambientLight intensity={0.12} color="#8fa3d9" />
      <directionalLight position={sun} intensity={2.4} color="#f4f6ff" />
      <hemisphereLight args={["#5a6fb0", "#0a0d1a", 0.25]} />

      <Nebula octaves={settings.nebulaOctaves} wisps={settings.wisps} />
      <StarField counts={settings.stars} />
      <ShootingStars interval={settings.shootingStarInterval} />

      <Planet key={layout} layout={layout} segments={settings.sphereSegments} debris={settings.debris} />

      <Destination id="lab">
        <ResearchStation segments={Math.round(settings.sphereSegments * 0.6)} />
      </Destination>
      <Destination id="archive">
        <ArchiveStructure segments={Math.round(settings.sphereSegments * 0.5)} />
      </Destination>
      <Destination id="observatory">
        <Observatory segments={Math.round(settings.sphereSegments * 0.6)} />
      </Destination>

      <TimelinePath />
      <CameraController view={view} onArrive={onArrive} />
      <ScreenProjector />
      <ReadySignal />
    </Canvas>
  );
}
