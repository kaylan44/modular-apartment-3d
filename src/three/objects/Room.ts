import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { APARTMENT, OPENINGS } from "../layout";
import { FLOOR_TEXTURE_SIZE, type MaterialLibrary } from "../materials/materials";
import type { TweenManager } from "../animations/Tween";
import { Wall } from "./Wall";

const { minX, maxX, minZ, maxZ, height, wallThickness: T } = APARTMENT;

/**
 * The shell of the apartment: architectural plinth, floor and walls.
 *
 * Fixed "dollhouse" setup, chosen for a stable presentation:
 *  - back wall and bedroom (left) wall stand at full height; the global
 *    "Hide walls" toggle lowers them;
 *  - front wall and TV (right) wall are permanent low curbs that never rise,
 *    so the interior stays visible from every angle without walls popping
 *    up and down while orbiting.
 */
export class Room {
  readonly group = new THREE.Group();
  /** Walls that follow the "walls visible" option. */
  readonly standingWalls: Wall[];
  /** Walls that are always cut down to a curb. */
  readonly curbWalls: Wall[];

  constructor(
    geo: GeometryFactory,
    mats: MaterialLibrary,
    private readonly tweens: TweenManager,
  ) {
    this.group.name = "Room";
    this.group.add(createFloor(geo, mats));

    const V = (x: number, z: number) => new THREE.Vector2(x, z);
    // Center lines, walked around the apartment so local +z faces inside.
    const back = minZ - T / 2;
    const front = maxZ + T / 2;
    const left = minX - T / 2;
    const right = maxX + T / 2;
    const common = { height, thickness: T };

    this.standingWalls = [
      new Wall({ name: "BackWall", from: V(minX - T, back), to: V(maxX + T, back), ...common }, geo, mats),
      new Wall(
        { name: "LeftWall", from: V(left, maxZ), to: V(left, minZ), openings: [OPENINGS.bedroomWindow], ...common },
        geo,
        mats,
      ),
    ];
    this.curbWalls = [
      new Wall({ name: "RightWall", from: V(right, minZ), to: V(right, maxZ), ...common }, geo, mats),
      new Wall({ name: "FrontWall", from: V(maxX + T, front), to: V(minX - T, front), ...common }, geo, mats),
    ];
    for (const wall of this.curbWalls) wall.setHeight(0);

    const wallsGroup = new THREE.Group();
    wallsGroup.name = "Walls";
    for (const wall of [...this.standingWalls, ...this.curbWalls]) wallsGroup.add(wall.group);
    this.group.add(wallsGroup);
  }

  /** Raise (true) or lower (false) the back and bedroom walls. */
  setWallsVisible(visible: boolean, animate: boolean): void {
    for (const wall of this.standingWalls) {
      this.tweens.start(`wall:${wall.group.name}`, {
        from: wall.height,
        to: visible ? 1 : 0,
        duration: animate ? 0.45 : 0,
        onUpdate: (v) => wall.setHeight(v),
      });
    }
  }
}

function createFloor(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = "Floor";

  // Architectural-model plinth the apartment sits on.
  const margin = 0.35;
  const plinthH = 0.3;
  addMesh(
    group,
    geo.roundedBox(APARTMENT.width + 2 * (T + margin), plinthH, APARTMENT.depth + 2 * (T + margin), 0.04, 2),
    mats.get("plinth"),
    0,
    -plinthH / 2 - 0.002,
    0,
    { name: "Plinth" },
  );

  // Floor finish: a plane whose UVs are expressed in world meters / texture
  // size, so planks keep their real 20 cm width whatever the floor size.
  const floorGeo = geo.track(new THREE.PlaneGeometry(APARTMENT.width + 2 * T, APARTMENT.depth + 2 * T));
  const uv = floorGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(
      i,
      (uv.getX(i) * (APARTMENT.width + 2 * T)) / FLOOR_TEXTURE_SIZE,
      (uv.getY(i) * (APARTMENT.depth + 2 * T)) / FLOOR_TEXTURE_SIZE,
    );
  }
  const floor = new THREE.Mesh(floorGeo, mats.floor);
  floor.name = "FloorFinish";
  floor.rotation.x = -Math.PI / 2; // PlaneGeometry is vertical (XY) by default
  floor.receiveShadow = true;
  group.add(floor);

  return group;
}
