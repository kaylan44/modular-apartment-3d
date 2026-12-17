import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { APARTMENT, WARDROBE } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

/**
 * Integrated wardrobe along the left wall: oak carcass, three white lacquer
 * doors with long oak pulls, recessed plinth, and a couple of storage boxes
 * on top to fill the gap to the ceiling.
 *
 * Built facing +z in its own frame, then rotated a quarter turn so its doors
 * face the room (+x). Writing furniture in a canonical orientation and
 * placing it with position/rotation keeps every builder simple.
 */
export function createWardrobe(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const wardrobe = new THREE.Group();
  wardrobe.name = "Wardrobe";
  const W = WARDROBE.toZ - WARDROBE.fromZ;
  const D = WARDROBE.depth;
  const H = WARDROBE.height;
  wardrobe.position.set(APARTMENT.minX + D / 2, 0, (WARDROBE.fromZ + WARDROBE.toZ) / 2);
  wardrobe.rotation.y = Math.PI / 2; // local +z → world +x

  const oak = mats.get("oak");
  const t = 0.025;
  const plinth = 0.08;
  const doorT = 0.02;

  // Carcass: oak sides and top, dark interior behind the door gaps.
  for (const sx of [-1, 1]) addMesh(wardrobe, geo.box(t, H, D), oak, sx * (W / 2 - t / 2), H / 2, 0);
  addMesh(wardrobe, geo.box(W, t, D), oak, 0, H - t / 2, 0);
  addMesh(wardrobe, geo.box(W - 2 * t, H - t - plinth, D - doorT), mats.get("shadowGap"), 0, plinth + (H - t - plinth) / 2, -doorT / 2);
  addMesh(wardrobe, geo.box(W - 2 * t, plinth, D - 0.06), mats.get("shadowGap"), 0, plinth / 2, -0.03);

  // Doors.
  const n = 3;
  const innerW = W - 2 * t;
  const doorW = innerW / n;
  const doorH = H - t - plinth - 0.006;
  const doorZ = D / 2 - doorT / 2;
  const pullGeo = geo.box(0.022, 0.55, 0.025);
  for (let i = 0; i < n; i++) {
    const x = -innerW / 2 + doorW * (i + 0.5);
    addMesh(wardrobe, geo.box(doorW - 0.005, doorH, doorT), mats.get("lacquer"), x, plinth + doorH / 2 + 0.003, doorZ);
    // Pulls on the meeting edges, at hand height.
    const edge = i === n - 1 ? -1 : 1;
    addMesh(wardrobe, pullGeo, oak, x + edge * (doorW / 2 - 0.05), 1.05, D / 2 + 0.012, { castShadow: false });
  }

  // Storage boxes on top.
  addMesh(wardrobe, geo.roundedBox(0.5, 0.24, 0.4, 0.02, 1), mats.get("fabricBeige"), -0.45, H + 0.12, 0);
  addMesh(wardrobe, geo.roundedBox(0.4, 0.2, 0.36, 0.02, 1), mats.get("fabricGrey"), 0.1, H + 0.1, 0.02);
  return wardrobe;
}
