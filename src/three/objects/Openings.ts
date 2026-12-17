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

/** Four bars around a rectangle. */
function addFrame(
  parent: THREE.Object3D,
  geo: GeometryFactory,
  material: THREE.Material,
  cx: number,
  cy: number,
  w: number,
  h: number,
  z: number,
) {
  addMesh(parent, geo.box(w, FRAME, FRAME_DEPTH), material, cx, cy + h / 2 - FRAME / 2, z);
  addMesh(parent, geo.box(w, FRAME, FRAME_DEPTH), material, cx, cy - h / 2 + FRAME / 2, z);
  const sideH = h - FRAME * 2;
  addMesh(parent, geo.box(FRAME, sideH, FRAME_DEPTH), material, cx - w / 2 + FRAME / 2, cy, z);
  addMesh(parent, geo.box(FRAME, sideH, FRAME_DEPTH), material, cx + w / 2 - FRAME / 2, cy, z);
}
