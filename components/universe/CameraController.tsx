"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import { getCameraPose, getIntroPose, type CameraPose, type View } from "@/lib/sceneConfig";
import { pointer, universe, useUniverse } from "@/lib/universeStore";

/**
 * Owns the camera. A GSAP tween drives a single `progress` value; every frame
 * the pose is interpolated from a frozen `from` pose to the *live* pose of the
 * target view (so resizing mid-flight still lands correctly). Mouse parallax
 * and a slow idle drift are layered on top.
 */

interface Flight {
  from: CameraPose;
  view: View;
  progress: number;
  arc: boolean;
  duration: number;
  ease: string;
  /** Intro flights don't trigger navigation on completion. */
  intro: boolean;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

function lerpPose(a: CameraPose, b: CameraPose, t: number, arc: boolean, out: CameraPose): CameraPose {
  const pa = v1.fromArray(a.position);
  const pb = v2.fromArray(b.position);
  if (arc) {
    // Quadratic bezier through a control point pulled back and up: a
    // banking "approach" instead of a straight dolly.
    const dist = pa.distanceTo(pb);
    const control = v3
      .copy(pa)
      .add(pb)
      .multiplyScalar(0.5)
      .add(new THREE.Vector3(0, 0.12 * dist, 0.35 * dist));
    const u = 1 - t;
    out.position = [
      u * u * pa.x + 2 * u * t * control.x + t * t * pb.x,
      u * u * pa.y + 2 * u * t * control.y + t * t * pb.y,
      u * u * pa.z + 2 * u * t * control.z + t * t * pb.z,
    ];
  } else {
    out.position = [
      THREE.MathUtils.lerp(pa.x, pb.x, t),
      THREE.MathUtils.lerp(pa.y, pb.y, t),
      THREE.MathUtils.lerp(pa.z, pb.z, t),
    ];
  }
  // Target leads the position slightly so the camera "looks into" the turn.
  const tt = arc ? Math.min(1, t * 1.15) : t;
  out.target = [
    THREE.MathUtils.lerp(a.target[0], b.target[0], tt),
    THREE.MathUtils.lerp(a.target[1], b.target[1], tt),
    THREE.MathUtils.lerp(a.target[2], b.target[2], tt),
  ];
  out.fov = THREE.MathUtils.lerp(a.fov, b.fov, t) + (arc ? Math.sin(Math.PI * t) * 7 : 0);
  out.parallax = THREE.MathUtils.lerp(a.parallax, b.parallax, t);
  return out;
}

interface Props {
  view: View;
  onArrive: (view: View) => void;
}

export function CameraController({ view, onArrive }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const layout = useUniverse((s) => s.layout);

  const flight = useRef<Flight | null>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const current = useRef<CameraPose>({ position: [0, 0, 10], target: [0, 0, 0], fov: 45, parallax: 1 });
  const smoothPointer = useRef({ x: 0, y: 0 });
  const live = useRef({ layout, aspect: size.width / Math.max(size.height, 1) });
  live.current = { layout, aspect: size.width / Math.max(size.height, 1) };
  const arriveRef = useRef(onArrive);
  arriveRef.current = onArrive;

  useEffect(() => {
    const run = (f: Flight) => {
      tween.current?.kill();
      tween.current = gsap.to(f, {
        progress: 1,
        duration: Math.max(0.01, f.duration * (1 - f.progress)),
        ease: f.ease,
        onComplete: () => {
          if (!f.intro) arriveRef.current(f.view);
        },
      });
    };

    const existing = flight.current;
    if (existing && existing.view === view) {
      // Same view (e.g. StrictMode re-mount): resume rather than restart.
      if (existing.progress < 1) run(existing);
      return () => void tween.current?.kill();
    }

    // Skip the entrance when the renderer is merely being rebuilt (quality change).
    const reduced = universe.get().reducedMotion || (!existing && universe.get().sceneReady);
    const target = getCameraPose(view, live.current.layout, live.current.aspect);
    let next: Flight;

    if (!existing) {
      // First mount: cinematic entrance.
      if (reduced) {
        next = { from: target, view, progress: 0, arc: false, duration: 0.01, ease: "none", intro: true };
      } else if (view === "home") {
        next = { from: getIntroPose(target), view, progress: 0, arc: false, duration: 4.2, ease: "power3.out", intro: true };
      } else {
        const from: CameraPose = {
          ...target,
          position: [target.position[0], target.position[1] + 0.4, target.position[2] + 3],
        };
        next = { from, view, progress: 0, arc: false, duration: 2.6, ease: "power3.out", intro: true };
      }
    } else {
      // Journey between views, starting from wherever the camera is now.
      next = {
        from: { ...current.current },
        view,
        progress: 0,
        arc: !reduced,
        duration: reduced ? 0.6 : view === "home" ? 2.4 : 2.6,
        ease: reduced ? "power1.inOut" : "power3.inOut",
        intro: false,
      };
    }

    flight.current = next;
    run(next);
    return () => void tween.current?.kill();
  }, [view]);

  useFrame((state, delta) => {
    const f = flight.current;
    if (!f) return;
    const { reducedMotion } = universe.get();
    const to = getCameraPose(f.view, live.current.layout, live.current.aspect);
    const pose = f.progress >= 1 ? Object.assign(current.current, to) : lerpPose(f.from, to, f.progress, f.arc, current.current);

    const k = 1 - Math.exp(-delta * 2.2);
    smoothPointer.current.x += (pointer.x - smoothPointer.current.x) * k;
    smoothPointer.current.y += (pointer.y - smoothPointer.current.y) * k;
    const motion = reducedMotion ? 0 : pose.parallax;
    const t = state.clock.elapsedTime;
    const ox = smoothPointer.current.x * 0.42 * motion + Math.sin(t * 0.07) * 0.06 * motion;
    const oy = smoothPointer.current.y * 0.26 * motion + Math.cos(t * 0.05) * 0.04 * motion;

    camera.position.set(pose.position[0] + ox, pose.position[1] + oy, pose.position[2]);
    lookTarget.set(pose.target[0] + ox * 0.12, pose.target[1] + oy * 0.12, pose.target[2]);
    camera.lookAt(lookTarget);
    if (Math.abs(camera.fov - pose.fov) > 0.001) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }, -2);

  return null;
}
