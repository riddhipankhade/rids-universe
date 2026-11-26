"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { DESTINATIONS, type DestinationId } from "@/lib/sceneConfig";
import { TARGET_CURSOR } from "@/lib/cursor";
import { destinationObjects } from "@/lib/registry";
import { pointer, universe } from "@/lib/universeStore";
import { TargetField } from "./TargetField";

/**
 * Shared "focus" value for a destination (0 = idle, 1 = hovered / selected),
 * smoothed every frame. Children read `focus.current` in their own useFrame.
 */
const FocusContext = createContext<React.RefObject<number>>({ current: 0 });
export const useFocus = () => useContext(FocusContext);

interface Props {
  id: DestinationId;
  children: ReactNode;
}

const hitMaterial = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
  colorWrite: false,
});

export function Destination({ id, children }: Props) {
  const group = useRef<THREE.Group>(null);
  const focus = useRef(0);
  const config = DESTINATIONS[id];
  const layout = universe.get().layout;
  const placement = config.placement[layout];
  const seed = id.length * 1.7;

  useEffect(() => {
    const obj = group.current;
    if (!obj) return;
    destinationObjects.set(id, obj);
    return () => {
      destinationObjects.delete(id);
    };
  }, [id]);

  useFrame((state, delta) => {
    const s = universe.get();
    const obj = group.current;
    if (!obj) return;
    const p = s.layout === layout ? placement : config.placement[s.layout];
    // Full focus while targeted / in flight; a gentle glow once docked.
    const target = s.hovered === id || s.travelTarget === id ? 1 : s.view === id ? 0.3 : 0;
    focus.current = THREE.MathUtils.damp(focus.current, target, 5, delta);

    // Gentle float + a whisper of pointer-driven drift (depth cue).
    const t = state.clock.elapsedTime;
    const still = s.reducedMotion ? 0 : 1;
    obj.position.set(
      p.position[0] + pointer.x * 0.04 * still,
      p.position[1] + Math.sin(t * 0.4 + seed) * 0.03 * still + pointer.y * 0.03 * still,
      p.position[2],
    );
    const scale = p.scale * (1 + focus.current * 0.07);
    obj.scale.setScalar(scale);
  });

  const canInteract = () => {
    const s = universe.get();
    return s.view === "home" && !s.travelTarget;
  };

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!canInteract()) return;
    universe.hover("scene", id);
    document.body.style.cursor = TARGET_CURSOR;
  };
  const onOut = () => {
    universe.unhover("scene", id);
    document.body.style.cursor = "";
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!canInteract()) return;
    document.body.style.cursor = "";
    universe.travel(id);
  };

  return (
    <group ref={group} position={placement.position} scale={placement.scale}>
      <FocusContext.Provider value={focus}>
        {children}
        <TargetField radius={config.fieldRadius} color={config.accent} />
      </FocusContext.Provider>
      <mesh
        material={hitMaterial}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
        renderOrder={-10}
      >
        <sphereGeometry args={[config.hitRadius, 16, 12]} />
      </mesh>
    </group>
  );
}
