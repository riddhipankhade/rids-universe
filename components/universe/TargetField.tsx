"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { universe } from "@/lib/universeStore";
import { useFocus } from "./Destination";

/**
 * Energy field around a destination. Idle: a faint pulsing rim that marks the
 * object as selectable. Targeted: a bright pulsing shell with ripples running
 * across it, in the destination's accent colour.
 */

const vertex = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  vP = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const fragment = /* glsl */ `
uniform vec3 uColor;
uniform float uFocus;
uniform float uTime;
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float rim = pow(f, 3.2);
  float pulse = 0.5 + 0.5 * sin(uTime * 3.2);
  float ripple = 0.5 + 0.5 * sin(vP.y * 16.0 - uTime * 4.0 + sin(vP.x * 7.0 + uTime) * 1.6);
  float idle = 0.2 + 0.08 * sin(uTime * 1.3);
  float a = rim * (idle + uFocus * (1.1 + 0.6 * pulse))
          + uFocus * pow(f, 1.4) * ripple * 0.14;
  gl_FragColor = vec4(uColor, a);
}
`;

export function TargetField({ radius, color }: { radius: number; color: string }) {
  const focus = useFocus();
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => {
    // Treat the hex as raw display values (the shader writes display space).
    const c = new THREE.Color().setStyle(color, THREE.LinearSRGBColorSpace);
    return {
      uColor: { value: new THREE.Vector3(c.r, c.g, c.b) },
      uFocus: { value: 0 },
      uTime: { value: 0 },
    };
  }, [color]);

  useFrame((state) => {
    const reduced = universe.get().reducedMotion;
    const t = reduced ? 0 : state.clock.elapsedTime;
    const f = focus.current;
    uniforms.uTime.value = t;
    uniforms.uFocus.value = f;
    if (mesh.current) mesh.current.scale.setScalar(1 + f * (0.04 + 0.025 * Math.sin(t * 3.2)));
  });

  return (
    <mesh ref={mesh} renderOrder={5} raycast={() => null}>
      <sphereGeometry args={[radius, 48, 32]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}
