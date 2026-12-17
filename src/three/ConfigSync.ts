import type * as THREE from "three";
import type { ApartmentConfig } from "@/types/apartment";
import type { Apartment } from "./ApartmentBuilder";
import type { LightingRig } from "./LightingRig";
import type { TweenManager } from "./animations/Tween";
import { VisibilityAnimator } from "./animations/VisibilityAnimator";
import type { MaterialLibrary } from "./materials/materials";

/**
 * The synchronization layer between React state and the 3D objects.
 *
 * React always sends the *whole* config; this class compares it with the
 * previous one and runs one small handler per changed key. That gives:
 *  - no full scene reconstruction, ever;
 *  - idempotence: sending the same config twice does nothing;
 *  - a natural "first apply" path: with no previous config every handler
 *    runs once, instantly (no animation on page load).
 *
 * Handlers only flip visibility flags, start tweens or mutate shared
 * materials — all O(1) operations.
 */
export class ConfigSync {
  private prev: ApartmentConfig | null = null;
  private readonly visibility: VisibilityAnimator;

  constructor(
    private readonly apartment: Apartment,
    private readonly materials: MaterialLibrary,
    private readonly lighting: LightingRig,
    private readonly tweens: TweenManager,
  ) {
    this.visibility = new VisibilityAnimator(tweens);
  }

  get current(): ApartmentConfig | null {
    return this.prev;
  }

  apply(next: ApartmentConfig): void {
    const prev = this.prev;
    const animate = prev !== null;
    const changed = (...keys: (keyof ApartmentConfig)[]) =>
      prev === null || keys.some((k) => prev[k] !== next[k]);
    const { kitchen, bedroom, livingRoom, lights } = this.apartment;
    const show = (object: THREE.Object3D, visible: boolean) =>
      this.visibility.set(object, visible, animate);

    /* Kitchen ---------------------------------------------------------- */
    if (changed("kitchenLayout")) {
      const layout = next.kitchenLayout;
      show(kitchen.common, layout !== "none");
      show(kitchen.wallLayout, layout === "wall");
      show(kitchen.islandLayout, layout === "island");
      this.lighting.setInteriorLightEnabled(lights.kitchenCounter, layout !== "none");
      this.lighting.setInteriorLightEnabled(lights.kitchenIsland, layout === "island");
    }

    /* Bedroom ---------------------------------------------------------- */
    if (changed("bedType")) {
      show(bedroom.classicBed, next.bedType === "classic");
      show(bedroom.murphyBed.group, next.bedType === "murphy");
    }
    if (changed("murphyBedOpen", "bedType")) {
      // Only animate the mechanism when the Murphy bed is on screen and was
      // already there; otherwise just pose it so it appears in the right state.
      const visibleBefore = prev?.bedType === "murphy";
      const animateBed = animate && visibleBefore && next.bedType === "murphy";
      bedroom.murphyAnimation.setOpen(next.murphyBedOpen, animateBed);
    }
    if (changed("wardrobeEnabled")) show(bedroom.wardrobe, next.wardrobeEnabled);
    if (changed("partitionEnabled")) show(this.apartment.partition.group, next.partitionEnabled);

    /* Living room ------------------------------------------------------ */
    if (changed("sofaEnabled")) show(livingRoom.sofa, next.sofaEnabled);
    if (changed("coffeeTableEnabled")) show(livingRoom.coffeeTable, next.coffeeTableEnabled);
    if (changed("tvCabinetEnabled")) show(livingRoom.tvCabinet, next.tvCabinetEnabled);
    if (changed("floorLampEnabled")) {
      show(this.apartment.decorations.floorLamp.group, next.floorLampEnabled);
      this.lighting.setInteriorLightEnabled(lights.floorLamp, next.floorLampEnabled);
    }

    /* Materials -------------------------------------------------------- */
    if (changed("floorMaterial")) this.materials.setFloor(next.floorMaterial);
    if (changed("kitchenMaterial")) this.materials.setKitchenFinish(next.kitchenMaterial);

    /* View ------------------------------------------------------------- */
    if (changed("lightingMode")) this.lighting.setMode(next.lightingMode, animate ? 0.9 : 0);
    if (changed("wallsVisible")) this.apartment.room.setWallsVisible(next.wallsVisible, animate);

    this.prev = { ...next };
  }
}
