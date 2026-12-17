import {
  Ban,
  BedDouble,
  CookingPot,
  PanelsTopLeft,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import type {
  BedType,
  FloorMaterial,
  KitchenLayout,
  KitchenMaterial,
} from "@/types/apartment";

/**
 * Data that drives the configuration panel. Keeping labels, icons and
 * swatch colors here keeps the components generic and the panel easy to
 * extend (a new option = one more entry).
 */
export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  hint: string;
  icon: LucideIcon;
}

export interface SwatchOption<T extends string> {
  value: T;
  label: string;
  /** CSS background for the swatch. */
  swatch: string;
}

export const KITCHEN_LAYOUTS: ChoiceOption<KitchenLayout>[] = [
  { value: "wall", label: "Wall-mounted", hint: "Linear run", icon: CookingPot },
  { value: "island", label: "Island", hint: "Central island", icon: UtensilsCrossed },
  { value: "none", label: "None", hint: "No kitchen", icon: Ban },
];

export const BED_TYPES: ChoiceOption<BedType>[] = [
  { value: "classic", label: "Classic bed", hint: "160 × 200", icon: BedDouble },
  { value: "murphy", label: "Murphy bed", hint: "Folds away", icon: PanelsTopLeft },
];

// Swatches mirror the 3D materials (see three/materials/materials.ts).
const plank = (a: string, b: string) =>
  `repeating-linear-gradient(90deg, ${a} 0 9px, ${b} 9px 10px, ${a} 10px 21px, ${b} 21px 22px)`;

export const FLOOR_MATERIALS: SwatchOption<FloorMaterial>[] = [
  { value: "light-wood", label: "Light oak", swatch: plank("#dcc6a4", "#c4a984") },
  { value: "dark-wood", label: "Dark wood", swatch: plank("#6e4d37", "#553a29") },
  {
    value: "concrete",
    label: "Concrete",
    swatch: "radial-gradient(circle at 30% 30%, #d2cfc8, #b9b6ae 70%)",
  },
];

export const KITCHEN_MATERIALS: SwatchOption<KitchenMaterial>[] = [
  { value: "light-wood", label: "Light wood", swatch: plank("#d8bb92", "#c7a77c") },
  { value: "dark-wood", label: "Dark wood", swatch: plank("#5f4332", "#4b3427") },
  { value: "white", label: "White", swatch: "linear-gradient(135deg, #ffffff, #ebe8e2)" },
];
