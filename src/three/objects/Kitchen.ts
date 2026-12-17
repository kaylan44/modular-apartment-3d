import * as THREE from "three";
import type { KitchenLayout } from "@/types/apartment";
import { addMesh, type GeometryFactory } from "../geometry";
import { APARTMENT, KITCHEN } from "../layout";
import type { MaterialLibrary } from "../materials/materials";

const BACK = APARTMENT.minZ;
const K = KITCHEN;
const PLINTH_H = 0.1;
const CARCASS_H = K.counterHeight - PLINTH_H - 0.04; // 0.76 under a 4 cm top
const DOOR_T = 0.02;
const GAP = 0.004; // shadow line between fronts

/**
 * Kitchen with two mutually exclusive layouts sharing a fridge column.
 *
 *   Kitchen
 *   ├── Common      fridge column (both layouts)
 *   ├── WallLayout  linear run: base cabinets, sink, cooktop, oven, wall
 *   │               cabinets, hood
 *   └── IslandLayout shorter back run (cooktop) + island (sink) + stools
 *
 * Switching layout only flips `visible` flags: hidden objects are skipped by
 * the renderer (no draw call, no shadow), and nothing is rebuilt.
 *
 * Every door / panel uses `mats.kitchenFinish`; the carcasses behind the doors
 * use a dark material so the 4 mm gaps between fronts read as crisp shadow
 * lines — a cheap trick that makes flat boxes look like real cabinetry.
 */
export class Kitchen {
  readonly group = new THREE.Group();
  private readonly wallLayout = new THREE.Group();
  private readonly islandLayout = new THREE.Group();

  constructor(
    private readonly geo: GeometryFactory,
    private readonly mats: MaterialLibrary,
  ) {
    this.group.name = "Kitchen";
    this.wallLayout.name = "WallLayout";
    this.islandLayout.name = "IslandLayout";

    const common = new THREE.Group();
    common.name = "Common";
    this.buildFridge(common);

    // Wall-mounted: everything along the back wall.
    this.buildBaseRun(this.wallLayout, K.wallRun.fromX, K.wallRun.toX, K.sinkX, K.cooktopX);
    this.buildWallCabinets(this.wallLayout, K.wallRun.fromX, K.wallRun.toX, K.cooktopX);

    // Island: the back run keeps the cooktop, the island takes the sink.
    this.buildBaseRun(this.islandLayout, K.islandRun.fromX, K.islandRun.toX, null, K.cooktopX);
    this.buildWallCabinets(this.islandLayout, K.islandRun.fromX, K.islandRun.toX, K.cooktopX);
    this.islandLayout.add(this.buildIsland());

    this.group.add(common, this.wallLayout, this.islandLayout);
  }

  setLayout(layout: KitchenLayout): void {
    this.group.visible = layout !== "none";
    this.wallLayout.visible = layout === "wall";
    this.islandLayout.visible = layout === "island";
  }

  /* ------------------------------------------------------------------------ */

