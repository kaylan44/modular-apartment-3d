import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { TV_CABINET } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

/**
 * Low media unit against the right wall (oak, two lacquer doors around an
 * open niche) with a wall-style TV on a slim stand. Built facing +z, then
 * rotated to face the sofa (-x).
 */
export function createTVCabinet(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const unit = new THREE.Group();
  unit.name = "TVCabinet";
  unit.position.set(TV_CABINET.x, 0, TV_CABINET.z);
  unit.rotation.y = -Math.PI / 2; // local +z → world -x

  const { length: L, depth: D, height: H } = TV_CABINET;
  const legH = 0.12;
  const bodyH = H - legH;
  const oak = mats.get("oak");

  const legGeo = geo.cylinder(0.02, 0.015, legH, 7);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) addMesh(unit, legGeo, oak, sx * (L / 2 - 0.08), legH / 2, sz * (D / 2 - 0.08));
  }
  addMesh(unit, geo.roundedBox(L, bodyH, D, 0.015, 2), oak, 0, legH + bodyH / 2, 0);

  // Fronts: door | niche | door.
  const doorW = L / 3 - 0.02;
  for (const sx of [-1, 1]) {
    addMesh(unit, geo.box(doorW, bodyH - 0.05, 0.015), mats.get("lacquer"), sx * (L / 3), legH + bodyH / 2, D / 2 + 0.002);
  }
  addMesh(unit, geo.box(doorW, bodyH - 0.06, 0.02), mats.get("shadowGap"), 0, legH + bodyH / 2, D / 2 - 0.005);
  // Something in the niche: a speaker.
  addMesh(unit, geo.roundedBox(0.3, 0.12, 0.2, 0.02, 2), mats.get("fabricGrey"), 0, legH + 0.08 + 0.06, D / 2 - 0.12);

  // TV: stand, bezel, screen.
  const tvW = 1.22;
  const tvH = 0.7;
  const tvY = H + 0.08 + tvH / 2;
  addMesh(unit, geo.box(0.3, 0.015, 0.18), mats.get("frame"), 0, H + 0.0075, -0.05);
  addMesh(unit, geo.box(0.05, 0.1, 0.03), mats.get("frame"), 0, H + 0.06, -0.08);
  addMesh(unit, geo.box(tvW, tvH, 0.035), mats.get("frame"), 0, tvY, -0.08);
  addMesh(unit, geo.box(tvW - 0.02, tvH - 0.02, 0.005), mats.get("screen"), 0, tvY, -0.06, { castShadow: false });

  // Small plant on the unit.
  addMesh(unit, geo.cylinder(0.06, 0.05, 0.11, 10), mats.get("terracotta"), L / 2 - 0.15, H + 0.055, 0.02);
  addMesh(unit, geo.icosahedron(0.09), mats.get("plant"), L / 2 - 0.15, H + 0.17, 0.02);
  return unit;
}
