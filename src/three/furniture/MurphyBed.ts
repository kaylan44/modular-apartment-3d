import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { BED, MURPHY } from "../layout";
import type { MaterialLibrary } from "../materials/materials";
import { addBedding } from "./bedding";

const BED_W = BED.width - 0.1; // slightly narrower to fit the cabinet
const BED_L = BED.length;

/**
 * Fold-away wall bed.
 *
 * Three.js concept — pivots. Object3D rotations happen around the object's
 * own origin. To make the bed swing around its hinge (and not around its
 * center), we put the whole bed inside a `pivot` group whose origin IS the
 * hinge, and build the bed with its head at the pivot's z = 0. Rotating the
 * pivot then rotates every child around the hinge line.
 *
 *   MurphyBed (at the back wall)
 *   ├── Cabinet (static)
 *   └── pivot  ← origin on the hinge axis (x axis), rotation.x animated
 *       ├── frame + front panel + bedding
 *       └── legPivot ← second hinge at the foot, folds the legs
 *
 * rotation.x = 0       → bed horizontal (open)
 * rotation.x = -π/2    → bed vertical against the wall (closed). With a
 *   negative angle, local +z (towards the foot) maps to +y (up), and the
 *   mattress (local +y) ends up facing the wall, the front panel facing the
 *   room — exactly like a real Murphy bed.
 */
export class MurphyBed {
  readonly group = new THREE.Group();
  private readonly pivot = new THREE.Group();
  private readonly legPivot = new THREE.Group();
  /** 0 = closed, 1 = open. */
  private progressValue = 1;

  constructor(geo: GeometryFactory, mats: MaterialLibrary) {
    this.group.name = "MurphyBed";
    this.group.position.set(BED.x, 0, BED.headZ);
    this.buildCabinet(geo, mats);

    this.pivot.name = "MurphyPivot";
    this.pivot.position.set(0, MURPHY.hingeY, MURPHY.cabinetDepth);
    this.group.add(this.pivot);
    this.buildBed(geo, mats);
    this.setProgress(1);
  }

  get progress(): number {
    return this.progressValue;
  }

  /**
   * Pose the mechanism for a given progress (0 closed → 1 open).
   * The motion is choreographed in two overlapping phases:
   *   0.00 → 0.80  the bed swings down around the main hinge
   *   0.75 → 1.00  the legs unfold under the foot
   * Closing plays it backwards: legs fold first, then the bed rises.
   */
  setProgress(t: number): void {
    this.progressValue = t;
    const clamp = THREE.MathUtils.clamp;
    const bedT = clamp(t / 0.8, 0, 1);
    const legT = clamp((t - 0.75) / 0.25, 0, 1);
    this.pivot.rotation.x = -(Math.PI / 2) * (1 - bedT);
    this.legPivot.rotation.x = (Math.PI / 2) * (1 - legT);
  }

  private buildCabinet(geo: GeometryFactory, mats: MaterialLibrary): void {
    const cabinet = new THREE.Group();
    cabinet.name = "MurphyCabinet";
    const { cabinetDepth: d, cabinetHeight: h } = MURPHY;
    const innerW = BED_W + 0.04;
    const side = 0.04;
    const lacquer = mats.get("lacquer");

    for (const sx of [-1, 1]) {
      addMesh(cabinet, geo.box(side, h, d), lacquer, sx * (innerW / 2 + side / 2), h / 2, d / 2);
    }
    addMesh(cabinet, geo.box(innerW + 2 * side, 0.04, d), lacquer, 0, h - 0.02, d / 2);
    // Oak back panel, visible when the bed is open.
    addMesh(cabinet, geo.box(innerW, h - 0.04, 0.02), mats.get("oak"), 0, (h - 0.04) / 2, 0.01);
    // Base under the hinge.
    addMesh(cabinet, geo.box(innerW, MURPHY.hingeY - 0.01, d - 0.04), mats.get("shadowGap"), 0, (MURPHY.hingeY - 0.01) / 2, (d - 0.04) / 2);
    addMesh(cabinet, geo.box(innerW, MURPHY.hingeY - 0.01, 0.02), lacquer, 0, (MURPHY.hingeY - 0.01) / 2, d - 0.01);
    this.group.add(cabinet);
  }

  private buildBed(geo: GeometryFactory, mats: MaterialLibrary): void {
    const p = this.pivot;
    const oak = mats.get("oak");
    const panelT = 0.03;

    // Front panel (underside when open, facade when closed).
    addMesh(p, geo.box(BED_W, panelT, BED_L), mats.get("lacquer"), 0, panelT / 2, BED_L / 2);
    // Recessed pull near the foot: becomes the handle at the top when closed.
    addMesh(p, geo.box(0.5, 0.015, 0.03), mats.get("frame"), 0, -0.007, BED_L - 0.12, { castShadow: false });
    // Oak rails around the mattress.
    for (const sx of [-1, 1]) {
      addMesh(p, geo.box(0.035, 0.2, BED_L), oak, sx * (BED_W / 2 - 0.0175), panelT + 0.1, BED_L / 2);
    }
    addMesh(p, geo.box(BED_W, 0.2, 0.035), oak, 0, panelT + 0.1, BED_L - 0.0175);

    const bedding = new THREE.Group();
    addBedding(bedding, geo, mats, BED_W - 0.07, BED_L - 0.04, panelT);
    p.add(bedding);

    // Fold-out leg: a single lacquer board at the foot. Folded, it lies flat
    // against the front panel and reads as part of the facade.
    this.legPivot.position.set(0, -0.015, BED_L - 0.04);
    const legH = MURPHY.hingeY - 0.015;
    addMesh(this.legPivot, geo.box(BED_W - 0.16, legH, 0.025), mats.get("lacquer"), 0, -legH / 2, -0.0125);
    p.add(this.legPivot);
  }
}