  private buildBaseRun(
    parent: THREE.Object3D,
    fromX: number,
    toX: number,
    sinkX: number | null,
    cooktopX: number | null,
  ): void {
    const { geo, mats } = this;
    const finish = mats.kitchenFinish;
    const len = toX - fromX;
    const cx = (fromX + toX) / 2;
    const frontZ = BACK + K.depth;

    // Recessed toe-kick, dark carcass, end panels.
    addMesh(parent, geo.box(len, PLINTH_H, K.depth - 0.08), mats.get("shadowGap"), cx, PLINTH_H / 2, BACK + (K.depth - 0.08) / 2);
    addMesh(parent, geo.box(len, CARCASS_H, K.depth - DOOR_T), mats.get("shadowGap"), cx, PLINTH_H + CARCASS_H / 2, BACK + (K.depth - DOOR_T) / 2);
    for (const x of [fromX + 0.01, toX - 0.01]) {
      addMesh(parent, geo.box(0.02, K.counterHeight - 0.04, K.depth), finish, x, (K.counterHeight - 0.04) / 2, BACK + K.depth / 2);
    }

    // Fronts: ~60 cm modules. The module under the cooktop is an oven.
    const n = Math.max(1, Math.round(len / 0.6));
    const w = len / n;
    const doorH = CARCASS_H - GAP;
    const doorY = PLINTH_H + CARCASS_H / 2;
    const doorZ = frontZ - DOOR_T / 2;
    for (let i = 0; i < n; i++) {
      const x = fromX + w * (i + 0.5);
      const isOven = cooktopX !== null && Math.abs(x - cooktopX) < w / 2;
      if (isOven) {
        // Drawer below, dark glass oven door above.
        addMesh(parent, geo.box(w - GAP, 0.16, DOOR_T), finish, x, PLINTH_H + 0.08, doorZ);
        addMesh(parent, geo.box(w - GAP, doorH - 0.17, DOOR_T), mats.get("darkGlass"), x, PLINTH_H + 0.17 + (doorH - 0.17) / 2, doorZ);
        addMesh(parent, geo.box(w * 0.7, 0.018, 0.025), mats.get("metal"), x, PLINTH_H + CARCASS_H - 0.08, frontZ + 0.02, { castShadow: false });
      } else {
        addMesh(parent, geo.box(w - GAP, doorH, DOOR_T), finish, x, doorY, doorZ);
        addMesh(parent, geo.box(0.22, 0.014, 0.02), mats.get("frame"), x, PLINTH_H + CARCASS_H - 0.06, frontZ + 0.012, { castShadow: false });
      }
    }

    // Worktop, slightly proud of the fronts.
    const topDepth = K.depth + 0.03;
    addMesh(parent, geo.box(len, 0.04, topDepth), mats.get("stone"), cx, K.counterHeight - 0.02, BACK + topDepth / 2);

    // Backsplash up to the wall cabinets.
    const splashH = K.wallCabinetBottom - K.counterHeight;
    addMesh(parent, geo.box(len, splashH, 0.012), mats.get("tile"), cx, K.counterHeight + splashH / 2, BACK + 0.006, { castShadow: false });

    if (sinkX !== null) this.addSink(parent, sinkX, BACK + 0.3, 1);
    if (cooktopX !== null) this.addCooktop(parent, cooktopX, BACK + 0.3);
  }

  private buildWallCabinets(parent: THREE.Object3D, fromX: number, toX: number, hoodX: number): void {
    const { geo, mats } = this;
    const finish = mats.kitchenFinish;
    const h = K.wallCabinetTop - K.wallCabinetBottom;
    const y = K.wallCabinetBottom + h / 2;
    const d = K.wallCabinetDepth;

    // Leave a 60 cm gap for the hood.
    const segments: [number, number][] = [
      [fromX, hoodX - 0.3],
      [hoodX + 0.3, toX],
    ].filter(([a, b]) => b - a > 0.2) as [number, number][];

    for (const [a, b] of segments) {
      const len = b - a;
      const cx = (a + b) / 2;
      addMesh(parent, geo.box(len, h, d - DOOR_T), mats.get("shadowGap"), cx, y, BACK + (d - DOOR_T) / 2);
      // Finished top and end panels: the dollhouse camera looks down on them.
      addMesh(parent, geo.box(len, 0.02, d), finish, cx, K.wallCabinetTop + 0.01, BACK + d / 2);
      for (const x of [a + 0.01, b - 0.01]) {
        addMesh(parent, geo.box(0.02, h, d), finish, x, y, BACK + d / 2);
      }
      const n = Math.max(1, Math.round(len / 0.5));
      const w = len / n;
      for (let i = 0; i < n; i++) {
        addMesh(parent, geo.box(w - GAP, h - GAP, DOOR_T), finish, a + w * (i + 0.5), y, BACK + d - DOOR_T / 2);
      }
      // Under-cabinet LED strip: glows at night (emissive lampGlow).
      addMesh(parent, geo.box(len - 0.1, 0.012, 0.03), mats.get("lampGlow"), cx, K.wallCabinetBottom - 0.006, BACK + d - 0.06, {
        castShadow: false,
      });
    }

    // Hood: slim canopy + chimney.
    const metal = mats.get("metal");
    addMesh(parent, geo.box(0.6, 0.06, 0.48), metal, hoodX, 1.62, BACK + 0.24);
    addMesh(parent, geo.box(0.3, K.wallCabinetTop - 1.65, 0.26), metal, hoodX, (1.65 + K.wallCabinetTop) / 2, BACK + 0.13);
  }

