"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LIGHT_DIRECTIONS } from "@/lib/sceneConfig";
import { lunarFragment } from "@/lib/shaders/bodies";
import { bodyVertexGLSL } from "@/lib/shaders/noise";
import { universe } from "@/lib/universeStore";
import { useFocus } from "./Destination";

/**
 * THE OBSERVATORY — a small grey moon with a radio dish on its crown and a
 * bright luminous ring (thin hot core + soft additive halo band).
 */

const MOON_R = 0.46;
const RING_R = 1.08;

const haloVertex = /* glsl */ `
varying vec2 vLocal;
void main() {
  vLocal = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const haloFragment = /* glsl */ `
uniform float uRadius;
uniform float uIntensity;
uniform float uTime;
varying vec2 vLocal;
void main() {
  float r = length(vLocal);
  float d = abs(r - uRadius);
  float core = exp(-d * d * 9000.0);
  float glow = exp(-d * d * 260.0) * 0.55 + exp(-d * d * 30.0) * 0.18;
  // A slow travelling brightness wave around the ring.
  float ang = atan(vLocal.y, vLocal.x);
  float wave = 0.85 + 0.15 * sin(ang * 2.0 - uTime * 0.6);
  vec3 col = mix(vec3(0.62, 0.8, 1.0), vec3(1.0), core / (glow + core + 1e-4));
  float a = (glow + core) * uIntensity * wave;
  gl_FragColor = vec4(col, a);
}
`;

export function Observatory({ segments }: { segments: number }) {
  const focus = useFocus();
  const lightDir = useMemo(() => new THREE.Vector3(...LIGHT_DIRECTIONS.observatory), []);
  const moon = useRef<THREE.Mesh>(null);
  const dish = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);

  const moonUniforms = useMemo(
    () => ({ uLightDir: { value: lightDir }, uTime: { value: 0 }, uHover: { value: 0 } }),
    [lightDir],
  );
  const haloUniforms = useMemo(
    () => ({ uRadius: { value: RING_R }, uIntensity: { value: 1 }, uTime: { value: 0 } }),
    [],
  );

  const metal = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#b8bfcc", metalness: 0.4, roughness: 0.45, side: THREE.DoubleSide }),
    [],
  );
  const dishGeometry = useMemo(() => {
    // Parabolic dish via a lathe profile.
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const x = (i / 12) * 0.22;
      pts.push(new THREE.Vector2(x, x * x * 2.2));
    }
    return new THREE.LatheGeometry(pts, 32);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const { reducedMotion } = universe.get();
    const f = focus.current;
    const speed = reducedMotion ? 0 : 1;
    moonUniforms.uHover.value = f;
    haloUniforms.uIntensity.value = 0.9 + f * 0.9;
    haloUniforms.uTime.value = t * speed;
    if (moon.current) moon.current.rotation.y += delta * 0.03 * speed;
    if (ring.current) ring.current.rotation.z += delta * (0.05 + f * 0.3) * speed;
    // Dish slowly sweeps the sky; turns towards the viewer on focus.
    if (dish.current) {
      const sweep = Math.sin(t * 0.25) * 0.6 * speed;
      dish.current.rotation.y = THREE.MathUtils.lerp(sweep, 0.5, f);
    }
  });

  return (
    <group>
      <mesh ref={moon}>
        <sphereGeometry args={[MOON_R, segments, Math.round(segments * 0.66)]} />
        <shaderMaterial vertexShader={bodyVertexGLSL} fragmentShader={lunarFragment} uniforms={moonUniforms} />
      </mesh>

      {/* Dish assembly on the moon's crown. */}
      <group position={[-0.08, MOON_R - 0.02, 0.05]} rotation={[0, 0, 0.25]}>
        <group ref={dish}>
          <mesh material={metal} position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.018, 0.03, 0.16, 8]} />
          </mesh>
          <group position={[0, 0.17, 0]} rotation={[0.2, 0, 0.75]}>
            <mesh material={metal} geometry={dishGeometry} />
            <mesh material={metal} position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.18, 4]} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshBasicMaterial color="#d8ecff" />
            </mesh>
          </group>
        </group>
      </group>

      {/* Luminous ring: nearly edge-on, tilted like the reference. */}
      <group rotation={[-Math.PI / 2 + 0.3, 0.0, 0.14]}>
        <group ref={ring}>
          <mesh renderOrder={4}>
            <ringGeometry args={[RING_R - 0.42, RING_R + 0.42, 160, 1]} />
            <shaderMaterial
              vertexShader={haloVertex}
              fragmentShader={haloFragment}
              uniforms={haloUniforms}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
