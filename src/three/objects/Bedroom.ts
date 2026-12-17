import * as THREE from "three";
import type { BedType } from "@/types/apartment";
import { MurphyBedAnimation } from "../animations/MurphyBedAnimation";
import type { TweenManager } from "../animations/Tween";
import { createClassicBed } from "../furniture/ClassicBed";
import { createTableLamp, type Lamp } from "../furniture/Lamps";
import { MurphyBed } from "../furniture/MurphyBed";
import { createWardrobe } from "../furniture/Wardrobe";
import { addMesh, type GeometryFactory } from "../geometry";
import { BEDSIDE } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

/**
 *   Bedroom
 *   ├── ClassicBed   ┐ mutually exclusive
 *   ├── MurphyBed    ┘
 *   ├── Wardrobe
 *   └── BedsideTable (+ lamp)
 */
export class Bedroom {
  readonly group = new THREE.Group();
  readonly classicBed: THREE.Group;
  readonly murphyBed: MurphyBed;
  readonly murphyAnimation: MurphyBedAnimation;
  readonly wardrobe: THREE.Group;
  readonly lamp: Lamp;

  constructor(geo: GeometryFactory, mats: MaterialLibrary, tweens: TweenManager) {
    this.group.name = "Bedroom";
    this.classicBed = createClassicBed(geo, mats);
    this.murphyBed = new MurphyBed(geo, mats);
    this.murphyAnimation = new MurphyBedAnimation(this.murphyBed, tweens);
    this.wardrobe = createWardrobe(geo, mats);

    const bedside = createBedsideTable(geo, mats);
    this.lamp = createTableLamp(geo, mats, BEDSIDE.x + 0.05, BEDSIDE.height, BEDSIDE.z);

    this.group.add(this.classicBed, this.murphyBed.group, this.wardrobe, bedside, this.lamp.group);
    this.setBedType("classic");
  }

  setBedType(type: BedType): void {
    this.classicBed.visible = type === "classic";
    this.murphyBed.group.visible = type === "murphy";
  }

  setWardrobeEnabled(enabled: boolean): void {
    this.wardrobe.visible = enabled;
  }
}

function createBedsideTable(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const table = new THREE.Group();
  table.name = "BedsideTable";
  table.position.set(BEDSIDE.x, 0, BEDSIDE.z);
  const s = BEDSIDE.size;
  const h = BEDSIDE.height;
  const oak = mats.get("oak");
  // Floating box on four slim legs, with one drawer.
  addMesh(table, geo.roundedBox(s, 0.2, s, 0.015, 2), oak, 0, h - 0.1, 0);
  addMesh(table, geo.box(s - 0.04, 0.14, 0.012), mats.get("lacquer"), 0, h - 0.1, s / 2 + 0.002);
  addMesh(table, geo.box(0.12, 0.012, 0.02), mats.get("frame"), 0, h - 0.06, s / 2 + 0.012, { castShadow: false });
  const legGeo = geo.cylinder(0.014, 0.014, h - 0.2, 6);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) addMesh(table, legGeo, oak, sx * (s / 2 - 0.04), (h - 0.2) / 2, sz * (s / 2 - 0.04));
  }
  // A small book on top.
  addMesh(table, geo.box(0.14, 0.03, 0.2), mats.get("fabricGreen"), -0.1, h + 0.015, 0.05);
  return table;
}
