"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { universe } from "@/lib/universeStore";

/** Occasional meteor streaks, pooled (no allocation after mount). */

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const fragment = /* glsl */ `
uniform float uLife;
varying vec2 vUv;
void main() {
  float tail = pow(vUv.x, 3.0);
  float core = 1.0 - abs(vUv.y - 0.5) * 2.0;
  float a = tail * core * core * sin(uLife * 3.14159);
  gl_FragColor = vec4(vec3(0.85, 0.9, 1.0), a);
}
`;

interface Meteor {
  mesh: THREE.Mesh | null;
  material: THREE.ShaderMaterial;
  active: boolean;
  age: number;
  duration: number;
  from: THREE.Vector3;
  velocity: THREE.Vector3;
}

const POOL = 3;

export function ShootingStars({ interval }: { interval: [number, number] }) {
  const meteors = useMemo<Meteor[]>(
    () =>
      Array.from({ length: POOL }, () => ({
        mesh: null,
        material: new THREE.ShaderMaterial({
          vertexShader: vertex,
          fragmentShader: fragment,
          uniforms: { uLife: { value: 0 } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
        active: false,
        age: 0,
        duration: 1,
        from: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
      })),
    [],
  );
  const nextSpawn = useRef(3 + Math.random() * 3);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 0.06), []);

  useFrame((_, delta) => {
    const { reducedMotion, sceneReady } = universe.get();
    if (!sceneReady) return;

    nextSpawn.current -= delta;
    if (nextSpawn.current <= 0 && !reducedMotion) {
      nextSpawn.current = interval[0] + Math.random() * (interval[1] - interval[0]);
      const m = meteors.find((x) => !x.active);
      if (m) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        m.active = true;
        m.age = 0;
        m.duration = 0.9 + Math.random() * 0.7;
        m.from.set((Math.random() - 0.5) * 60, 8 + Math.random() * 14, -45 - Math.random() * 15);
        const angle = -0.35 - Math.random() * 0.4;
        const speed = 28 + Math.random() * 18;
        m.velocity.set(Math.cos(angle) * speed * dir, Math.sin(angle) * speed, 0);
      }
    }

    for (const m of meteors) {
      const mesh = m.mesh;
      if (!mesh) continue;
      if (!m.active) {
        mesh.visible = false;
        continue;
      }
      m.age += delta;
      const life = m.age / m.duration;
      if (life >= 1) {
        m.active = false;
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      m.material.uniforms.uLife.value = life;
      mesh.position.copy(m.from).addScaledVector(m.velocity, m.age);
      // Orient the streak along its velocity, tail trailing behind.
      mesh.rotation.z = Math.atan2(m.velocity.y, m.velocity.x);
      mesh.scale.set(6 + 4 * life, 1, 1);
    }
  });

  return (
    <group>
      {meteors.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            m.mesh = el;
          }}
          geometry={geometry}
          material={m.material}
          visible={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}
