import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { APARTMENT, PARTITION } from "../layout";
import type { MaterialLibrary } from "../materials/materials";
import { CUTAWAY_HEIGHT } from "./Wall";

/**
 * Partial partition between bedroom and living room:
 *   1. a short full-height solid wall at the back (gives the bed some privacy),
 *   2. an oak slat screen that filters light and views,
 *   3. a wide open passage towards the front.
 *
 * Slats are separate thin boxes sharing ONE geometry and ONE material — the
 * GPU uploads the vertex data once, however many slats there are.
 */
export class Partition {
  readonly group = new THREE.Group();
  private readonly stubScale = CUTAWAY_HEIGHT / APARTMENT.height;
  private factor = 1;

  constructor(geo: GeometryFactory, mats: MaterialLibrary) {
    this.group.name = "Partition";
    const H = APARTMENT.height;
    const { x, thickness } = PARTITION;

    // 1. Solid part.
    const solidLen = PARTITION.solidToZ - PARTITION.solidFromZ;
    addMesh(
      this.group,
      geo.box(thickness, H, solidLen),
      mats.get("wall"),
      x,
      H / 2,
      PARTITION.solidFromZ + solidLen / 2,
      { name: "PartitionWall" },
    );

    // 2. Slat screen: floor & ceiling rails + vertical battens.
    const screenFrom = PARTITION.solidToZ;
    const screenLen = PARTITION.slatsToZ - screenFrom;
    const rail = 0.05;
    const oak = mats.get("oak");
    addMesh(this.group, geo.box(0.09, rail, screenLen), oak, x, rail / 2, screenFrom + screenLen / 2);
    addMesh(this.group, geo.box(0.09, rail, screenLen), oak, x, H - rail / 2, screenFrom + screenLen / 2);

    const slatW = 0.045;
    const pitch = 0.11; // slat + gap
    const count = Math.floor(screenLen / pitch);
    const offset = (screenLen - (count - 1) * pitch) / 2;
    const slatGeo = geo.box(0.07, H - 2 * rail, slatW);
    for (let i = 0; i < count; i++) {
      addMesh(this.group, slatGeo, oak, x, H / 2, screenFrom + offset + i * pitch);
    }
  }

  get height(): number {
    return this.factor;
  }

  /** Same cutaway behavior as exterior walls (1 = standing, 0 = cut). */
  setHeight(factor: number): void {
    this.factor = factor;
    this.group.scale.y = THREE.MathUtils.lerp(this.stubScale, 1, factor);
  }
}
