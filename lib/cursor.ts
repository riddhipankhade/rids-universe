/**
 * Sci-fi targeting cursor (pointer + reticle) shown over interactive
 * destinations. Falls back to the native pointer if SVG cursors are unsupported.
 */
const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>
<path d='M3 2 L3 21 L8 16.6 L11.4 24.2 L14.4 22.9 L11 15.4 L17.6 15 Z' fill='rgba(6,10,22,0.85)' stroke='#8fdcff' stroke-width='1.3' stroke-linejoin='round'/>
<circle cx='23' cy='23' r='4.5' fill='none' stroke='#8fdcff' stroke-width='1'/>
<path d='M23 16v3.5M23 26.5V30M16 23h3.5M26.5 23H30' stroke='#8fdcff' stroke-width='1'/>
<circle cx='23' cy='23' r='1' fill='#ffffff'/>
</svg>`;

export const TARGET_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 2, pointer`;