  private buildFridge(parent: THREE.Object3D): void {
    const { geo, mats } = this;
    const { fromX, toX, height } = K.fridge;
    const w = toX - fromX;
    const cx = (fromX + toX) / 2;
    const d = K.depth + 0.02;
    addMesh(parent, geo.box(w, height, d - DOOR_T), mats.get("shadowGap"), cx, height / 2, BACK + (d - DOOR_T) / 2);
    addMesh(parent, geo.box(w, 0.02, d), mats.kitchenFinish, cx, height + 0.01, BACK + d / 2);
    for (const x of [fromX + 0.01, toX - 0.01]) {
      addMesh(parent, geo.box(0.02, height, d), mats.kitchenFinish, x, height / 2, BACK + d / 2);
    }
    // Fridge door (bottom) and freezer door (top), with vertical bar handles.
    const lowH = 1.35;
    const frontZ = BACK + d - DOOR_T / 2;
    addMesh(parent, geo.box(w - GAP, lowH - GAP, DOOR_T), mats.kitchenFinish, cx, lowH / 2, frontZ);
    addMesh(parent, geo.box(w - GAP, height - lowH - GAP, DOOR_T), mats.kitchenFinish, cx, lowH + (height - lowH) / 2, frontZ);
    const handleX = fromX + 0.06;
    addMesh(parent, geo.box(0.018, 0.45, 0.025), mats.get("frame"), handleX, lowH - 0.3, frontZ + 0.022, { castShadow: false });
    addMesh(parent, geo.box(0.018, 0.3, 0.025), mats.get("frame"), handleX, lowH + 0.22, frontZ + 0.022, { castShadow: false });
  }

  private buildIsland(): THREE.Group {
    const { geo, mats } = this;
    const { x, z, length, depth, overhang } = K.island;
    const island = new THREE.Group();
    island.name = "Island";
    island.position.set(x, 0, z);
    const stone = mats.get("stone");

    // Local frame: x along the island, -z faces the back run (cook side),
    // +z faces the living room (seating side, with a worktop overhang).
    addMesh(island, geo.box(length - 0.08, PLINTH_H, depth - 0.1), mats.get("shadowGap"), 0, PLINTH_H / 2, 0);
    addMesh(island, geo.box(length - 0.08, CARCASS_H, depth - 2 * DOOR_T), mats.get("shadowGap"), 0, PLINTH_H + CARCASS_H / 2, 0);

    // Cook side: three doors.
    const n = 3;
    const w = (length - 0.08) / n;
    for (let i = 0; i < n; i++) {
      const dx = -(length - 0.08) / 2 + w * (i + 0.5);
      addMesh(island, geo.box(w - GAP, CARCASS_H - GAP, DOOR_T), mats.kitchenFinish, dx, PLINTH_H + CARCASS_H / 2, -depth / 2 + DOOR_T / 2);
      addMesh(island, geo.box(0.22, 0.014, 0.02), mats.get("frame"), dx, PLINTH_H + CARCASS_H - 0.06, -depth / 2 - 0.008, { castShadow: false });
    }
    // Seating side: one flat panel.
    addMesh(island, geo.box(length - 0.08, CARCASS_H + PLINTH_H, DOOR_T), mats.kitchenFinish, 0, (CARCASS_H + PLINTH_H) / 2, depth / 2 - DOOR_T / 2);

    // "Waterfall" worktop: the stone top folds down both ends to the floor.
    const topDepth = depth + overhang;
    const topZ = overhang / 2;
    addMesh(island, geo.box(length, 0.04, topDepth), stone, 0, K.counterHeight - 0.02, topZ);
    for (const sx of [-1, 1]) {
      addMesh(island, geo.box(0.04, K.counterHeight - 0.04, topDepth), stone, sx * (length / 2 - 0.02), (K.counterHeight - 0.04) / 2, topZ);
    }

    this.addSink(island, -0.35, -0.12, -1);

    // Bar stools on the seating side.
    for (const sx of [-0.45, 0.45]) island.add(this.buildStool(sx, depth / 2 + overhang + 0.12));

    // Two pendant lamps above the island (their glow is part of the night look).
    for (const sx of [-0.45, 0.45]) {
      addMesh(island, geo.cylinder(0.004, 0.004, 0.75, 4), mats.get("frame"), sx, APARTMENT.height - 0.375, 0, { castShadow: false });
      addMesh(island, geo.cylinder(0.06, 0.16, 0.2, 14), mats.get("lampGlow"), sx, APARTMENT.height - 0.85, 0, { castShadow: false });
    }
    return island;
  }

