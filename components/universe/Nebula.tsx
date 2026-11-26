"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { noiseGLSL } from "@/lib/shaders/noise";
import { universe } from "@/lib/universeStore";
import { getGlowTexture } from "./glow";

/**
 * Deep-space backdrop:
 *  1. A sky sphere whose fragment shader paints the nebula field (infinitely far).
 *  2. Optional mid-distance wisps that give the clouds parallax depth.
 *  3. A handful of distant galaxy sprites.
 */

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Cloud "seeds" in view-space directions, matched to the reference: violet
// cloud left of centre, violet haze upper right, purple lower left, blue
// haze top-centre and far right, faint glow behind the identity text.
const skyFragment = /* glsl */ `
${noiseGLSL}
uniform float uTime;
varying vec3 vDir;

float lobe(vec3 d, vec3 c, float width) {
  float a = 1.0 - dot(d, normalize(c));
  return exp(-a / width);
}

void main() {
  vec3 d = normalize(vDir);
  float t = uTime * 0.004;

  // Large soft cloud masses, gently domain-warped; fine wisps on top.
  float n1 = fbm(d * 1.7 + vec3(0.0, 0.0, t));
  float n2 = fbm(d * 3.6 + vec3(n1 * 0.7) + vec3(t * 0.7, -t * 0.4, 0.0));
  float cloud = smoothstep(-0.35, 0.85, n1 * 0.65 + n2 * 0.45);
  float wisps = smoothstep(0.1, 0.75, fbm(d * 8.0 + vec3(n2))) ;
  float dust = smoothstep(0.3, 0.75, fbm(d * 4.5 + vec3(5.0 + n1)));
  float density = cloud * (0.7 + wisps * 0.45) * (1.0 - dust * 0.6);

  float violet = lobe(d, vec3(-0.15, 0.09, -1.0), 0.03) * 1.1
               + lobe(d, vec3(0.34, 0.15, -1.0), 0.022) * 0.6
               + lobe(d, vec3(-0.6, -0.28, -1.0), 0.03) * 0.8;
  float blue = lobe(d, vec3(0.02, 0.32, -1.0), 0.035) * 0.75
             + lobe(d, vec3(0.7, 0.05, -1.0), 0.03) * 0.7
             + lobe(d, vec3(0.2, -0.08, -1.0), 0.02) * 0.4;
  float broad = lobe(d, vec3(0.05, 0.0, -1.0), 0.12);

  vec3 col = mix(vec3(0.006, 0.009, 0.022), vec3(0.018, 0.026, 0.058), broad);
  col += vec3(0.32, 0.15, 0.6) * violet * density;
  col += vec3(0.07, 0.15, 0.36) * blue * density;
  // Brighter cores where clouds are densest.
  col += vec3(0.22, 0.17, 0.42) * pow(density, 3.0) * (violet * 0.5 + blue * 0.35);
  // Subtle grain so the gradient never bands.
  col += (fract(sin(dot(d.xy * 1000.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.005;

  gl_FragColor = vec4(col, 1.0);
}
`;

const wispVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const wispFragment = /* glsl */ `
#define OCTAVES 3
${noiseGLSL}
uniform float uTime;
uniform vec3 uColor;
uniform float uSeed;
uniform float uStrength;
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  float fall = smoothstep(0.5, 0.05, length(p * vec2(1.0, 1.6)));
  float n = fbm(vec3(p * 3.0, uSeed + uTime * 0.01));
  float a = smoothstep(0.0, 0.7, n) * fall * uStrength;
  gl_FragColor = vec4(uColor, a);
}
`;

interface Props {
  octaves: number;
  wisps: boolean;
}

export function Nebula({ octaves, wisps }: Props) {
  const sky = useRef<THREE.ShaderMaterial>(null);
  const wispRefs = useRef<(THREE.ShaderMaterial | null)[]>([]);

  const skyUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const wispDefs = useMemo(
    () => [
      { pos: [-6, 2.5, -32] as const, size: [46, 26], color: [0.42, 0.2, 0.7], seed: 1.3, strength: 0.16 },
      { pos: [10, -3, -38] as const, size: [50, 28], color: [0.18, 0.3, 0.7], seed: 5.1, strength: 0.13 },
      { pos: [-16, -10, -30] as const, size: [40, 22], color: [0.38, 0.18, 0.6], seed: 9.7, strength: 0.12 },
    ].map((w) => ({
      ...w,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Vector3(...w.color) },
        uSeed: { value: w.seed },
        uStrength: { value: w.strength },
      },
    })),
    [],
  );
  const galaxies = useMemo(
    () => [
      { pos: [38, 22, -110], scale: 7, rot: 0.5, opacity: 0.45 },
      { pos: [-52, -30, -120], scale: 5, rot: -0.3, opacity: 0.35 },
      { pos: [70, -28, -105], scale: 4, rot: 1.1, opacity: 0.3 },
      { pos: [-20, 38, -125], scale: 3.5, rot: 2.2, opacity: 0.28 },
    ],
    [],
  );
  const galaxyTexture = useMemo(() => getGlowTexture("galaxy"), []);

  useFrame((state) => {
    const t = universe.get().reducedMotion ? 0 : state.clock.elapsedTime;
    if (sky.current) sky.current.uniforms.uTime.value = t;
    wispRefs.current.forEach((m) => m && (m.uniforms.uTime.value = t));
  });

  return (
    <group>
      <mesh renderOrder={-100} frustumCulled={false}>
        <sphereGeometry args={[150, 48, 32]} />
        <shaderMaterial
          ref={sky}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          uniforms={skyUniforms}
          defines={{ OCTAVES: octaves }}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {galaxies.map((g, i) => (
        <sprite key={i} position={g.pos as [number, number, number]} scale={[g.scale, g.scale, 1]}>
          <spriteMaterial
            map={galaxyTexture}
            rotation={g.rot}
            transparent
            opacity={g.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            color="#c9d2ff"
          />
        </sprite>
      ))}

      {wisps &&
        wispDefs.map((w, i) => (
          <mesh key={i} position={w.pos as unknown as [number, number, number]} renderOrder={-90}>
            <planeGeometry args={[w.size[0], w.size[1]]} />
            <shaderMaterial
              ref={(m) => {
                wispRefs.current[i] = m;
              }}
              vertexShader={wispVertex}
              fragmentShader={wispFragment}
              uniforms={w.uniforms}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        ))}
    </group>
  );
}
