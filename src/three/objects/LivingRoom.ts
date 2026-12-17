import * as THREE from "three";
import { createCoffeeTable } from "../furniture/CoffeeTable";
import { createSofa } from "../furniture/Sofa";
import { createTVCabinet } from "../furniture/TVCabinet";
import type { GeometryFactory } from "../geometry";
import type { MaterialLibrary } from "../materials/materials";

/**
 *   LivingRoom
 *   ├── Sofa
 *   ├── CoffeeTable
 *   └── TVCabinet
 *
 * Each piece has a fixed position chosen to work with every kitchen layout,
 * so toggling one never requires moving another.
 */
export class LivingRoom {
  readonly group = new THREE.Group();
  readonly sofa: THREE.Group;
  readonly coffeeTable: THREE.Group;
  readonly tvCabinet: THREE.Group;

  constructor(geo: GeometryFactory, mats: MaterialLibrary) {
    this.group.name = "LivingRoom";
    this.sofa = createSofa(geo, mats);
    this.coffeeTable = createCoffeeTable(geo, mats);
    this.tvCabinet = createTVCabinet(geo, mats);
    this.group.add(this.sofa, this.coffeeTable, this.tvCabinet);
  }
}
