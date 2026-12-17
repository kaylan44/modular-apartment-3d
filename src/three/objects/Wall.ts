import * as THREE from "three";
import type { GeometryFactory } from "../geometry";
import type { MaterialLibrary } from "../materials/materials";
import { createSlidingDoor, createWindow, type WallOpening } from "./Openings";

/** Height of a wall in "cutaway" mode (dollhouse view), in meters. */
export const CUTAWAY_HEIGHT = 0.22;

export interface WallSpec {
  name: string;
  /** Start and end of the wall's center line, in world XZ. */
  from: THREE.Vector2;
  to: THREE.Vector2;
  height: number;
  thickness: number;
  /** Openings, positioned in world coordinates along the wall axis. */
  openings?: { center: number; width: number; bottom: number; top: number }[];
}

/**
 * A straight wall with openings.
 *
 * Three.js concept — ExtrudeGeometry: we draw the wall's elevation as a 2D
 * `Shape` (with `holes` for windows) and extrude it by the wall thickness.
 * That gives real window reveals and correct shadows for free, which a box
 * with a glass texture could not.
 *
 * Local frame: x runs along the wall (from → to), y up, +z towards the
 * interior. Walls are listed going around the apartment in a consistent
 * direction so that local +z always points inside.
 */
export class Wall {
  readonly group = new THREE.Group();
  /** Inward unit normal in world space. */
  readonly inward = new THREE.Vector3();
  readonly center = new THREE.Vector3();

  private readonly body: THREE.Mesh;
  private readonly fixtures = new THREE.Group();
  /** 1 = full height, 0 = cut down to CUTAWAY_HEIGHT. */
  private heightFactor = 1;
  private readonly stubScale: number;

  constructor(spec: WallSpec, geo: GeometryFactory, mats: MaterialLibrary) {
    const dir = new THREE.Vector2().subVectors(spec.to, spec.from);
    const length = dir.length();
    dir.normalize();

    this.group.name = spec.name;
    this.center.set((spec.from.x + spec.to.x) / 2, 0, (spec.from.y + spec.to.y) / 2);
    this.group.position.copy(this.center);
    // Rotate the local +x axis onto the wall direction.
    this.group.rotation.y = -Math.atan2(dir.y, dir.x);
    this.inward.set(0, 0, 1).applyQuaternion(this.group.quaternion);

    // World position along the axis → local x.
    const openings: WallOpening[] = (spec.openings ?? []).map((o) => {
      const alongX = Math.abs(dir.x) > 0.5;
      const start = alongX ? spec.from.x : spec.from.y;
      const sign = alongX ? Math.sign(dir.x) : Math.sign(dir.y);
      const distance = (o.center - start) * sign;
      return { x: distance - length / 2, width: o.width, bottom: o.bottom, top: o.top };
    });

    const geometry = geo.track(buildWallGeometry(length, spec.height, spec.thickness, openings));
    this.body = new THREE.Mesh(geometry, mats.get("wall"));
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    this.group.add(this.body);

    for (const o of openings) {
      this.fixtures.add(
        o.bottom <= 0
          ? createSlidingDoor(geo, mats, o)
          : createWindow(geo, mats, o, spec.thickness),
      );
    }
    this.group.add(this.fixtures);
    this.stubScale = CUTAWAY_HEIGHT / spec.height;
  }

  get height(): number {
    return this.heightFactor;
  }

  /**
   * Cut the wall down (0) or restore it (1). We only change `scale.y` —
   * no geometry is rebuilt, which makes this animatable at 60 fps.
   */
  setHeight(factor: number): void {
    this.heightFactor = factor;
    this.body.scale.y = THREE.MathUtils.lerp(this.stubScale, 1, factor);
    // Window fixtures would look squashed: fade them out (hide) instead.
    this.fixtures.visible = factor > 0.6;
    // A cut wall should not shade the interior it is revealing.
    this.body.castShadow = factor > 0.5;
  }
}

function buildWallGeometry(
  length: number,
  height: number,
  thickness: number,
  openings: WallOpening[],
): THREE.ExtrudeGeometry {
  const half = length / 2;
  const shape = new THREE.Shape();

  // Openings that touch the floor (doors) can't be holes — a hole touching
  // the outline breaks triangulation — so they become notches in the outline.
  const doors = openings.filter((o) => o.bottom <= 0).sort((a, b) => a.x - b.x);
  const windows = openings.filter((o) => o.bottom > 0);

  shape.moveTo(-half, 0);
  for (const d of doors) {
    shape.lineTo(d.x - d.width / 2, 0);
    shape.lineTo(d.x - d.width / 2, d.top);
    shape.lineTo(d.x + d.width / 2, d.top);
    shape.lineTo(d.x + d.width / 2, 0);
  }
  shape.lineTo(half, 0);
  shape.lineTo(half, height);
  shape.lineTo(-half, height);
  shape.closePath();

  for (const w of windows) {
    const hole = new THREE.Path();
    hole.moveTo(w.x - w.width / 2, w.bottom);
    hole.lineTo(w.x + w.width / 2, w.bottom);
    hole.lineTo(w.x + w.width / 2, w.top);
    hole.lineTo(w.x - w.width / 2, w.top);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  // Extrusion goes from z=0 to z=thickness: center it on the wall line.
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}
