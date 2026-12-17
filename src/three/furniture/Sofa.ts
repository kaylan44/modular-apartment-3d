import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { SOFA } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

/**
 * Three-seater sofa: oak legs, upholstered base, armrests and backrest, two
 * seat cushions, two leaning back cushions and accent pillows.
 *
 * Rounded boxes with only 2–3 segments give the soft "stuffed" silhouette
 * while staying low-poly. Built facing +z, then turned to face the TV (+x).
 */
export function createSofa(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const sofa = new THREE.Group();
  sofa.name = "Sofa";
  sofa.position.set(SOFA.x, 0, SOFA.z);
  sofa.rotation.y = Math.PI / 2;

  const L = SOFA.length;
  const D = SOFA.depth;
  const legH = 0.12;
  const fabric = mats.get("fabricBeige");
  const armW = 0.16;
  const innerL = L - 2 * armW;

  const legGeo = geo.cylinder(0.025, 0.018, legH, 8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) addMesh(sofa, legGeo, mats.get("oak"), sx * (L / 2 - 0.1), legH / 2, sz * (D / 2 - 0.1));
  }

  // Base and arms.
  addMesh(sofa, geo.roundedBox(L, 0.2, D, 0.04, 2), fabric, 0, legH + 0.1, 0);
  for (const sx of [-1, 1]) {
    addMesh(sofa, geo.roundedBox(armW, 0.5, D, 0.06, 3), fabric, sx * (L / 2 - armW / 2), legH + 0.25, 0);
  }
  // Backrest frame.
  addMesh(sofa, geo.roundedBox(innerL, 0.5, 0.18, 0.05, 2), fabric, 0, legH + 0.2 + 0.25, -D / 2 + 0.09);

  // Seat cushions.
  const seatW = innerL / 2 - 0.01;
  const seatD = D - 0.2;
  for (const sx of [-1, 1]) {
    addMesh(sofa, geo.roundedBox(seatW, 0.15, seatD, 0.06, 3), fabric, sx * (innerL / 4), legH + 0.2 + 0.075, 0.09);
  }
  // Back cushions, leaning back a little.
  for (const sx of [-1, 1]) {
    const c = addMesh(sofa, geo.roundedBox(seatW, 0.42, 0.17, 0.07, 3), fabric, sx * (innerL / 4), legH + 0.35 + 0.21, -D / 2 + 0.26);
    c.rotation.x = -0.14;
  }
  // Accent pillows.
  const p1 = addMesh(sofa, geo.roundedBox(0.4, 0.38, 0.12, 0.06, 3), mats.get("fabricGreen"), -innerL / 2 + 0.25, legH + 0.5, -D / 2 + 0.4);
  p1.rotation.set(-0.25, 0.25, 0.08);
  const p2 = addMesh(sofa, geo.roundedBox(0.36, 0.34, 0.11, 0.06, 3), mats.get("fabricLinen"), innerL / 2 - 0.25, legH + 0.48, -D / 2 + 0.4);
  p2.rotation.set(-0.25, -0.2, -0.06);
  return sofa;
}
