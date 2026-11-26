import { noiseGLSL } from "./noise";

/**
 * Fragment shaders for the celestial bodies. All output display-space colour
 * directly (the canvas runs with tone mapping disabled), so the vec3 literals
 * below are the colours you actually see.
 */

const lightingHeader = /* glsl */ `
uniform vec3 uLightDir;
uniform float uTime;
uniform float uHover;
varying vec3 vObjPos;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
`;

/** Banded blue-grey gas giant with ring shadow and atmospheric rim. */
export const gasGiantFragment = /* glsl */ `
#define OCTAVES 4
${noiseGLSL}
${lightingHeader}
uniform vec3 uCenter;
uniform vec3 uRingNormal;
uniform float uRingInner;
uniform float uRingOuter;

void main() {
  vec3 p = normalize(vObjPos);
  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float lat = p.y;
  float t = uTime * 0.006;
  float warp = fbm(vec3(p.x * 1.6 + t, lat * 2.2, p.z * 1.6));
  float bandCoord = lat * 6.5 + warp * 0.55;
  float bands = sin(bandCoord * 2.4) * 0.5 + 0.5;
  bands = mix(bands, sin(bandCoord * 5.3 + 1.7) * 0.5 + 0.5, 0.3);
  float fine = fbm(vec3(p.x * 2.4 + warp * 0.6, lat * 16.0, p.z * 2.4 - t)) * 0.5 + 0.5;
  float swirl = fbm(p * 3.2 + vec3(warp, 0.0, t)) * 0.5 + 0.5;

  vec3 deep = vec3(0.24, 0.29, 0.40);
  vec3 mid = vec3(0.50, 0.56, 0.67);
  vec3 pale = vec3(0.78, 0.81, 0.87);
  vec3 col = mix(deep, mid, smoothstep(0.1, 0.9, bands));
  col = mix(col, pale, smoothstep(0.6, 0.9, fine) * 0.22);
  col = mix(col, deep, smoothstep(0.6, 0.85, swirl) * 0.25);
  // Darker polar caps.
  col *= mix(1.0, 0.55, smoothstep(0.65, 0.98, abs(lat)));

  float ndl = dot(N, L);
  float diffuse = smoothstep(-0.12, 0.9, ndl);

  // Shadow cast by the rings onto the planet.
  float ringShade = 1.0;
  float denom = dot(L, uRingNormal);
  if (abs(denom) > 0.001) {
    float d = dot(uCenter - vWorldPos, uRingNormal) / denom;
    if (d > 0.0) {
      float r = length(vWorldPos + L * d - uCenter);
      float inRing = smoothstep(uRingInner, uRingInner + 0.25, r) * (1.0 - smoothstep(uRingOuter - 0.4, uRingOuter, r));
      ringShade = 1.0 - inRing * 0.55;
    }
  }

  vec3 lit = col * (0.025 + 1.1 * diffuse * ringShade);

  // Atmospheric scattering at the limb, stronger on the lit side.
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  lit += vec3(0.32, 0.48, 0.85) * fres * smoothstep(-0.35, 0.7, ndl) * 0.85;
  // Faint cold rim on the night side (back-scatter from the nebula).
  lit += vec3(0.12, 0.14, 0.32) * pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.35;

  gl_FragColor = vec4(lit, 1.0);
}
`;

/** Earth-like world for The Lab. */
export const terranFragment = /* glsl */ `
#define OCTAVES 4
${noiseGLSL}
${lightingHeader}
void main() {
  vec3 p = normalize(vObjPos);
  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float land = fbm(p * 1.5 + vec3(3.1, 1.7, 0.0));
  vec3 ocean = mix(vec3(0.03, 0.10, 0.24), vec3(0.06, 0.22, 0.42), smoothstep(-0.4, 0.1, land));
  vec3 ground = mix(vec3(0.30, 0.34, 0.26), vec3(0.55, 0.50, 0.40), smoothstep(0.1, 0.45, fbm(p * 6.0)));
  float isLand = smoothstep(0.04, 0.09, land);
  vec3 col = mix(ocean, ground, isLand);
  col = mix(col, vec3(0.9, 0.93, 0.97), smoothstep(0.78, 0.92, abs(p.y)));

  float clouds = fbm(vec3(p.x * 2.6, p.y * 4.2, p.z * 2.6) + vec3(uTime * 0.012, 0.0, uTime * 0.006));
  clouds = smoothstep(-0.05, 0.6, clouds);
  col = mix(col, vec3(0.92, 0.95, 1.0), clouds * 0.7);

  float ndl = dot(N, L);
  float diffuse = smoothstep(-0.12, 0.8, ndl);
  vec3 lit = col * (0.02 + 1.15 * diffuse);
  // City lights on the night side.
  float night = 1.0 - smoothstep(-0.25, 0.05, ndl);
  lit += vec3(1.0, 0.75, 0.45) * isLand * (1.0 - clouds) * night * smoothstep(0.55, 0.75, snoise(p * 40.0)) * 0.5;

  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.4);
  vec3 atmo = vec3(0.35, 0.65, 1.0);
  lit += atmo * fres * (smoothstep(-0.4, 0.6, ndl) * (0.9 + uHover * 0.9) + uHover * 0.25);
  lit *= 1.0 + uHover * 0.18;
  gl_FragColor = vec4(lit, 1.0);
}
`;

