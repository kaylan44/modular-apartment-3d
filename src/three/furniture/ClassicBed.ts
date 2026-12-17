import * as THREE from "three";
import { addMesh, type GeometryFactory } from "../geometry";
import { BED } from "../layout";
import type { MaterialLibrary } from "../materials/materials";
import { addBedding } from "./bedding";

/**
 * Classic double bed: oak frame on tapered legs, upholstered headboard,
 * 160 × 200 mattress and bedding. Head against the back wall.
 */
export function createClassicBed(geo: GeometryFactory, mats: MaterialLibrary): THREE.Group {
  const bed = new THREE.Group();
  bed.name = "ClassicBed";
  bed.position.set(BED.x, 0, BED.headZ);

  const frameW = BED.width + 0.1;
  const headboardT = 0.08;
  const frameL = BED.length + 0.06;
  const oak = mats.get("oak");

  // Upholstered headboard with an oak cap.
  addMesh(bed, geo.roundedBox(frameW, 0.95, headboardT, 0.03, 2), mats.get("fabricGrey"), 0, 0.475, headboardT / 2);
  addMesh(bed, geo.roundedBox(frameW + 0.02, 0.03, headboardT + 0.02, 0.01, 1), oak, 0, 0.965, headboardT / 2);

  // Frame: legs + side rails box.
  const frameZ = headboardT + frameL / 2;
  addMesh(bed, geo.roundedBox(frameW, 0.22, frameL, 0.02, 2), oak, 0, 0.12 + 0.11, frameZ);
  const legGeo = geo.cylinder(0.03, 0.022, 0.12, 8);
  for (const sx of [-1, 1]) {
    for (const z of [headboardT + 0.08, headboardT + frameL - 0.08]) {
      addMesh(bed, legGeo, oak, sx * (frameW / 2 - 0.08), 0.06, z);
    }
  }

  // Bedding sits in the frame (mattress sunk by 4 cm).
  const bedding = new THREE.Group();
  bedding.position.z = headboardT + 0.03;
  addBedding(bedding, geo, mats, BED.width, BED.length, 0.3);
  bed.add(bedding);
  return bed;
}
