"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { noiseGLSL } from "@/lib/shaders/noise";

/**
 * Procedural ring band. Radial structure comes from layered 1D noise; the
 * planet's shadow is ray-tested per fragment. Rendered double-sided, with
 * depth testing so the planet correctly hides the far half.
 */

const vertex = /* glsl */ `
varying vec3 vLocal;
varying vec3 vWorld;
void main() {
  vLocal = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
#define OCTAVES 2
${noiseGLSL}
uniform float uInner;
uniform float uOuter;
uniform float uOpacity;
uniform float uSeed;
uniform vec3 uLightDir;
uniform vec3 uCenter;
uniform float uPlanetRadius;
uniform vec3 uTint;
varying vec3 vLocal;
varying vec3 vWorld;

void main() {
  float r = length(vLocal.xy);
  float t = (r - uInner) / (uOuter - uInner);
  float broad = 0.55 + 0.45 * snoise(vec3(r * 1.4, uSeed, 0.0));
  float mid = 0.65 + 0.35 * snoise(vec3(r * 6.5, uSeed + 3.0, 0.0));
  float fine = 0.75 + 0.25 * snoise(vec3(r * 28.0, uSeed + 9.0, 0.0));
  float band = broad * mid * fine;
  float gap = mix(0.15, 1.0, smoothstep(0.0, 0.025, abs(t - 0.63)));
  float edges = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.9, 1.0, t));
  float alpha = band * gap * edges * uOpacity;

  vec3 col = mix(uTint * 0.55, uTint, band);

  // Planet shadow: does the ray towards the sun hit the planet sphere?
  vec3 L = normalize(uLightDir);
  vec3 toC = uCenter - vWorld;
  float proj = dot(toC, L);
  float distSq = dot(toC, toC) - proj * proj;
  float R2 = uPlanetRadius * uPlanetRadius;
  float shadow = 1.0 - step(0.0, proj) * (1.0 - smoothstep(R2 * 0.86, R2 * 1.04, distSq)) * 0.55;
  col *= shadow;

  gl_FragColor = vec4(col, alpha);
}
`;

interface Props {
  inner: number;
  outer: number;
  opacity: number;
  seed: number;
  tint: [number, number, number];
  lightDir: THREE.Vector3;
  center: THREE.Vector3;
  planetRadius: number;
  segments: number;
}

export function PlanetaryRings({ inner, outer, opacity, seed, tint, lightDir, center, planetRadius, segments }: Props) {
  const uniforms = useMemo(
    () => ({
      uInner: { value: inner },
      uOuter: { value: outer },
      uOpacity: { value: opacity },
      uSeed: { value: seed },
      uLightDir: { value: lightDir },
      uCenter: { value: center },
      uPlanetRadius: { value: planetRadius },
      uTint: { value: new THREE.Vector3(...tint) },
    }),
    [inner, outer, opacity, seed, tint, lightDir, center, planetRadius],
  );

  return (
    <mesh renderOrder={2}>
      <ringGeometry args={[inner, outer, segments, 1]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
