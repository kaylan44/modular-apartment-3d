import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/**
 * Geometry factory + registry.
 *
 * Three.js concept — a BufferGeometry is vertex data uploaded to the GPU.
 * Two meshes with the same dimensions can share one geometry instance (the
 * mesh's position/rotation/scale is applied separately, per mesh). The cache
 * below deduplicates boxes by size, so e.g. 12 identical cabinet handles cost
 * one geometry upload.
 *
 * GPU resources are NOT garbage collected: every geometry created here is
 * tracked so `dispose()` can free them all when the viewport unmounts.
 */
export class GeometryFactory {
  private readonly cache = new Map<string, THREE.BufferGeometry>();
  private readonly owned = new Set<THREE.BufferGeometry>();

  private key(kind: string, values: number[]): string {
    return `${kind}:${values.map((v) => v.toFixed(4)).join(",")}`;
  }

  private cached<T extends THREE.BufferGeometry>(
    key: string,
    create: () => T,
  ): T {
    let geometry = this.cache.get(key) as T | undefined;
    if (!geometry) {
      geometry = create();
      this.cache.set(key, geometry);
      this.owned.add(geometry);
    }
    return geometry;
  }

  box(w: number, h: number, d: number): THREE.BufferGeometry {
    return this.cached(this.key("box", [w, h, d]), () => new THREE.BoxGeometry(w, h, d));
  }

  /**
   * Box with bevelled edges. Low segment count keeps the faceted low-poly
   * look while catching light on the edges — key to make furniture read as
   * "designed" rather than as placeholder cubes.
   */
  roundedBox(w: number, h: number, d: number, radius = 0.02, segments = 2) {
    return this.cached(
      this.key("rbox", [w, h, d, radius, segments]),
      () => new RoundedBoxGeometry(w, h, d, segments, radius),
    );
  }

  cylinder(rTop: number, rBottom: number, h: number, radial = 12) {
    return this.cached(
      this.key("cyl", [rTop, rBottom, h, radial]),
      () => new THREE.CylinderGeometry(rTop, rBottom, h, radial),
    );
  }

  sphere(r: number, w = 10, h = 8) {
    return this.cached(
      this.key("sph", [r, w, h]),
      () => new THREE.SphereGeometry(r, w, h),
    );
  }

  /** Classic low-poly blob (20 faces), used for plant foliage. */
  icosahedron(r: number, detail = 0) {
    return this.cached(
      this.key("ico", [r, detail]),
      () => new THREE.IcosahedronGeometry(r, detail),
    );
  }

  /** Register a one-off geometry (e.g. an extruded wall) for disposal. */
  track<T extends THREE.BufferGeometry>(geometry: T): T {
    this.owned.add(geometry);
    return geometry;
  }

  dispose(): void {
    this.owned.forEach((g) => g.dispose());
    this.owned.clear();
    this.cache.clear();
  }
}

export interface MeshOptions {
  castShadow?: boolean;
  receiveShadow?: boolean;
  name?: string;
}

/**
 * Create a mesh, place it (center position) and add it to a parent group.
 * Shadows default to on: most furniture both casts and receives.
 */
export function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  { castShadow = true, receiveShadow = true, name }: MeshOptions = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}
