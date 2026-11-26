"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { LIGHT_DIRECTIONS } from "@/lib/sceneConfig";
import { atmosphereFragment, atmosphereVertex, terranFragment } from "@/lib/shaders/bodies";
import { bodyVertexGLSL } from "@/lib/shaders/noise";
import { universe } from "@/lib/universeStore";
import { useFocus } from "./Destination";

/**
 * THE LAB — a small blue world with a modular research station parked in
 * front of it and a faint orbit line with a travelling beacon.
 */
const PLANET_R = 0.56;

export function ResearchStation({ segments }: { segments: number }) {
  const focus = useFocus();
  const lightDir = useMemo(() => new THREE.Vector3(...LIGHT_DIRECTIONS.lab), []);
  const planet = useRef<THREE.Mesh>(null);
  const station = useRef<THREE.Group>(null);
  const beacon = useRef<THREE.Mesh>(null);
  const orbit = useRef<THREE.Group>(null);
  const lights = useMemo(() => new THREE.MeshBasicMaterial({ color: "#8fdcff" }), []);

  const uniforms = useMemo(
    () => ({ uLightDir: { value: lightDir }, uTime: { value: 0 }, uHover: { value: 0 } }),
    [lightDir],
  );
  const atmo = useMemo(
    () => ({
      uColor: { value: new THREE.Vector3(0.35, 0.65, 1.0) },
      uLightDir: { value: lightDir },
      uIntensity: { value: 1.0 },
      uEdge: { value: 0.55 },
    }),
    [lightDir],
  );

  const orbitLine = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(pts);
    const material = new THREE.LineBasicMaterial({
      color: new THREE.Color(0.55, 0.8, 1.0),
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Line(geometry, material);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const { reducedMotion } = universe.get();
    const f = focus.current;
    uniforms.uTime.value = reducedMotion ? 0 : t;
    uniforms.uHover.value = f;
    atmo.uIntensity.value = 1.0 + f * 0.9;
    const speed = reducedMotion ? 0 : 1;
    if (planet.current) planet.current.rotation.y += delta * 0.05 * speed;
    if (station.current) {
      station.current.rotation.x += delta * (0.08 + f * 0.25) * speed;
      station.current.position.y = -0.04 + Math.sin(t * 0.7) * 0.015 * speed;
    }
    if (beacon.current) {
      const a = t * (0.25 + f * 0.4) * speed + 1.2;
      beacon.current.position.set(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02);
    }
    const blink = reducedMotion ? 1 : 0.55 + 0.45 * Math.sin(t * 3.2);
    lights.color.setRGB(0.4 + blink * 0.6, 0.85 + blink * 0.15, 1.0).multiplyScalar(1 + f);
    (orbitLine.material as THREE.LineBasicMaterial).opacity = 0.22 + f * 0.45;
  });

  return (
    <group>
      <mesh ref={planet}>
        <sphereGeometry args={[PLANET_R, segments, Math.round(segments * 0.66)]} />
        <shaderMaterial vertexShader={bodyVertexGLSL} fragmentShader={terranFragment} uniforms={uniforms} />
      </mesh>
      <mesh scale={1.14}>
        <sphereGeometry args={[PLANET_R, 48, 32]} />
        <shaderMaterial
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          uniforms={atmo}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Tilted orbit with a travelling beacon. */}
      <group ref={orbit} rotation={[0.42, 0, -0.38]}>
        <primitive object={orbitLine} />
        <mesh ref={beacon}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshBasicMaterial color="#bfe8ff" />
        </mesh>
      </group>

      {/* The station, parked in front of the planet's lit hemisphere. */}
      <group position={[0.36, -0.04, 0.62]} rotation={[0.25, -0.5, 0.12]}>
        <group ref={station}>
          <StationModules lightMaterial={lights} />
        </group>
      </group>
    </group>
  );
}

function StationModules({ lightMaterial }: { lightMaterial: THREE.MeshBasicMaterial }) {
  const hull = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#c3cad6", metalness: 0.35, roughness: 0.45 }),
    [],
  );
  const dark = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#4a5263", metalness: 0.5, roughness: 0.5 }),
    [],
  );
  const panel = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1b2c52",
        metalness: 0.6,
        roughness: 0.3,
        emissive: new THREE.Color("#0c1d40"),
      }),
    [],
  );

  // Spine along X with three habitat discs and solar arrays at both ends.
  return (
    <group scale={0.8}>
      <mesh material={hull} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 0.78, 10]} />
      </mesh>
      {[-0.22, 0, 0.22].map((x, i) => (
        <group key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={i === 1 ? hull : dark}>
            <cylinderGeometry args={[i === 1 ? 0.16 : 0.12, i === 1 ? 0.16 : 0.12, 0.05, 20]} />
          </mesh>
          <mesh material={hull}>
            <torusGeometry args={[i === 1 ? 0.2 : 0.15, 0.014, 6, 28]} />
          </mesh>
        </group>
      ))}
      {[-0.44, 0.44].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={dark}>
            <boxGeometry args={[0.04, 0.04, 0.04]} />
          </mesh>
          <mesh material={panel} position={[0, 0.13, 0]}>
            <boxGeometry args={[0.07, 0.22, 0.006]} />
          </mesh>
          <mesh material={panel} position={[0, -0.13, 0]}>
            <boxGeometry args={[0.07, 0.22, 0.006]} />
          </mesh>
        </group>
      ))}
      {/* Antenna mast */}
      <mesh material={hull} position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.18, 4]} />
      </mesh>
      {/* Navigation lights */}
      {[
        [0.4, 0, 0.03],
        [-0.4, 0, 0.03],
        [0, 0.25, 0],
        [0, 0, 0.17],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} material={lightMaterial}>
          <sphereGeometry args={[0.012, 6, 6]} />
        </mesh>
      ))}
    </group>
  );
}
