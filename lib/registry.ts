import type { Object3D } from "three";
import type { DestinationId } from "./sceneConfig";

/**
 * Bridges between the 3D scene and the HTML overlay without React re-renders.
 * - Destination groups register their Object3D so the projector can find them.
 * - Interface markers register their DOM nodes so the projector can move them.
 */
export const destinationObjects = new Map<DestinationId, Object3D>();

export interface MarkerElements {
  anchor: HTMLElement | null;
  line: SVGLineElement | null;
}

export const markerElements = new Map<DestinationId, MarkerElements>();

export function registerMarker(id: DestinationId, partial: Partial<MarkerElements>) {
  const current = markerElements.get(id) ?? { anchor: null, line: null };
  markerElements.set(id, { ...current, ...partial });
}
