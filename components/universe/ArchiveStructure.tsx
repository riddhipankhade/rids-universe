"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SUN_DIRECTION } from "@/lib/sceneConfig";
import { stellarFragment } from "@/lib/shaders/bodies";
import { bodyVertexGLSL } from "@/lib/shaders/noise";
import { universe } from "@/lib/universeStore";
import { useFocus } from "./Destination";
import { getGlowTexture } from "./glow";

/**
 * THE ARCHIVE — a burning core caged by three slowly counter-rotating
 * gyroscopic vault rings and a long structural spar.
 */

interface RingSpec {
  radius: number;
  arc: number;
  base: [number, number, number];
  axis: [number, number, number];
  speed: number;
}

const RING_SPECS: RingSpec[] = [
  { radius: 0.98, arc: Math.PI * 2, base: [1.2, 0.35, 0.2], axis: [0, 0, 1], speed: 0.09 },
  { radius: 0.84, arc: Math.PI * 1.72, base: [0.3, 1.1, -0.4], axis: [0, 0, 1], speed: -0.13 },
  { radius: 0.7, arc: Math.PI * 2, base: [-0.5, -0.4, 1.0], axis: [0, 0, 1], speed: 0.18 },
];

export function ArchiveStructure({ segments }: { segments: number }) {
  const focus = useFocus();
  const lightDir = useMemo(() => new THREE.Vector3(...SUN_DIRECTION), []);
  const core = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const haloMat = useRef<THREE.SpriteMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const rings = useRef<(THREE.Group | null)[]>([]);
  const glow = useMemo(() => getGlowTexture("soft"), []);

  const uniforms = useMemo(
    () => ({ uLightDir: { value: lightDir }, uTime: { value: 0 }, uHover: { value: 0 } }),
    [lightDir],
  );

  const metal = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#6f665c",
        metalness: 0.75,
        roughness: 0.42,
        emissive: new THREE.Color("#1a0d04"),
      }),
    [],
  );
  const trim = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#9b8e7d", metalness: 0.6, roughness: 0.35 }),
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const { reducedMotion } = universe.get();
    const f = focus.current;
    const speed = reducedMotion ? 0 : 1;
    uniforms.uTime.value = reducedMotion ? 0 : t;
    uniforms.uHover.value = f;
    rings.current.forEach((g, i) => {
      if (g) g.rotation.z += delta * RING_SPECS[i].speed * (1 + f * 1.8) * speed;
    });
    if (core.current) core.current.rotation.y += delta * 0.1 * speed;
    const pulse = reducedMotion ? 1 : 1 + Math.sin(t * 1.3) * 0.04;
    if (halo.current) halo.current.scale.setScalar((2.1 + f * 0.6) * pulse);
    if (haloMat.current) haloMat.current.opacity = 0.75 + f * 0.25;
    if (light.current) light.current.intensity = (5 + f * 4) * pulse;
  });

  return (
    <group rotation={[0.1, -0.35, 0.18]}>
      <mesh ref={core}>
        <sphereGeometry args={[0.4, segments, Math.round(segments * 0.66)]} />
        <shaderMaterial vertexShader={bodyVertexGLSL} fragmentShader={stellarFragment} uniforms={uniforms} />
      </mesh>
      <sprite ref={halo} scale={2.1} renderOrder={3}>
        <spriteMaterial
          ref={haloMat}
          map={glow}
          color="#ff8a3a"
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight ref={light} color="#ff9a4a" intensity={5} distance={4} decay={2} />

      {RING_SPECS.map((spec, i) => (
        <group key={i} rotation={spec.base}>
          <group
            ref={(g) => {
              rings.current[i] = g;
            }}
          >
            <VaultRing spec={spec} metal={metal} trim={trim} />
          </group>
        </group>
      ))}

      {/* Long structural spar crossing the core. */}
      <group rotation={[0, 0, -0.85]}>
        <mesh material={metal}>
          <boxGeometry args={[2.7, 0.05, 0.06]} />
        </mesh>
        {[-1.3, 1.3].map((x) => (
          <mesh key={x} material={trim} position={[x, 0, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function VaultRing({ spec, metal, trim }: { spec: RingSpec; metal: THREE.Material; trim: THREE.Material }) {
  const clamps = useMemo(() => {
    const count = 8;
    const out: { pos: [number, number, number]; rot: number }[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * spec.arc;
      out.push({ pos: [Math.cos(a) * spec.radius, Math.sin(a) * spec.radius, 0], rot: a });
    }
    return out;
  }, [spec]);

  return (
    <group>
      {/* Flattened torus reads as a wide plated band. */}
      <mesh material={metal} scale={[1, 1, 2.4]}>
        <torusGeometry args={[spec.radius, 0.032, 6, 72, spec.arc]} />
      </mesh>
      <mesh material={trim}>
        <torusGeometry args={[spec.radius + 0.035, 0.008, 4, 72, spec.arc]} />
      </mesh>
      {clamps.map((c, i) => (
        <mesh key={i} material={trim} position={c.pos} rotation={[0, 0, c.rot]}>
          <boxGeometry args={[0.07, 0.09, 0.17]} />
        </mesh>
      ))}
    </group>
  );
}
