/**
 * Centralized configuration of the apartment.
 *
 * This is the single source of truth shared by the React UI and the Three.js
 * scene. React owns the state; the scene only *reads* it and applies the diff.
 */
export type KitchenLayout = "wall" | "island" | "none";
export type BedType = "classic" | "murphy";
export type FloorMaterial = "light-wood" | "dark-wood" | "concrete";
export type KitchenMaterial = "light-wood" | "dark-wood" | "white";
export type LightingMode = "day" | "night";

export interface ApartmentConfig {
  kitchenLayout: KitchenLayout;
  bedType: BedType;
  murphyBedOpen: boolean;
  wardrobeEnabled: boolean;
  partitionEnabled: boolean;
  sofaEnabled: boolean;
  coffeeTableEnabled: boolean;
  tvCabinetEnabled: boolean;
  floorLampEnabled: boolean;
  floorMaterial: FloorMaterial;
  kitchenMaterial: KitchenMaterial;
  wallsVisible: boolean;
  lightingMode: LightingMode;
}

export const DEFAULT_CONFIG: Readonly<ApartmentConfig> = Object.freeze({
  kitchenLayout: "wall",
  bedType: "classic",
  murphyBedOpen: true,
  wardrobeEnabled: true,
  partitionEnabled: true,
  sofaEnabled: true,
  coffeeTableEnabled: true,
  tvCabinetEnabled: true,
  floorLampEnabled: true,
  floorMaterial: "light-wood",
  kitchenMaterial: "white",
  wallsVisible: true,
  lightingMode: "day",
});
