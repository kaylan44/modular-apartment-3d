import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { COFFEE_TABLE } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

/**
 * Round oak coffee table on three splayed legs, with a few objects on top.
 * A 20-sided cylinder reads as "round" while keeping visible facets.
 */
export function createCoffeeTable(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const table = new THREE.Group();
  table.name = "CoffeeTable";
  table.position.set(COFFEE_TABLE.x, 0, COFFEE_TABLE.z);
  const { radius: r, height: h } = COFFEE_TABLE;
  const oak = mats.get("oak");

  addMesh(table, geo.cylinder(r, r, 0.035, 20), oak, 0, h - 0.0175, 0);
  addMesh(table, geo.cylinder(r - 0.02, r - 0.04, 0.03, 20), mats.get("oakDark"), 0, h - 0.05, 0);

  const legH = h - 0.05;
  const legGeo = geo.cylinder(0.022, 0.016, legH, 7);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const leg = addMesh(table, legGeo, oak, Math.cos(a) * (r - 0.12), legH / 2, Math.sin(a) * (r - 0.12));
    // Tilt each leg outwards: rotate around the horizontal axis
    // perpendicular to its radial direction.
    leg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
  }

  // Objects: two books and a vase with a sprig.
  addMesh(table, geo.box(0.24, 0.03, 0.17), mats.get("fabricGrey"), -0.1, h + 0.015, 0.08);
  const book = addMesh(table, geo.box(0.2, 0.025, 0.15), mats.get("fabricGreen"), -0.1, h + 0.0425, 0.08);
  book.rotation.y = 0.2;
  addMesh(table, geo.cylinder(0.045, 0.06, 0.16, 10), mats.get("ceramic"), 0.16, h + 0.08, -0.1);
  addMesh(table, geo.icosahedron(0.07), mats.get("plant"), 0.16, h + 0.22, -0.1);
  return table;
}
