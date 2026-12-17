import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { TweenManager } from "./animations/Tween";
import { ease } from "./animations/Tween";
import { APARTMENT } from "./layout";

/** Default three-quarter view: front-right, high enough to see both rooms. */
const HOME_POSITION = new THREE.Vector3(5.2, 8.6, 10.4);
const HOME_TARGET = new THREE.Vector3(0, 0.4, -0.3);
/** Radius (m) of the part of the apartment that must stay in frame. */
const FIT_RADIUS = 6.2;

/**
 * Perspective camera + OrbitControls, with limits that keep the camera in
 * sensible places, and an animated "reset view".
 *
 * Three.js concept — OrbitControls moves the *camera* around a `target`
 * point; the scene never moves. With damping enabled, `update()` must be
 * called every frame so the camera keeps gliding after the pointer is released.
 */
export class CameraController {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private readonly bounds = new THREE.Box3(
    new THREE.Vector3(APARTMENT.minX - 1, 0, APARTMENT.minZ - 1),
    new THREE.Vector3(APARTMENT.maxX + 1, 1.6, APARTMENT.maxZ + 1),
  );

  constructor(
    domElement: HTMLElement,
    private readonly tweens: TweenManager,
  ) {
    // A narrow-ish FOV (35°) flattens perspective like an architectural
    // render; wide angles make furniture look distorted at the edges.
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.copy(HOME_POSITION);

    const controls = new OrbitControls(this.camera, domElement);
    controls.target.copy(HOME_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4; // can't dive "inside" furniture
    controls.maxDistance = 32;
    controls.minPolarAngle = 0.15; // almost top-down allowed
    controls.maxPolarAngle = THREE.MathUtils.degToRad(80); // never below floor
    controls.screenSpacePanning = true;
    controls.panSpeed = 0.8;
    controls.rotateSpeed = 0.7;
    // Touch: one finger orbits, two fingers zoom + pan (OrbitControls default).
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.update();
    this.controls = controls;
  }

  /**
   * Advance damping; returns true when the camera moved this frame.
   * The target is clamped so panning can't lose the apartment off-screen.
   */
  update(): boolean {
    const moved = this.controls.update();
    const t = this.controls.target;
    if (!this.bounds.containsPoint(t)) {
      const before = t.clone();
      this.bounds.clampPoint(t, t);
      // Move the camera by the same amount to keep the orbit offset intact.
      this.camera.position.add(t.clone().sub(before));
    }
    return moved;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    // Portrait screens: a wider vertical FOV recovers some horizontal view.
    this.camera.fov = aspect < 1 ? 50 : 35;
    this.camera.updateProjectionMatrix();
  }

  /** Fly back to the default viewpoint. */
  reset(duration = 1.1): void {
    const fromPos = this.camera.position.clone();
    const fromTarget = this.controls.target.clone();
    const toPos = this.homePosition();
    this.tweens.start("camera", {
      from: 0,
      to: 1,
      duration,
      ease: ease.inOutCubic,
      onUpdate: (k) => {
        this.camera.position.lerpVectors(fromPos, toPos, k);
        this.controls.target.lerpVectors(fromTarget, HOME_TARGET, k);
      },
    });
  }

  /**
   * Default viewpoint, pushed back on narrow screens: we compute the distance
   * at which a sphere enclosing the apartment fits the *horizontal* field of
   * view, and use it when it exceeds the default distance.
   */
  private homePosition(): THREE.Vector3 {
    const offset = HOME_POSITION.clone().sub(HOME_TARGET);
    const vHalf = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * this.camera.aspect);
    const fitDistance = FIT_RADIUS / Math.sin(hHalf);
    const distance = Math.max(offset.length(), fitDistance);
    return HOME_TARGET.clone().add(offset.setLength(distance));
  }

  dispose(): void {
    this.controls.dispose();
  }
}
