"use client";

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { universe } from "@/lib/universeStore";

/**
 * Fragments of a life in orbit: memories, projects and achievements drift
 * round the giant planet inside its rings as small glowing glyphs.
 *
 * Fully GPU-driven: each point stores its orbit (radius, phase, speed) and the
 * vertex shader computes its position from time — zero per-frame CPU work.
 * Glyphs come from a 4×4 icon atlas drawn once onto a canvas.
 */

const ATLAS_GRID = 4;
const CELL = 128;

// 0 dot · 1 spark · 2 document · 3 photo · 4 code · 5 star · 6 trophy · 7 heart
// 8 chip · 9 bulb · 10 flag · 11 globe · 12 message · 13 camera · 14 pin · 15 hexagon
const ICONS = 16;

function drawAtlas(): THREE.Texture {
  const size = CELL * ATLAS_GRID;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(255,255,255,0.9)";
  ctx.shadowBlur = 16;

  const draw: ((c: CanvasRenderingContext2D) => void)[] = [
    // 0 dot
    (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 40);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.25, "rgba(255,255,255,0.7)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 40, 0, Math.PI * 2);
      c.fill();
    },
    // 1 spark
    (c) => {
      c.beginPath();
      c.moveTo(0, -34);
      c.quadraticCurveTo(4, -4, 34, 0);
      c.quadraticCurveTo(4, 4, 0, 34);
      c.quadraticCurveTo(-4, 4, -34, 0);
      c.quadraticCurveTo(-4, -4, 0, -34);
      c.fill();
    },
    // 2 document
    (c) => {
      c.strokeRect(-20, -27, 40, 54);
      for (const y of [-12, 0, 12]) {
        c.beginPath();
        c.moveTo(-11, y);
        c.lineTo(11, y);
        c.stroke();
      }
    },
    // 3 photo
    (c) => {
      c.strokeRect(-28, -22, 56, 44);
      c.beginPath();
      c.moveTo(-22, 16);
      c.lineTo(-6, -2);
      c.lineTo(4, 8);
      c.lineTo(12, 0);
      c.lineTo(22, 16);
      c.stroke();
      c.beginPath();
      c.arc(12, -10, 5, 0, Math.PI * 2);
      c.fill();
    },
    // 4 code </>
    (c) => {
      c.beginPath();
      c.moveTo(-14, -16);
      c.lineTo(-30, 0);
      c.lineTo(-14, 16);
      c.moveTo(14, -16);
      c.lineTo(30, 0);
      c.lineTo(14, 16);
      c.moveTo(6, -24);
      c.lineTo(-6, 24);
      c.stroke();
    },
    // 5 star
    (c) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 13 : 30;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.closePath();
      c.stroke();
    },
    // 6 trophy
    (c) => {
      c.beginPath();
      c.moveTo(-18, -24);
      c.lineTo(18, -24);
      c.lineTo(14, 2);
      c.quadraticCurveTo(0, 12, -14, 2);
      c.closePath();
      c.moveTo(-18, -18);
      c.quadraticCurveTo(-32, -16, -16, -2);
      c.moveTo(18, -18);
      c.quadraticCurveTo(32, -16, 16, -2);
      c.moveTo(0, 8);
      c.lineTo(0, 20);
      c.moveTo(-14, 26);
      c.lineTo(14, 26);
      c.stroke();
    },
    // 7 heart
    (c) => {
      c.beginPath();
      c.moveTo(0, 26);
      c.bezierCurveTo(-34, 2, -24, -28, 0, -12);
      c.bezierCurveTo(24, -28, 34, 2, 0, 26);
      c.stroke();
    },
    // 8 chip
    (c) => {
      c.strokeRect(-18, -18, 36, 36);
      c.strokeRect(-7, -7, 14, 14);
      for (const p of [-10, 0, 10]) {
        c.beginPath();
        c.moveTo(p, -18);
        c.lineTo(p, -28);
        c.moveTo(p, 18);
        c.lineTo(p, 28);
        c.moveTo(-18, p);
        c.lineTo(-28, p);
        c.moveTo(18, p);
        c.lineTo(28, p);
        c.stroke();
      }
    },
    // 9 bulb
    (c) => {
      c.beginPath();
      c.arc(0, -8, 18, Math.PI * 0.8, Math.PI * 2.2);
      c.lineTo(8, 14);
      c.lineTo(-8, 14);
      c.closePath();
      c.moveTo(-7, 22);
      c.lineTo(7, 22);
      c.stroke();
    },
    // 10 flag
    (c) => {
      c.beginPath();
      c.moveTo(-18, 28);
      c.lineTo(-18, -26);
      c.lineTo(22, -18);
      c.lineTo(-18, -6);
      c.stroke();
    },
    // 11 globe
    (c) => {
      c.beginPath();
      c.arc(0, 0, 26, 0, Math.PI * 2);
      c.moveTo(-26, 0);
      c.lineTo(26, 0);
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, 11, 26, 0, 0, Math.PI * 2);
      c.stroke();
    },
    // 12 message
    (c) => {
      c.beginPath();
      c.moveTo(-28, -20);
      c.lineTo(28, -20);
      c.lineTo(28, 12);
      c.lineTo(0, 12);
      c.lineTo(-14, 26);
      c.lineTo(-14, 12);
      c.lineTo(-28, 12);
      c.closePath();
      c.stroke();
    },
    // 13 camera
    (c) => {
      c.strokeRect(-28, -14, 56, 36);
      c.beginPath();
      c.arc(0, 4, 11, 0, Math.PI * 2);
      c.moveTo(-10, -14);
      c.lineTo(-5, -24);
      c.lineTo(5, -24);
      c.lineTo(10, -14);
      c.stroke();
    },
    // 14 pin
    (c) => {
      c.beginPath();
      c.moveTo(0, 28);
      c.bezierCurveTo(-28, -2, -20, -28, 0, -28);
      c.bezierCurveTo(20, -28, 28, -2, 0, 28);
      c.stroke();
      c.beginPath();
      c.arc(0, -10, 7, 0, Math.PI * 2);
      c.fill();
    },
    // 15 hexagon
    (c) => {
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        c.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
      }
      c.closePath();
      c.stroke();
      c.beginPath();
      c.arc(0, 0, 7, 0, Math.PI * 2);
      c.fill();
    },
  ];

  draw.forEach((fn, i) => {
    ctx.save();
    ctx.translate((i % ATLAS_GRID) * CELL + CELL / 2, Math.floor(i / ATLAS_GRID) * CELL + CELL / 2);
    fn(ctx);
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

const vertex = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uScale;
attribute float aRadius;
attribute float aAngle;
attribute float aSpeed;
attribute float aIcon;
attribute float aSize;
attribute float aPhase;
attribute float aHeight;
attribute vec3 aColor;
varying vec3 vColor;
varying float vIcon;
varying float vAlpha;
void main() {
  float a = aAngle + uTime * aSpeed;
  vec3 p = vec3(cos(a) * aRadius, sin(a) * aRadius, aHeight);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(aSize * uScale * uPixelRatio / -mv.z, 46.0 * uPixelRatio);
  vColor = aColor;
  vIcon = aIcon;
  vAlpha = 0.7 + 0.3 * sin(uTime * (1.2 + aPhase) + aPhase * 40.0);
}
`;

const fragment = /* glsl */ `
uniform sampler2D uAtlas;
varying vec3 vColor;
varying float vIcon;
varying float vAlpha;
void main() {
  float col = mod(vIcon, ${ATLAS_GRID}.0);
  float row = floor(vIcon / ${ATLAS_GRID}.0);
  vec2 uv = vec2((col + gl_PointCoord.x) / ${ATLAS_GRID}.0, 1.0 - (row + gl_PointCoord.y) / ${ATLAS_GRID}.0);
  vec4 t = texture2D(uAtlas, uv);
  float a = t.a * vAlpha;
  if (a < 0.02) discard;
  gl_FragColor = vec4(vColor, a);
}
`;

const PALETTE: [number, number, number][] = [
  [0.55, 0.88, 1.0], // cyan
  [0.55, 0.88, 1.0],
  [0.86, 0.93, 1.0], // ice white
  [1.0, 0.68, 0.34], // amber
  [0.78, 0.64, 1.0], // violet
];

interface Props {
  /** Ring band radii in world units (local to the ring plane). */
  bands: { inner: number; outer: number; share: number }[];
  count: number;
}

export function RingDebris({ bands, count }: Props) {
  const dpr = useThree((s) => s.viewport.dpr);
  const atlas = useMemo(() => drawAtlas(), []);

  const geometry = useMemo(() => {
    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const attr = {
      aRadius: new Float32Array(count),
      aAngle: new Float32Array(count),
      aSpeed: new Float32Array(count),
      aIcon: new Float32Array(count),
      aSize: new Float32Array(count),
      aPhase: new Float32Array(count),
      aHeight: new Float32Array(count),
      aColor: new Float32Array(count * 3),
    };
    const ref = bands[0].inner * 1.3;
    for (let i = 0; i < count; i++) {
      // Pick a band by share, then a radius inside it (denser mid-band).
      let pick = rand();
      let band = bands[bands.length - 1];
      for (const b of bands) {
        if (pick < b.share) {
          band = b;
          break;
        }
        pick -= b.share;
      }
      const t = (rand() + rand()) / 2;
      const r = band.inner + t * (band.outer - band.inner);
      attr.aRadius[i] = r;
      attr.aAngle[i] = rand() * Math.PI * 2;
      // Keplerian: inner material orbits faster.
      attr.aSpeed[i] = 0.05 * Math.pow(ref / r, 1.5) * (0.9 + rand() * 0.2);
      const kind = rand();
      if (kind < 0.55) {
        attr.aIcon[i] = 0;
        attr.aSize[i] = 0.25 + rand() * 0.35;
      } else if (kind < 0.7) {
        attr.aIcon[i] = 1;
        attr.aSize[i] = 0.4 + rand() * 0.4;
      } else {
        attr.aIcon[i] = 2 + Math.floor(rand() * (ICONS - 2));
        attr.aSize[i] = 0.75 + rand() * 0.6;
      }
      attr.aPhase[i] = rand();
      attr.aHeight[i] = (rand() - 0.5) * 0.12;
      const c = PALETTE[Math.floor(rand() * PALETTE.length)];
      const b = 0.75 + rand() * 0.35;
      attr.aColor[i * 3] = c[0] * b;
      attr.aColor[i * 3 + 1] = c[1] * b;
      attr.aColor[i * 3 + 2] = c[2] * b;
    }
    const g = new THREE.BufferGeometry();
    // Positions are computed in the shader; the attribute only sets the count.
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aRadius", new THREE.BufferAttribute(attr.aRadius, 1));
    g.setAttribute("aAngle", new THREE.BufferAttribute(attr.aAngle, 1));
    g.setAttribute("aSpeed", new THREE.BufferAttribute(attr.aSpeed, 1));
    g.setAttribute("aIcon", new THREE.BufferAttribute(attr.aIcon, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(attr.aSize, 1));
    g.setAttribute("aPhase", new THREE.BufferAttribute(attr.aPhase, 1));
    g.setAttribute("aHeight", new THREE.BufferAttribute(attr.aHeight, 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(attr.aColor, 3));
    return g;
  }, [bands, count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uScale: { value: 300 },
          uAtlas: { value: atlas },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [atlas],
  );

  // Advance our own clock so reduced motion can freeze the orbit cleanly.
  useFrame((_, delta) => {
    if (!universe.get().reducedMotion) material.uniforms.uTime.value += Math.min(delta, 0.1);
    material.uniforms.uPixelRatio.value = dpr;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />;
}
