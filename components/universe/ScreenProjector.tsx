"use client";

import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DESTINATION_IDS, DESTINATIONS } from "@/lib/sceneConfig";
import { destinationObjects, markerElements } from "@/lib/registry";
import { universe } from "@/lib/universeStore";

/**
 * Projects each destination's label anchor and leader-line origin into screen
 * space every frame and writes the result straight onto the registered DOM
 * nodes. Keeps the HTML interface glued to the 3D scene with zero React work.
 */
const anchor = new THREE.Vector3();
const origin = new THREE.Vector3();
const offset = new THREE.Vector3();

function toScreen(v: THREE.Vector3, camera: THREE.Camera, w: number, h: number) {
  v.project(camera);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 };
}

export function ScreenProjector() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useFrame(() => {
    const { layout } = universe.get();
    for (const id of DESTINATION_IDS) {
      const els = markerElements.get(id);
      const obj = destinationObjects.get(id);
      if (!els || !obj || (!els.anchor && !els.line)) continue;
      const placement = DESTINATIONS[id].placement[layout];
      const scale = obj.scale.x;

      obj.getWorldPosition(anchor);
      origin.copy(anchor);
      anchor.add(offset.fromArray(placement.labelAt).multiplyScalar(scale));
      const a = toScreen(anchor, camera, size.width, size.height);

      if (els.anchor) {
        els.anchor.style.transform = `translate3d(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`;
        els.anchor.style.visibility = a.visible ? "visible" : "hidden";
      }
      if (els.line) {
        if (placement.leaderFrom) {
          origin.add(offset.fromArray(placement.leaderFrom).multiplyScalar(scale));
          const o = toScreen(origin, camera, size.width, size.height);
          els.line.setAttribute("x1", o.x.toFixed(1));
          els.line.setAttribute("y1", o.y.toFixed(1));
          els.line.setAttribute("x2", a.x.toFixed(1));
          els.line.setAttribute("y2", a.y.toFixed(1));
          els.line.style.visibility = "visible";
        } else {
          els.line.style.visibility = "hidden";
        }
      }
    }
  });

  return null;
}
