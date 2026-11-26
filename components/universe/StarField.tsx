"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { pointer, universe } from "@/lib/universeStore";

/**
 * Three layers of point stars at different depths. Each layer drifts (rolls
 * around the view axis) at its own speed and responds to the pointer with a
 * different strength, which reads as layered parallax.
 */

const vertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uTwinkle;
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
varying vec3 vColor;
varying float vBright;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * (0.5 + aPhase * 1.7) + aPhase * 40.0)) * 0.55;
  vBright = tw;
  vColor = aColor;
  gl_PointSize = aSize * uPixelRatio;
}
`;

const fragment = /* glsl */ `
varying vec3 vColor;
varying float vBright;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c);
  float a = exp(-d2 * 30.0) + exp(-d2 * 7.0) * 0.18;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * vBright, a);
}
`;

interface LayerSpec {
  count: number;
  radius: [number, number];
  size: [number, number];
  brightness: number;
  spin: number;
  parallax: number;
}

function buildLayer(spec: LayerSpec, seed: number) {
  let s = seed;
  const rand = () => {
    // Deterministic LCG so the sky is identical on every load.
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const positions = new Float32Array(spec.count * 3);
  const sizes = new Float32Array(spec.count);
  const phases = new Float32Array(spec.count);
  const colors = new Float32Array(spec.count * 3);
  const palette = [
    [0.78, 0.85, 1.0],
    [0.9, 0.93, 1.0],
    [1.0, 1.0, 1.0],
    [1.0, 0.92, 0.8],
    [0.7, 0.78, 1.0],
  ];
  for (let i = 0; i < spec.count; i++) {
    // Front hemisphere only (the camera never turns around).
    const u = rand() * 2 - 1;
    const theta = rand() * Math.PI * 2;
    const z = -Math.abs(u) * 0.92 - 0.08;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    const dist = spec.radius[0] + rand() * (spec.radius[1] - spec.radius[0]);
    positions[i * 3] = Math.cos(theta) * r * dist;
    positions[i * 3 + 1] = Math.sin(theta) * r * dist;
    positions[i * 3 + 2] = z * dist;
    sizes[i] = spec.size[0] + Math.pow(rand(), 5) * (spec.size[1] - spec.size[0]);
    phases[i] = rand();
    const c = palette[Math.floor(rand() * palette.length)];
    const b = spec.brightness * (0.45 + rand() * 0.55);
    colors[i * 3] = c[0] * b;
    colors[i * 3 + 1] = c[1] * b;
    colors[i * 3 + 2] = c[2] * b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

export function StarField({ counts }: { counts: [number, number, number] }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const layers = useMemo<LayerSpec[]>(
    () => [
      { count: counts[0], radius: [110, 140], size: [1.3, 2.6], brightness: 1.0, spin: 0.0012, parallax: 0.004 },
      { count: counts[1], radius: [70, 100], size: [1.6, 3.6], brightness: 1.15, spin: 0.0022, parallax: 0.009 },
      { count: counts[2], radius: [40, 60], size: [2.0, 5.5], brightness: 1.15, spin: 0.0035, parallax: 0.016 },
    ],
    [counts],
  );
  const geometries = useMemo(() => layers.map((l, i) => buildLayer(l, 1234 + i * 977)), [layers]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uTwinkle: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const groups = useRef<(THREE.Object3D | null)[]>([]);
  const smoothed = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const { reducedMotion } = universe.get();
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPixelRatio.value = dpr;
    material.uniforms.uTwinkle.value = reducedMotion ? 0 : 1;
    const k = 1 - Math.exp(-delta * 2);
    smoothed.current.x += (pointer.x - smoothed.current.x) * k;
    smoothed.current.y += (pointer.y - smoothed.current.y) * k;
    groups.current.forEach((pts, i) => {
      if (!pts) return;
      const l = layers[i];
      if (!reducedMotion) pts.rotation.z += l.spin * delta;
      pts.rotation.y = -smoothed.current.x * l.parallax * 4;
      pts.rotation.x = smoothed.current.y * l.parallax * 3;
    });
  });

  return (
    <group renderOrder={-80}>
      {geometries.map((g, i) => (
        <points
          key={i}
          ref={(p) => {
            groups.current[i] = p;
          }}
          geometry={g}
          material={material}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
