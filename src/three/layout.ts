/**
 * Architectural layout — every dimension of the apartment lives here, in meters.
 *
 * Coordinate system (Three.js is right-handed, Y up):
 *   - X: left (-) → right (+), along the 8 m width
 *   - Z: back (-) → front (+), along the 5 m depth
 *   - Y: floor (0) → ceiling (2.6)
 * The origin is the center of the apartment, at floor level.
 *
 * The 8 × 5 m box is split along X by a partial partition:
 *   - Bedroom        x ∈ [-4.0, -1.2]  →  2.8 × 5 = 14 m²
 *   - Living+kitchen x ∈ [-1.2,  4.0]  →  5.2 × 5 = 26 m²
 * Splitting along the depth would give a 1.75 m deep bedroom, too narrow for
 * a double bed. With the default three-quarter camera looking from the
 * front-right, the bedroom reads as being "behind" the living area.
 *
 * Interior dimensions are exact: walls are built *outside* these bounds so the
 * usable floor area stays 40 m².
 */
export const APARTMENT = {
  width: 8,
  depth: 5,
  height: 2.6,
  wallThickness: 0.15,
  minX: -4,
  maxX: 4,
  minZ: -2.5,
  maxZ: 2.5,
} as const;

/** Partial partition between bedroom and living room. */
export const PARTITION = {
  x: -1.2,
  thickness: 0.1,
  /** Solid, full-height part (behind the bedside table). */
  solidFromZ: APARTMENT.minZ,
  solidToZ: -1.55,
  /** Oak slat screen: lets light and views through. */
  slatsToZ: 0.35,
  // From 0.35 to the front wall (2.15 m) the bedroom is fully open.
} as const;

export const BEDROOM = {
  minX: APARTMENT.minX,
  maxX: PARTITION.x - PARTITION.thickness / 2,
  minZ: APARTMENT.minZ,
  maxZ: APARTMENT.maxZ,
} as const;

export const LIVING = {
  minX: PARTITION.x + PARTITION.thickness / 2,
  maxX: APARTMENT.maxX,
  minZ: APARTMENT.minZ,
  maxZ: APARTMENT.maxZ,
} as const;

/**
 * Openings in the exterior walls, expressed in world coordinates along the
 * wall's axis. `bottom`/`top` are heights from the floor.
 */
export const OPENINGS = {
  /** Bedroom window, left wall (x = -4), beside the bed. */
  bedroomWindow: { center: -1.35, width: 1.2, bottom: 0.85, top: 2.2 },
  /** Kitchen / living window, right wall (x = +4). */
  livingWindow: { center: -0.55, width: 1.3, bottom: 1.0, top: 2.2 },
  /** Large sliding glass door, front wall (z = +2.5). */
  slidingDoor: { center: 2.0, width: 2.6, bottom: 0, top: 2.25 },
} as const;

/* -------------------------------------------------------------------------- */
/* Furniture placement                                                         */
/* -------------------------------------------------------------------------- */
// Positions are the footprint center at floor level, unless stated otherwise.
// Clearances were checked against walls, the partition and each other:
// ≥ 0.8 m circulation in front of every piece, ≥ 1 m kitchen aisle.

export const BED = {
  /** Shared by the classic and Murphy beds: same footprint, same place. */
  x: -2.65,
  width: 1.6, // mattress
  length: 2.0,
  /** Head of the bed, against the back wall. */
  headZ: APARTMENT.minZ,
} as const;

export const MURPHY = {
  cabinetDepth: 0.45,
  cabinetHeight: 2.42,
  /** Hinge height above the floor (= open bed's underside). */
  hingeY: 0.3,
} as const;

export const BEDSIDE = { x: -1.55, z: -2.22, size: 0.4, height: 0.5 } as const;

export const WARDROBE = {
  depth: 0.6,
  height: 2.3,
  fromZ: 0.45,
  toZ: 2.42,
} as const;

export const KITCHEN = {
  depth: 0.6,
  counterHeight: 0.9,
  wallCabinetBottom: 1.45,
  wallCabinetTop: 2.2,
  wallCabinetDepth: 0.35,
  /** Linear kitchen along the back wall. */
  wallRun: { fromX: 0.0, toX: 3.3 },
  /** Shorter back run when the island takes the sink. */
  islandRun: { fromX: 1.5, toX: 3.3 },
  fridge: { fromX: 3.3, toX: 3.92, height: 2.2 },
  sinkX: 0.9,
  cooktopX: 2.4,
  island: { x: 2.2, z: -0.4, length: 1.8, depth: 0.9, overhang: 0.25 },
} as const;

export const SOFA = { x: 0.05, z: 1.35, length: 2.1, depth: 0.92 } as const;
export const COFFEE_TABLE = { x: 1.3, z: 1.35, radius: 0.42, height: 0.4 } as const;
export const TV_CABINET = { x: 3.78, z: 1.35, length: 1.6, depth: 0.42, height: 0.45 } as const;
