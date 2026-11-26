"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GIANT_PLANET, RINGS, LIGHT_DIRECTIONS, type Layout } from "@/lib/sceneConfig";
import { atmosphereFragment, atmosphereVertex, gasGiantFragment } from "@/lib/shaders/bodies";
import { bodyVertexGLSL } from "@/lib/shaders/noise";
import { universe } from "@/lib/universeStore";
import { PlanetaryRings } from "./PlanetaryRings";
import { RingDebris } from "./RingDebris";

/**
 * The giant ringed planet on the left of the composition: banded gas-giant
 * body + additive atmosphere shell + two ring systems that share the planet's
 * axial tilt. Ring/planet shadows are computed analytically in the shaders.
 */
export function Planet({ layout, segments, debris }: { layout: Layout; segments: number; debris: number }) {
  const cfg = GIANT_PLANET[layout];
  const R = cfg.radius;
  const system = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const ringPlane = useRef<THREE.Group>(null);

  const lightDir = useMemo(() => new THREE.Vector3(...LIGHT_DIRECTIONS.giant), []);
  const center = useMemo(() => new THREE.Vector3(...cfg.position), [cfg.position]);
  const ringNormal = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  // Portrait: only the main band, so the rings stay clear of the Lab and HUD.
  const compact = layout === "tall";
  const debrisBands = useMemo(
    () =>
      compact
        ? [{ inner: R * 1.3, outer: R * 2.0, share: 1 }]
        : [
            { inner: R * 1.3, outer: R * 2.0, share: 0.85 },
            { inner: R * 2.18, outer: R * 2.4, share: 0.15 },
          ],
    [R, compact],
  );

  const bodyUniforms = useMemo(
    () => ({
      uLightDir: { value: lightDir },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uCenter: { value: center },
      uRingNormal: { value: ringNormal },
      uRingInner: { value: R * RINGS.inner },
      uRingOuter: { value: R * RINGS.outer },
    }),
    [lightDir, center, ringNormal, R],
  );
  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Vector3(0.38, 0.56, 1.0) },
      uLightDir: { value: lightDir },
      uIntensity: { value: 0.9 },
      uEdge: { value: 0.5 },
    }),
    [lightDir],
  );

  // World-space ring normal for the planet's ring-shadow term.
  useLayoutEffect(() => {
    const plane = ringPlane.current;
    if (!plane) return;
    plane.updateWorldMatrix(true, false);
    const q = new THREE.Quaternion();
    plane.getWorldQuaternion(q);
    ringNormal.set(0, 0, 1).applyQuaternion(q).normalize();
  }, [ringNormal, layout]);

  useFrame((state, delta) => {
    const { reducedMotion } = universe.get();
    if (body.current && !reducedMotion) body.current.rotation.y += delta * 0.012;
    bodyUniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
  });

  return (
    <group ref={system} position={cfg.position} rotation={[0, 0, cfg.tilt]}>
      <mesh ref={body}>
        <sphereGeometry args={[R, segments, Math.round(segments * 0.66)]} />
        <shaderMaterial vertexShader={bodyVertexGLSL} fragmentShader={gasGiantFragment} uniforms={bodyUniforms} />
      </mesh>

      <mesh scale={1.1} renderOrder={1}>
        <sphereGeometry args={[R, 64, 40]} />
        <shaderMaterial
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          uniforms={atmoUniforms}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Ring plane: nearly edge-on, opened slightly towards the viewer. */}
      <group ref={ringPlane} rotation={[-Math.PI / 2 + RINGS.opening, 0, 0]}>
        <PlanetaryRings
          inner={R * RINGS.inner}
          outer={R * RINGS.outer}
          opacity={1.15}
          seed={1.7}
          tint={[0.8, 0.83, 0.9]}
          lightDir={lightDir}
          center={center}
          planetRadius={R}
          segments={segments * 2}
        />
        {!compact && (
        <PlanetaryRings
          inner={R * RINGS.faintInner}
          outer={R * RINGS.faintOuter}
          opacity={0.3}
          seed={6.2}
          tint={[0.6, 0.66, 0.82]}
          lightDir={lightDir}
          center={center}
          planetRadius={R}
          segments={segments * 2}
        />
        )}
        <RingDebris bands={debrisBands} count={debris} />
      </group>
    </group>
  );
}
