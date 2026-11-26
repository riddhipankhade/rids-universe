/**
 * Single source of truth for the universe's composition.
 *
 * Coordinates are world units. The camera's home position looks down -Z at the
 * origin; the z = 0 plane is where the three destinations live. Two layouts
 * exist: `wide` (landscape, mirrors the reference composition) and `tall`
 * (portrait / phones, re-stacked vertically).
 */

export type DestinationId = "lab" | "archive" | "observatory";
export type View = "home" | DestinationId;
export type Layout = "wide" | "tall";
export type Quality = "high" | "low";
export type Vec3 = [number, number, number];
export type Epoch = "PAST" | "PRESENT" | "FUTURE";

/**
 * The universe is one life across time: the Archive is the past, the Lab the
 * present, the Observatory the future. Order here is chronological.
 */
export const TIMELINE: DestinationId[] = ["archive", "lab", "observatory"];
export const PHILOSOPHY =
  "I am not one place. I am everything that brought me here, everything I am now, and everything I have yet to become.";

export const DESTINATION_IDS: DestinationId[] = ["lab", "archive", "observatory"];

/**
 * Light directions. In the reference the light pools in the middle of the
 * frame: the giant planet is lit from its right, the small worlds from the
 * left. Each body gets its own art-directed direction.
 */
export const SUN_DIRECTION: Vec3 = normalize([0.35, 0.5, 0.8]);
export const LIGHT_DIRECTIONS = {
  giant: normalize([0.88, 0.3, 0.02]),
  lab: normalize([-0.62, 0.42, 0.62]),
  observatory: normalize([-0.75, 0.5, 0.45]),
} satisfies Record<string, Vec3>;

export interface DestinationPlacement {
  position: Vec3;
  scale: number;
  /** Diamond marker anchor, relative to position (scaled with the object). */
  labelAt: Vec3;
  /** Which side of the diamond the text sits on. */
  labelSide: "left" | "right";
  /** Leader line start, relative to position. `null` = no line. */
  leaderFrom: Vec3 | null;
}

export interface DestinationConfig {
  id: DestinationId;
  route: string;
  name: string;
  description: string;
  /** Short codename shown in the HUD when locked on. */
  code: string;
  /** Which dimension of time this destination holds, and its time coordinate. */
  epoch: Epoch;
  epochCode: string;
  accent: string;
  /** Radius of the invisible pointer hit-sphere (local units). */
  hitRadius: number;
  /** Radius of the glowing targeting field around the object. */
  fieldRadius: number;
  placement: Record<Layout, DestinationPlacement>;
  /** Fallback screen position (percent) used before projection / without WebGL. */
  fallback: Record<Layout, { x: number; y: number }>;
  /** Copy for the placeholder destination page. */
  page: {
    eyebrow: string;
    intro: string;
    modules: { title: string; detail: string }[];
  };
}

export const DESTINATIONS: Record<DestinationId, DestinationConfig> = {
  lab: {
    id: "lab",
    route: "/lab",
    name: "THE LAB",
    description: "Who I'm becoming: AI/ML, engineering & research.",
    code: "STATION-01",
    epoch: "PRESENT",
    epochCode: "T=0",
    accent: "#7fd6ff",
    hitRadius: 1.05,
    fieldRadius: 0.82,
    placement: {
      wide: {
        position: [1.5, 2.72, 0],
        scale: 1,
        labelAt: [0.66, 0.5, 0],
        labelSide: "right",
        leaderFrom: null,
      },
      tall: {
        position: [1.35, 4.3, 0],
        scale: 0.82,
        labelAt: [-0.3, -0.98, 0],
        labelSide: "left",
        leaderFrom: [-0.15, -0.58, 0],
      },
    },
    fallback: { wide: { x: 62, y: 13 }, tall: { x: 70, y: 25 } },
    page: {
      eyebrow: "The present // research station",
      intro:
        "Who I am becoming, through what I build. Engineering, AI/ML projects, research, experiments and everything I'm learning along the way — always a work in progress.",
      modules: [
        { title: "Projects", detail: "AI/ML systems and engineering builds" },
        { title: "Experiments", detail: "Research, prototypes and useful failures" },
        { title: "Learning", detail: "Skills, roles and what I'm working towards" },
      ],
    },
  },
  archive: {
    id: "archive",
    route: "/archive",
    name: "THE ARCHIVE",
    description: "Memories, people & the moments that shaped me.",
    code: "VAULT-ΑΩ",
    epoch: "PAST",
    epochCode: "T<0",
    accent: "#ffb067",
    hitRadius: 1.15,
    fieldRadius: 1.04,
    placement: {
      wide: {
        position: [-0.32, -1.8, 0],
        scale: 1,
        labelAt: [1.22, -0.16, 0],
        labelSide: "right",
        leaderFrom: [0.88, 0.36, 0],
      },
      tall: {
        position: [-1.15, -3.55, 0],
        scale: 0.8,
        labelAt: [1.05, -0.05, 0],
        labelSide: "right",
        leaderFrom: [0.82, 0.32, 0],
      },
    },
    fallback: { wide: { x: 56, y: 74 }, tall: { x: 38, y: 78 } },
    page: {
      eyebrow: "The past // memory vault",
      intro:
        "Everything that shaped me. Childhood, school, friendships, people, places, mistakes, turning points and the moments I almost forgot — kept as they were, not as a polished story.",
      modules: [
        { title: "Beginnings", detail: "Childhood, school, where it started" },
        { title: "People & places", detail: "Friendships, homes, the ones who stayed" },
        { title: "Turning points", detail: "Mistakes, choices, moments that changed things" },
      ],
    },
  },
  observatory: {
    id: "observatory",
    route: "/observatory",
    name: "THE OBSERVATORY",
    description: "Ideas, questions & the unexplored.",
    code: "ARRAY-7",
    epoch: "FUTURE",
    epochCode: "T>0",
    accent: "#cfe3ff",
    hitRadius: 1.25,
    fieldRadius: 0.64,
    placement: {
      wide: {
        position: [5.78, -0.32, 0],
        scale: 1,
        labelAt: [-1.42, -1.1, 0],
        labelSide: "right",
        leaderFrom: [-1.22, -0.5, 0],
      },
      tall: {
        position: [1.6, -1.05, 0],
        scale: 0.74,
        labelAt: [-0.6, -1.25, 0],
        labelSide: "left",
        leaderFrom: [-0.55, -0.62, 0],
      },
    },
    fallback: { wide: { x: 80, y: 66 }, tall: { x: 60, y: 62 } },
    page: {
      eyebrow: "The future // listening post",
      intro:
        "What I imagine and have yet to explore. Ideas, writing, questions and observations — a dish turned outward, listening to the unknown.",
      modules: [
        { title: "Writing", detail: "Essays and long-form thinking" },
        { title: "Questions", detail: "Things I don't have answers to yet" },
        { title: "Possibilities", detail: "Ideas, aspirations, what might be" },
      ],
    },
  },
};

