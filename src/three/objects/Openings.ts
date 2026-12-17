import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import type { MaterialLibrary } from "../materials/materials";

/** An opening in a wall, in the wall's local frame (x along the wall). */
export interface WallOpening {
  /** Center of the opening along the wall, local x. */
  x: number;
  width: number;
  bottom: number;
  top: number;
}

const FRAME = 0.05; // frame profile width
const FRAME_DEPTH = 0.07;

/**
 * Window: charcoal frame, central mullion for wide windows, glass pane and
 * an oak sill on the interior side.
 *
 * Built in wall-local space: x along the wall, y up, +z towards the interior,
 * z = 0 being the wall's mid-plane.
 */
export function createWindow(
  geo: GeometryFactory,
  mats: MaterialLibrary,
  o: WallOpening,
  wallThickness: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = "Window";
  const frame = mats.get("frame");
  const h = o.top - o.bottom;
  const cy = o.bottom + h / 2;

  addFrame(group, geo, frame, o.x, cy, o.width, h, 0);

  if (o.width > 1) {
    addMesh(group, geo.box(FRAME * 0.8, h - FRAME * 2, FRAME_DEPTH * 0.8), frame, o.x, cy, 0);
  }

  // Glass never casts shadows: sunlight goes through and draws the window's
  // shape on the floor — one of the cheapest ways to make a scene feel lit.
  addMesh(group, geo.box(o.width - FRAME * 2, h - FRAME * 2, 0.01), mats.get("glass"), o.x, cy, 0, {
    castShadow: false,
    receiveShadow: false,
  });

  // Interior sill.
  const sillDepth = wallThickness / 2 + 0.06;
  addMesh(
    group,
    geo.roundedBox(o.width + 0.08, 0.035, sillDepth, 0.01, 1),
    mats.get("oak"),
    o.x,
    o.bottom - 0.0175,
    sillDepth / 2,
  );
  return group;
}

/**
 * Sliding glass door: fixed outer frame, two framed glass panels on offset
 * tracks (one in front of the other, overlapping in the middle) and a slim
 * vertical handle.
 */
export function createSlidingDoor(
  geo: GeometryFactory,
  mats: MaterialLibrary,
  o: WallOpening,
): THREE.Group {
  const group = new THREE.Group();
  group.name = "SlidingDoor";
  const frame = mats.get("frame");
  const h = o.top - o.bottom;
  const cy = o.bottom + h / 2;

  addFrame(group, geo, frame, o.x, cy, o.width, h, 0, true);

  const overlap = 0.06;
  const panelW = (o.width - FRAME * 2 + overlap) / 2;
  const panelH = h - FRAME * 2;
  const offsets = [-1, 1] as const;
  for (const side of offsets) {
    const px = o.x + side * (panelW / 2 - overlap / 2);
    const pz = side * 0.025; // two separate tracks
    const panel = new THREE.Group();
    panel.position.set(px, cy, pz);
    addFrame(panel, geo, frame, 0, 0, panelW, panelH, 0, false, 0.04, 0.035);
    addMesh(panel, geo.box(panelW - 0.08, panelH - 0.08, 0.008), mats.get("glass"), 0, 0, 0, {
      castShadow: false,
      receiveShadow: false,
    });
    // Handle on the inner stile.
    addMesh(panel, geo.box(0.02, 0.35, 0.03), mats.get("metal"), -side * (panelW / 2 - 0.06), 0, 0.035, {
      castShadow: false,
    });
    group.add(panel);
  }

  // Threshold.
  addMesh(group, geo.box(o.width, 0.012, 0.2), mats.get("frame"), o.x, 0.006, 0, { castShadow: false });
  return group;
}

/** Four bars around a rectangle (optionally without the bottom bar). */
function addFrame(
  parent: THREE.Object3D,
  geo: GeometryFactory,
  material: THREE.Material,
  cx: number,
  cy: number,
  w: number,
  h: number,
  z: number,
  noBottom = false,
  profile = FRAME,
  depth = FRAME_DEPTH,
) {
  addMesh(parent, geo.box(w, profile, depth), material, cx, cy + h / 2 - profile / 2, z);
  if (!noBottom) {
    addMesh(parent, geo.box(w, profile, depth), material, cx, cy - h / 2 + profile / 2, z);
  }
  const sideH = noBottom ? h - profile : h - profile * 2;
  const sideY = noBottom ? cy - profile / 2 : cy;
  addMesh(parent, geo.box(profile, sideH, depth), material, cx - w / 2 + profile / 2, sideY, z);
  addMesh(parent, geo.box(profile, sideH, depth), material, cx + w / 2 - profile / 2, sideY, z);
}
