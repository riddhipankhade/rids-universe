"use client";

import type { DestinationId, Quality } from "./sceneConfig";
import { DESTINATION_IDS } from "./sceneConfig";

/** All browser-only detection lives here and is only called from effects. */

export function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return false;
    // Release the probe context immediately.
    (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function detectQuality(): Quality {
  const stored = readStorage("rid:quality");
  if (stored === "high" || stored === "low") return stored;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return coarse || small || cores <= 4 || memory <= 4 ? "low" : "high";
}

export function detectReducedMotion(): boolean {
  const stored = readStorage("rid:motion");
  if (stored === "reduced") return true;
  if (stored === "full") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function loadVisited(): DestinationId[] {
  const raw = readStorage("rid:visited");
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return DESTINATION_IDS.filter((id) => parsed.includes(id));
  } catch {
    return [];
  }
}

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode etc.) — preference is session-only */
  }
}
