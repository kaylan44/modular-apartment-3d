import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import type { MaterialLibrary } from "../materials/materials";

export interface Lamp {
  group: THREE.Group;
  /** Warm point light at the bulb. Lives in the lighting group, not here. */
  light: THREE.PointLight;
}

/**
 * Night lights. The light object is returned separately so the scene can keep
 * it OUTSIDE any group that might get hidden: a hidden light changes the
 * light count, which recompiles every shader (see LightingRig).
 */
function warmLight(intensity: number, distance: number): THREE.PointLight {
  // Physically based units: intensity in candela, `decay = 2` is the real
  // inverse-square falloff; `distance` just cuts the influence for speed.
  const light = new THREE.PointLight("#ffc183", intensity, distance, 2);
  light.castShadow = false;
  return light;
}

export function createTableLamp(geo: GeometryFactory, mats: MaterialLibrary, x: number, y: number, z: number): Lamp {
  const group = new THREE.Group();
  group.name = "TableLamp";
  group.position.set(x, y, z);
  addMesh(group, geo.sphere(0.07, 10, 8), mats.get("ceramic"), 0, 0.06, 0);
  addMesh(group, geo.cylinder(0.008, 0.008, 0.18, 6), mats.get("frame"), 0, 0.18, 0, { castShadow: false });
  addMesh(group, geo.cylinder(0.08, 0.12, 0.16, 14), mats.get("lampGlow"), 0, 0.3, 0, { castShadow: false });
  const light = warmLight(1.6, 4);
  light.position.set(x, y + 0.28, z);
  return { group, light };
}

export function createFloorLamp(geo: GeometryFactory, mats: MaterialLibrary, x: number, z: number): Lamp {
  const group = new THREE.Group();
  group.name = "FloorLamp";
  group.position.set(x, 0, z);
  addMesh(group, geo.cylinder(0.15, 0.16, 0.025, 16), mats.get("frame"), 0, 0.0125, 0);
  addMesh(group, geo.cylinder(0.012, 0.012, 1.4, 6), mats.get("frame"), 0, 0.72, 0);
  addMesh(group, geo.cylinder(0.16, 0.22, 0.28, 16), mats.get("lampGlow"), 0, 1.5, 0, { castShadow: false });
  const light = warmLight(3.5, 6);
  light.position.set(x, 1.45, z);
  return { group, light };
}

/** Light for the kitchen worktop (under-cabinet LEDs + pendants). */
export function createKitchenLight(x: number, y: number, z: number): THREE.PointLight {
  const light = warmLight(3, 5);
  light.position.set(x, y, z);
  return light;
}
