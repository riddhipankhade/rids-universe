import * as THREE from "three";

/**
 * Procedural radial glow textures, generated once on a 2D canvas.
 * Used for halos / galaxies instead of shipping image assets.
 */
const cache = new Map<string, THREE.Texture>();

export function getGlowTexture(kind: "soft" | "galaxy" = "soft"): THREE.Texture {
  const cached = cache.get(kind);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  if (kind === "soft") {
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.55)");
    g.addColorStop(0.45, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Elliptical galaxy: bright core + flattened disc of faint arms.
    ctx.translate(c, c);
    ctx.scale(1, 0.38);
    const disc = ctx.createRadialGradient(0, 0, 0, 0, 0, c);
    disc.addColorStop(0, "rgba(255,255,255,0.9)");
    disc.addColorStop(0.12, "rgba(220,225,255,0.45)");
    disc.addColorStop(0.5, "rgba(170,180,255,0.12)");
    disc.addColorStop(1, "rgba(150,160,255,0)");
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(0, 0, c, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  cache.set(kind, texture);
  return texture;
}
