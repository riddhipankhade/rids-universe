# rids-universe

have a glimpse of my world

An interactive, explorable space portfolio. Next.js (App Router), React Three Fiber, GSAP, Tailwind.
All visuals are procedural (GLSL shaders and geometry), so there are no image, model or texture assets.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (what Vercel runs)
npm run typecheck
```

Deploys to Vercel with zero configuration and no environment variables.

## How it fits together

The 3D universe lives in the **root layout** (`components/UniverseShell.tsx`), so it persists across routes.
Moving between `/`, `/lab`, `/archive` and `/observatory` is a camera flight, not a page reload.

```
app/
  layout.tsx            fonts, metadata, persistent <UniverseShell>
  page.tsx              landing overlay (identity, markers, footer)
  lab|archive|observatory/page.tsx   placeholder destination pages
lib/
  sceneConfig.ts        composition: positions, layouts (wide/tall), camera poses, quality tiers, copy
  universeStore.ts      tiny external store shared by scene + interface (useSyncExternalStore)
  registry.ts           Object3D / DOM-node registries (lets the scene move HTML with no re-renders)
  environment.ts        client-only detection: WebGL, quality, reduced motion, saved preferences
  shaders/              simplex noise + planet / star / atmosphere shaders
components/
  UniverseShell.tsx     route ↔ view sync, global pointer, travel → navigation
  universe/             everything inside <Canvas>
    UniverseCanvas.tsx  renderer setup, lighting, scene graph
    CameraController    intro, mouse parallax, arc-shaped GSAP flights between views
    Nebula / StarField / ShootingStars    backdrop layers
    Planet + PlanetaryRings               giant ringed planet (analytic ring ↔ planet shadows)
    RingDebris          memories / projects / achievements orbiting in the rings (GPU-animated icon atlas)
    Destination         shared wrapper: hit-sphere, hover/focus smoothing, float, registration
    TargetField         idle outline + pulsing energy field when a destination is targeted
    TimelinePath        faint path linking past → present → future (Archive → Lab → Observatory)
    ResearchStation / ArchiveStructure / Observatory   the three destinations
    ScreenProjector     projects 3D anchors → positions the HTML markers + leader lines each frame
  interface/            HTML/SVG overlay (HUD, markers, identity, controls, destination view, fallback)
```

### Interaction flow

1. Hovering a planet (raycast) or its label (DOM) sets `hovered`. These are tracked per source so they can't cancel each other out.
2. Clicking calls `universe.travel(id)`. The landing UI fades out and `CameraController` flies the camera along a bezier arc.
3. When the flight lands, the shell calls `router.push(route)`. The destination page docks beside the object.
4. **Return to universe** (button, `Esc`, or the compass menu) pushes `/`, and the camera flies home.

### Performance and accessibility

- **Two quality tiers** (`QUALITY_SETTINGS`). Low is picked automatically on touch, small or low-core devices, and can be switched in ⚙ settings. Low mode means fewer stars, fewer noise octaves, no antialiasing and DPR 1. `PerformanceMonitor` drops DPR if the frame rate sags.
- **Reduced motion** follows `prefers-reduced-motion` and can be toggled in settings. It turns off parallax, ambient spin and shooting stars, and replaces flights with short cuts.
- **No WebGL** (or a lost context) falls back to a CSS backdrop. Every destination is still reachable.
- Markers are real buttons, the compass opens a keyboard-navigable destination menu, and `Esc` returns home.

## Editing the composition

Almost everything visual is driven by `lib/sceneConfig.ts`: object positions per layout, label anchors, light directions, camera poses and page copy.