  private buildStool(x: number, z: number): THREE.Group {
    const { geo, mats } = this;
    const stool = new THREE.Group();
    stool.position.set(x, 0, z);
    const oak = mats.get("oak");
    addMesh(stool, geo.cylinder(0.18, 0.17, 0.05, 14), oak, 0, 0.66, 0);
    addMesh(stool, geo.cylinder(0.16, 0.16, 0.03, 14), mats.get("fabricGreen"), 0, 0.7, 0);
    const legGeo = geo.cylinder(0.014, 0.018, 0.64, 6);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const leg = addMesh(stool, legGeo, mats.get("frame"), Math.cos(a) * 0.12, 0.32, Math.sin(a) * 0.12);
      // Splay the legs slightly outwards, like a real stool.
      leg.rotation.set(Math.sin(a) * -0.08, 0, Math.cos(a) * 0.08);
    }
    addMesh(stool, geo.cylinder(0.135, 0.135, 0.015, 14), mats.get("frame"), 0, 0.24, 0, { castShadow: false });
    return stool;
  }

  /**
   * Sink + faucet. `facing` = +1 when the user stands on the +z side of the
   * sink (back-wall run), -1 when they stand on the -z side (island).
   */
  private addSink(parent: THREE.Object3D, x: number, z: number, facing: 1 | -1): void {
    const { geo, mats } = this;
    const top = K.counterHeight;
    addMesh(parent, geo.box(0.56, 0.006, 0.44), mats.get("metal"), x, top + 0.003, z, { castShadow: false });
    addMesh(parent, geo.box(0.48, 0.008, 0.36), mats.get("shadowGap"), x, top + 0.004, z, { castShadow: false });

    // Faucet behind the basin, spout pointing over it.
    const fz = z - facing * 0.27;
    addMesh(parent, geo.cylinder(0.025, 0.03, 0.04, 10), mats.get("metal"), x, top + 0.02, fz);
    addMesh(parent, geo.cylinder(0.014, 0.014, 0.3, 8), mats.get("metal"), x, top + 0.17, fz);
    addMesh(parent, geo.box(0.028, 0.028, 0.2), mats.get("metal"), x, top + 0.32, fz + facing * 0.1);
  }

  private addCooktop(parent: THREE.Object3D, x: number, z: number): void {
    const { geo, mats } = this;
    const top = K.counterHeight;
    addMesh(parent, geo.box(0.6, 0.008, 0.5), mats.get("darkGlass"), x, top + 0.004, z, { castShadow: false });
    const ring = mats.get("metal");
    for (const [dx, dz, r] of [
      [-0.15, -0.11, 0.09],
      [0.15, -0.11, 0.07],
      [-0.15, 0.12, 0.07],
      [0.15, 0.12, 0.09],
    ] as const) {
      addMesh(parent, geo.cylinder(r, r, 0.003, 16), ring, x + dx, top + 0.0095, z + dz, { castShadow: false, receiveShadow: false });
    }
  }
}
