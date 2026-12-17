import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import type { MaterialLibrary } from "../materials/materials";

/**
 * Mattress, duvet, pillows and a folded throw — shared by both beds so they
 * look like the same product in two configurations.
 *
 * Local frame: the bed's head is at z = 0 and its foot at z = length; the
 * mattress rests on y = baseY. Everything is parented to `parent`, so for the
 * Murphy bed the bedding rotates with the hinge automatically.
 */
export function addBedding(
  parent: THREE.Object3D,
  geo: GeometryFactory,
  mats: MaterialLibrary,
  width: number,
  length: number,
  baseY: number,
): void {
  const mattressH = 0.2;
  const top = baseY + mattressH;
  addMesh(parent, geo.roundedBox(width, mattressH, length, 0.05, 2), mats.get("fabricWhite"), 0, baseY + mattressH / 2, length / 2);

  // Duvet: covers the lower 2/3 and drapes a little over the sides.
  const duvetL = length * 0.68;
  addMesh(parent, geo.roundedBox(width + 0.06, 0.07, duvetL, 0.03, 2), mats.get("fabricLinen"), 0, top + 0.01, length - duvetL / 2 + 0.02);
  // Folded throw across the foot, in the accent green.
  addMesh(parent, geo.roundedBox(width + 0.08, 0.05, 0.42, 0.02, 2), mats.get("fabricGreen"), 0, top + 0.06, length - 0.32);

  // Two pillows, slightly tilted against the headboard.
  const pillowW = width / 2 - 0.08;
  for (const side of [-1, 1]) {
    const pillow = addMesh(parent, geo.roundedBox(pillowW, 0.13, 0.42, 0.06, 3), mats.get("fabricWhite"), side * (width / 4), top + 0.08, 0.28);
    pillow.rotation.x = -0.18;
  }
}