/** Cratered grey moon for The Observatory. */
export const lunarFragment = /* glsl */ `
#define OCTAVES 4
${noiseGLSL}
${lightingHeader}
void main() {
  vec3 p = normalize(vObjPos);
  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(cameraPosition - vWorldPos);

  float maria = fbm(p * 1.8 + 4.0);
  float craters = 1.0 - abs(snoise(p * 9.0));
  craters = pow(craters, 6.0);
  float fine = fbm(p * 14.0) * 0.5 + 0.5;
  vec3 col = mix(vec3(0.30, 0.31, 0.34), vec3(0.62, 0.63, 0.66), smoothstep(-0.3, 0.4, maria));
  col *= 0.8 + 0.35 * fine;
  col += craters * 0.12;

  // Fake bump: perturb the lighting normal with noise.
  vec3 bump = vec3(snoise(p * 12.0), snoise(p * 12.0 + 7.0), snoise(p * 12.0 + 13.0));
  vec3 Nb = normalize(N + bump * 0.12);
  float ndl = dot(Nb, L);
  float diffuse = smoothstep(-0.05, 0.85, ndl);
  vec3 lit = col * (0.03 + 1.05 * diffuse);

  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  lit += vec3(0.55, 0.7, 1.0) * fres * (0.25 + uHover * 0.6);
  gl_FragColor = vec4(lit, 1.0);
}
`;

/** Animated burning core for The Archive. */
export const stellarFragment = /* glsl */ `
#define OCTAVES 4
${noiseGLSL}
${lightingHeader}
void main() {
  vec3 p = normalize(vObjPos);
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float t = uTime * 0.08;
  float n = fbm(p * 3.0 + vec3(t, -t * 0.6, t * 0.4));
  float cells = fbm(p * 9.0 + n * 1.5 - vec3(0.0, t, 0.0)) * 0.5 + 0.5;
  vec3 hot = vec3(1.0, 0.86, 0.55);
  vec3 warm = vec3(1.0, 0.48, 0.12);
  vec3 ember = vec3(0.55, 0.12, 0.02);
  vec3 col = mix(ember, warm, smoothstep(-0.5, 0.3, n));
  col = mix(col, hot, smoothstep(0.55, 0.9, cells));
  float facing = max(dot(N, V), 0.0);
  col *= 0.55 + 0.6 * pow(facing, 0.6);   // limb darkening
  col += vec3(1.0, 0.55, 0.2) * pow(1.0 - facing, 2.0) * 0.6;
  col *= 1.15 + uHover * 0.45;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Additive atmosphere shell (render on a BackSide, slightly larger sphere). */
export const atmosphereVertex = /* glsl */ `
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(cameraPosition - world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const atmosphereFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uLightDir;
uniform float uIntensity;
uniform float uEdge;
varying vec3 vWorldNormal;
varying vec3 vViewDir;
void main() {
  vec3 N = normalize(vWorldNormal);
  float facing = -dot(N, normalize(vViewDir));       // 0 at outer edge, grows inward
  float glow = pow(smoothstep(0.0, uEdge, facing), 2.2);
  float light = smoothstep(-0.55, 0.65, dot(N, normalize(uLightDir)));
  float a = glow * (0.18 + light) * uIntensity;
  gl_FragColor = vec4(uColor, a);  // additive: adds uColor * a
}
`;
