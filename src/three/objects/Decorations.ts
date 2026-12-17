import * as THREE from "three";
import { createFloorLamp, type Lamp } from "../furniture/Lamps";
import { addMesh, type GeometryFactory } from "../geometry";
import { BED } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

/**
 * A deliberately short list of decorative objects — rugs to anchor the two
 * zones, one large plant, one floor lamp. Restraint is part of the
 * Scandinavian look (and of a smooth frame rate).
 */
export class Decorations {
  readonly group = new THREE.Group();
  readonly floorLamp: Lamp;

  constructor(geo: GeometryFactory, mats: MaterialLibrary) {
    this.group.name = "Decorations";

    // Rugs: very thin rounded boxes; no shadow casting (they're flat).
    const rug = { castShadow: false };
    addMesh(this.group, geo.roundedBox(2.1, 0.012, 1.6, 0.005, 1), mats.get("fabricLinen"), 1.05, 0.006, 1.35, rug);
    addMesh(this.group, geo.roundedBox(1.6, 0.013, 1.1, 0.005, 1), mats.get("fabricBeige"), 1.05, 0.0065, 1.35, rug);
    addMesh(this.group, geo.roundedBox(2.0, 0.012, 1.3, 0.005, 1), mats.get("fabricBeige"), BED.x, 0.006, -0.25, rug);

    this.group.add(createPlant(geo, mats, 3.68, -1.42));

    this.floorLamp = createFloorLamp(geo, mats, -0.78, 0.05);
    this.group.add(this.floorLamp.group);
  }
}

/** Potted plant: terracotta pot + a cluster of low-poly icosahedron leaves. */
function createPlant(geo: GeometryFactory, mats: MaterialLibrary, x: number, z: number): THREE.Group {
  const plant = new THREE.Group();
  plant.name = "Plant";
  plant.position.set(x, 0, z);
  addMesh(plant, geo.cylinder(0.17, 0.13, 0.34, 12), mats.get("terracotta"), 0, 0.17, 0);
  addMesh(plant, geo.cylinder(0.012, 0.016, 0.5, 5), mats.get("walnut"), 0, 0.55, 0);
  const leaves: [number, number, number, number][] = [
    [0, 0.95, 0, 0.26],
    [0.16, 0.78, 0.06, 0.2],
    [-0.14, 0.8, -0.08, 0.21],
    [0.04, 0.72, -0.16, 0.17],
    [-0.06, 1.15, 0.05, 0.17],
  ];
  for (const [lx, ly, lz, r] of leaves) {
    const leaf = addMesh(plant, geo.icosahedron(r), mats.get("plant"), lx, ly, lz);
    leaf.rotation.set(lx * 3, ly * 2, lz * 3); // vary the facets
  }
  return plant;
}