/** The giant ringed planet on the left. */
export const GIANT_PLANET: Record<Layout, { position: Vec3; radius: number; tilt: number }> = {
  wide: { position: [-7.05, 0.6, -6], radius: 3.65, tilt: 0.26 },
  tall: { position: [-4.8, 6.9, -6], radius: 2.6, tilt: 0.26 },
};

export const RINGS = {
  /** Main ring band, as multiples of planet radius. */
  inner: 1.24,
  outer: 2.05,
  /** Faint outer ring that sweeps across the scene. */
  faintInner: 2.18,
  faintOuter: 2.42,
  /** Opening angle of the ring plane towards the camera (radians). */
  opening: 0.21,
};

/** Identity text placement (percent of viewport). */
export const IDENTITY_POSITION: Record<Layout, { x: number; y: number }> = {
  wide: { x: 66.7, y: 49 },
  tall: { x: 50, y: 41 },
};

export interface CameraPose {
  position: Vec3;
  target: Vec3;
  fov: number;
  /** 0..1 multiplier for mouse parallax. */
  parallax: number;
}

const HOME_DISTANCE = 10;

/** Vertical FOV (degrees) that keeps at least `halfWidth` visible at z = 0. */
function fitFov(halfWidth: number, distance: number, aspect: number, minFov: number) {
  const halfHeight = halfWidth / Math.max(aspect, 0.1);
  const fov = (2 * Math.atan(halfHeight / distance) * 180) / Math.PI;
  return Math.min(Math.max(fov, minFov), 75);
}

export function getLayout(aspect: number): Layout {
  return aspect < 0.95 ? "tall" : "wide";
}

export function getCameraPose(view: View, layout: Layout, aspect: number): CameraPose {
  if (view === "home") {
    const fov =
      layout === "wide"
        ? fitFov(7.4, HOME_DISTANCE, aspect, 45)
        : fitFov(2.95, HOME_DISTANCE, aspect, 55);
    return { position: [0, 0, HOME_DISTANCE], target: [0, 0, 0], fov, parallax: 1 };
  }

  const p = DESTINATIONS[view].placement[layout];
  const s = p.scale;
  if (layout === "wide") {
    // Object sits right of centre; the page content occupies the left half.
    const target: Vec3 = [p.position[0] - 1.25 * s, p.position[1] + 0.05, p.position[2]];
    const distance = 4.1 * s;
    return {
      position: [target[0] - 0.35, target[1] + 0.32, target[2] + distance],
      target,
      fov: fitFov(2.4 * s, distance, aspect, 40),
      parallax: 0.35,
    };
  }
  // Tall: object in the upper third, content below.
  const target: Vec3 = [p.position[0], p.position[1] - 1.35 * s, p.position[2]];
  const distance = 4.4 * s;
  return {
    position: [target[0], target[1] + 0.25, target[2] + distance],
    target,
    fov: fitFov(1.45 * s, distance, aspect, 50),
    parallax: 0.3,
  };
}

/** Intro pose: pulled back and below, the camera glides in from here. */
export function getIntroPose(home: CameraPose): CameraPose {
  return {
    ...home,
    position: [home.position[0] - 1.2, home.position[1] - 1.6, home.position[2] + 7],
    target: [home.target[0] - 0.6, home.target[1] - 0.4, home.target[2]],
    fov: home.fov + 8,
  };
}

export function viewFromPath(pathname: string | null): View {
  if (!pathname) return "home";
  const match = DESTINATION_IDS.find((id) => pathname.startsWith(DESTINATIONS[id].route));
  return match ?? "home";
}

export const QUALITY_SETTINGS: Record<
  Quality,
  {
    dpr: [number, number];
    stars: [number, number, number];
    nebulaOctaves: number;
    sphereSegments: number;
    antialias: boolean;
    wisps: boolean;
    shootingStarInterval: [number, number];
    /** Orbiting ring debris (memories / projects / achievements). */
    debris: number;
  }
> = {
  high: {
    dpr: [1, 1.5],
    stars: [5200, 1800, 380],
    nebulaOctaves: 5,
    sphereSegments: 96,
    antialias: true,
    wisps: true,
    shootingStarInterval: [5, 11],
    debris: 900,
  },
  low: {
    dpr: [1, 1],
    stars: [2600, 900, 190],
    nebulaOctaves: 3,
    sphereSegments: 48,
    antialias: false,
    wisps: false,
    shootingStarInterval: [8, 16],
    debris: 380,
  },
};

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
