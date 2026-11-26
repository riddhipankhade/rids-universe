"use client";

import { useSyncExternalStore } from "react";
import type { DestinationId, Layout, Quality, View } from "./sceneConfig";

/**
 * Tiny external store shared by the 3D scene and the HTML interface.
 * React components subscribe with `useUniverse(selector)`; per-frame code in
 * the scene reads `universe.get()` directly to avoid re-renders.
 */
export interface UniverseState {
  /** View derived from the current route. */
  view: View;
  /** Set while the camera is flying towards a destination. */
  travelTarget: View | null;
  hovered: DestinationId | null;
  layout: Layout;
  quality: Quality;
  reducedMotion: boolean;
  webgl: "unknown" | "ok" | "unsupported";
  sceneReady: boolean;
  visited: DestinationId[];
  /** True once client-only environment detection has run. */
  hydrated: boolean;
}

const initialState: UniverseState = {
  view: "home",
  travelTarget: null,
  hovered: null,
  layout: "wide",
  quality: "high",
  reducedMotion: false,
  webgl: "unknown",
  sceneReady: false,
  visited: [],
  hydrated: false,
};

let state: UniverseState = initialState;
const listeners = new Set<() => void>();

/**
 * Hover can come from the 3D scene (raycast) or the DOM (labels). They're
 * tracked separately so one source's late "out" event can't clear the other.
 */
type HoverSource = "scene" | "dom";
const hoverSources: Record<HoverSource, DestinationId | null> = { scene: null, dom: null };

export const universe = {
  get: () => state,
  set(partial: Partial<UniverseState>) {
    let changed = false;
    for (const key in partial) {
      const k = key as keyof UniverseState;
      if (!Object.is(state[k], partial[k])) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    state = { ...state, ...partial };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  hover(source: HoverSource, id: DestinationId | null) {
    hoverSources[source] = id;
    universe.set({ hovered: hoverSources.dom ?? hoverSources.scene });
  },
  unhover(source: HoverSource, id: DestinationId) {
    if (hoverSources[source] === id) universe.hover(source, null);
  },
  clearHover() {
    hoverSources.scene = null;
    hoverSources.dom = null;
    universe.set({ hovered: null });
  },
  /** Begin a cinematic journey to a destination (ignored mid-flight). */
  travel(id: DestinationId) {
    if (state.travelTarget || state.view === id) return;
    universe.clearHover();
    universe.set({ travelTarget: id });
  },
};

export function useUniverse<T>(selector: (s: UniverseState) => T): T {
  return useSyncExternalStore(
    universe.subscribe,
    () => selector(state),
    () => selector(initialState),
  );
}

/** Normalised pointer (-1..1), written by a window listener, read per frame. */
export const pointer = { x: 0, y: 0 };
