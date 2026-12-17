import type * as THREE from "three";
import { ease, type TweenManager } from "./Tween";

/** Smallest scale used while hidden: an exact 0 makes the normal matrix singular. */
const MIN_SCALE = 0.001;

/**
 * Shows / hides furniture with a short "grow from the floor" animation
 * instead of popping.
 *
 * Only `scale.y` is animated. Every animated group has its origin at floor
 * level and is only rotated around Y, so its local Y is the world vertical:
 * the object rises out of the floor and sinks back into it.
 *
 * At the end of a hide, `visible = false` takes the object out of rendering
 * and shadow passes entirely — a hidden piece costs nothing.
 */
export class VisibilityAnimator {
  constructor(private readonly tweens: TweenManager) {}

  set(object: THREE.Object3D, visible: boolean, animate: boolean): void {
    const key = `visibility:${object.uuid}`;
    const current = object.visible ? object.scale.y : MIN_SCALE;
    const target = visible ? 1 : MIN_SCALE;
    if (visible) object.visible = true;
    if (current === target && object.visible === visible) return;

    this.tweens.start(key, {
      from: current,
      to: target,
      duration: animate ? (visible ? 0.5 : 0.3) : 0,
      ease: visible ? ease.outCubic : ease.inOutCubic,
      onUpdate: (s) => {
        object.scale.y = s;
      },
      onComplete: () => {
        if (!visible) object.visible = false;
      },
    });
  }
}
