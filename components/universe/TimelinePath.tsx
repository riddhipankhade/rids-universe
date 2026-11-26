"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DESTINATIONS, TIMELINE } from "@/lib/sceneConfig";
import { universe, useUniverse } from "@/lib/universeStore";

/**
 * A faint dashed path threading past → present → future (Archive → Lab →
 * Observatory), with a slow pulse travelling forward in time. It makes the
 * three destinations read as one continuous life rather than three sections.
 *
 * Landing view, wide layout only: in portrait the destinations stack out of
 * chronological order and the path would cut across the identity text.
 */

const vertex = /* glsl */ `
attribute float aT;
attribute vec3 aColor;
varying float vT;
varying vec3 vColor;
void main() {
  vT = aT;
  vColor = aColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragment = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
varying float vT;
varying vec3 vColor;
void main() {
  float dash = step(0.5, fract(vT * 90.0));
  float head = fract(uTime / 26.0);
  float d = vT - head;
  // Comet: sharp front, soft trail behind (towards the past).
  float pulse = d <= 0.0 ? exp(d * 30.0) : exp(-d * 500.0);
  float ends = smoothstep(0.0, 0.05, vT) * (1.0 - smoothstep(0.95, 1.0, vT));
  float a = (0.13 * dash + 0.75 * pulse) * ends * uOpacity;
  gl_FragColor = vec4(vColor, a);
}
`;

const SAMPLES = 90;

export function TimelinePath() {
  const layout = useUniverse((s) => s.layout);

  const line = useMemo(() => {
    // Endpoints sit on each destination's field edge, not inside the objects.
    const centers = TIMELINE.map((id) => new THREE.Vector3(...DESTINATIONS[id].placement.wide.position));
    const colors = TIMELINE.map((id) => new THREE.Color(DESTINATIONS[id].accent));
    const positions: number[] = [];
    const ts: number[] = [];
    const cols: number[] = [];
    const segments = centers.length - 1;

    for (let s = 0; s < segments; s++) {
      const a = centers[s];
      const b = centers[s + 1];
      const dir = b.clone().sub(a).normalize();
      const start = a.clone().addScaledVector(dir, DESTINATIONS[TIMELINE[s]].fieldRadius + 0.12);
      const end = b.clone().addScaledVector(dir, -(DESTINATIONS[TIMELINE[s + 1]].fieldRadius + 0.12));
      // Bow the arc sideways (away from the identity text) and slightly back in depth.
      const perp = new THREE.Vector3(-dir.y, dir.x, 0).normalize();
      const control = start
        .clone()
        .add(end)
        .multiplyScalar(0.5)
        .addScaledVector(perp, 0.55)
        .add(new THREE.Vector3(0, 0, -0.8));
      const curve = new THREE.QuadraticBezierCurve3(start, control, end);
      for (let i = 0; i <= SAMPLES; i++) {
        if (s > 0 && i === 0) continue;
        const u = i / SAMPLES;
        const p = curve.getPoint(u);
        positions.push(p.x, p.y, p.z);
        ts.push((s + u) / segments);
        const c = colors[s].clone().lerp(colors[s + 1], u);
        cols.push(c.r, c.g, c.b);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("aT", new THREE.Float32BufferAttribute(ts, 1));
    geometry.setAttribute("aColor", new THREE.Float32BufferAttribute(cols, 3));
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const l = new THREE.Line(geometry, material);
    l.frustumCulled = false;
    l.raycast = () => null;
    l.renderOrder = 1;
    return l;
  }, []);

  useFrame((_, delta) => {
    const s = universe.get();
    const m = line.material as THREE.ShaderMaterial;
    const visible = s.view === "home" && !s.travelTarget && s.sceneReady;
    m.uniforms.uOpacity.value = THREE.MathUtils.damp(m.uniforms.uOpacity.value, visible ? 1 : 0, 2.5, delta);
    if (!s.reducedMotion) m.uniforms.uTime.value += Math.min(delta, 0.1);
  });

  if (layout !== "wide") return null;
  return <primitive object={line} />;
}
