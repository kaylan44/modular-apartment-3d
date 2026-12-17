import * as THREE from "three";
import type { FloorMaterial, KitchenMaterial } from "@/types/apartment";

/**
 * Low Poly Scandinavian palette. Every color used in the scene comes from here
 * so the whole apartment stays visually coherent.
 */
export const PALETTE = {
  offWhite: "#f2eee7",
  wall: "#f1efea",
  beige: "#e2d4bf",
  linen: "#ebe3d6",
  softGrey: "#b8b6b1",
  stone: "#cfccc5",
  mutedGreen: "#8b9a7d",
  sage: "#a7b29a",
  oak: "#d6b78b",
  oakDark: "#bf9c6e",
  walnut: "#6a4a34",
  charcoal: "#3a3c3e",
  steel: "#a9adb0",
  plinth: "#dcd8d1",
} as const;

/** Named, shared materials. One instance each, reused by every mesh. */
export type SharedMaterialName =
  | "wall"
  | "wallCap"
  | "plinth"
  | "oak"
  | "oakDark"
  | "walnut"
  | "frame"
  | "glass"
  | "fabricBeige"
  | "fabricLinen"
  | "fabricGreen"
  | "fabricGrey"
  | "metal"
  | "ceramic"
  | "plant"
  | "fabricWhite"
  | "lacquer"
  | "stone"
  | "tile"
  | "shadowGap"
  | "darkGlass"
  | "screen"
  | "terracotta"
  | "lampGlow";

interface FloorPreset {
  color: string;
  roughness: number;
  texture: () => THREE.Texture;
}

interface KitchenPreset {
  color: string;
  roughness: number;
}

const KITCHEN_PRESETS: Record<KitchenMaterial, KitchenPreset> = {
  "light-wood": { color: "#d8bb92", roughness: 0.7 },
  "dark-wood": { color: "#5f4332", roughness: 0.65 },
  white: { color: "#f3f1ec", roughness: 0.45 },
};

/**
 * Owns every material of the scene.
 *
 * Three.js concept — materials are GPU programs + uniforms. Creating one per
 * mesh multiplies shader compilations and draw-state changes. Sharing a single
 * material instance between many meshes is cheap, and mutating it (color,
 * roughness, map) instantly updates every mesh that uses it: this is how the
 * floor / kitchen finish switch works without rebuilding any geometry.
 */
export class MaterialLibrary {
  private readonly shared = new Map<SharedMaterialName, THREE.Material>();
  private readonly textures: THREE.Texture[] = [];
  private readonly floorPresets: Record<FloorMaterial, FloorPreset>;
  private readonly floorTextures = new Map<FloorMaterial, THREE.Texture>();

  /** The floor material is mutated in place when the user changes it. */
  readonly floor: THREE.MeshStandardMaterial;
  /** Fronts of every kitchen cabinet (both layouts share it). */
  readonly kitchenFinish: THREE.MeshStandardMaterial;

  constructor(private readonly maxAnisotropy = 4) {
    const std = (color: string, roughness = 0.8, metalness = 0) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });

    this.shared.set("wall", std(PALETTE.wall, 0.92));
    this.shared.set("wallCap", std(PALETTE.softGrey, 0.9));
    this.shared.set("plinth", std(PALETTE.plinth, 0.95));
    this.shared.set("oak", std(PALETTE.oak, 0.7));
    this.shared.set("oakDark", std(PALETTE.oakDark, 0.7));
    this.shared.set("walnut", std(PALETTE.walnut, 0.65));
    this.shared.set("frame", std(PALETTE.charcoal, 0.55, 0.1));
    this.shared.set("fabricBeige", std(PALETTE.beige, 0.95));
    this.shared.set("fabricLinen", std(PALETTE.linen, 0.95));
    this.shared.set("fabricGreen", std(PALETTE.mutedGreen, 0.95));
    this.shared.set("fabricGrey", std(PALETTE.softGrey, 0.95));
    this.shared.set("metal", std(PALETTE.steel, 0.35, 0.6));
    this.shared.set("ceramic", std(PALETTE.offWhite, 0.3));
    this.shared.set("plant", std("#6f8a62", 0.85));
    this.shared.set("fabricWhite", std("#f6f4ef", 0.95));
    this.shared.set("lacquer", std("#f4f2ed", 0.5));
    this.shared.set("stone", std("#e4e0d8", 0.35));
    this.shared.set("tile", std("#e9e4da", 0.4));
    this.shared.set("shadowGap", std("#4a4946", 0.9));
    this.shared.set("darkGlass", std("#1f2224", 0.15, 0.2));
    this.shared.set("screen", std("#151718", 0.2, 0.3));
    this.shared.set("terracotta", std("#c9a58a", 0.85));
    // Lamp shades: emissive so they *glow* at night. The LightingRig drives
    // emissiveIntensity together with the matching point lights.
    const glow = std("#f7efe1", 0.9);
    glow.emissive.set("#ffc98a");
    glow.emissiveIntensity = 0;
    this.shared.set("lampGlow", glow);

    // Glass: a cheap transparent standard material. Physical transmission
    // would cost an extra render pass for very little visual gain here.
    // depthWrite=false avoids transparent panes hiding objects behind them.
    this.shared.set(
      "glass",
      new THREE.MeshStandardMaterial({
        color: "#cfe0e6",
        roughness: 0.05,
        metalness: 0,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );

    this.floorPresets = {
      "light-wood": {
        color: "#ffffff",
        roughness: 0.72,
        texture: () => createPlankTexture("#d8c3a3", "#c6ab86", 7),
      },
      "dark-wood": {
        color: "#ffffff",
        roughness: 0.62,
        texture: () => createPlankTexture("#6e4d37", "#57392a", 11),
      },
      concrete: {
        color: "#ffffff",
        roughness: 0.88,
        texture: () => createConcreteTexture("#c4c1ba"),
      },
    };

    this.floor = new THREE.MeshStandardMaterial({ roughness: 0.7 });
    this.kitchenFinish = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  }

  get<T extends THREE.Material = THREE.MeshStandardMaterial>(
    name: SharedMaterialName,
  ): T {
    const material = this.shared.get(name);
    if (!material) throw new Error(`Unknown material "${name}"`);
    return material as T;
  }

  /** Swap the floor finish. Textures are generated lazily, then cached. */
  setFloor(type: FloorMaterial): void {
    const preset = this.floorPresets[type];
    let texture = this.floorTextures.get(type);
    if (!texture) {
      texture = preset.texture();
      texture.anisotropy = this.maxAnisotropy;
      this.floorTextures.set(type, texture);
      this.textures.push(texture);
    }
    this.floor.map = texture;
    this.floor.color.set(preset.color);
    this.floor.roughness = preset.roughness;
    // Changing *which* texture is bound does not need a shader recompile,
    // but going from "no map" to "map" does: needsUpdate handles both.
    this.floor.needsUpdate = true;
  }

  setKitchenFinish(type: KitchenMaterial): void {
    const preset = KITCHEN_PRESETS[type];
    this.kitchenFinish.color.set(preset.color);
    this.kitchenFinish.roughness = preset.roughness;
  }

  dispose(): void {
    this.shared.forEach((m) => m.dispose());
    this.shared.clear();
    this.textures.forEach((t) => t.dispose());
    this.textures.length = 0;
    this.floorTextures.clear();
    this.floor.dispose();
    this.kitchenFinish.dispose();
  }
}

/* -------------------------------------------------------------------------- */
/* Procedural textures                                                         */
/* -------------------------------------------------------------------------- */

/** World size (meters) covered by one repetition of a floor texture. */
export const FLOOR_TEXTURE_SIZE = 2;

/** Deterministic pseudo-random generator so textures look the same each load. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finishCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  // Canvas colors are authored in sRGB; tell Three.js so lighting math
  // happens in linear space and output is converted back correctly.
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Subtle wood planks: 10 rows of 20 cm planks over 2 m, staggered joints and
 * a light tone variation per plank. Deliberately soft — the low-poly style
 * calls for suggestion, not photo-realism.
 */
function createPlankTexture(
  base: string,
  alt: string,
  seed: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seeded(seed);
  const rows = 10;
  const rowH = size / rows;
  const baseColor = new THREE.Color(base);
  const altColor = new THREE.Color(alt);
  const tmp = new THREE.Color();

  for (let r = 0; r < rows; r++) {
    let x = -rand() * size * 0.5;
    while (x < size) {
      const len = size * (0.45 + rand() * 0.5);
      tmp.copy(baseColor).lerp(altColor, rand() * 0.55);
      ctx.fillStyle = `#${tmp.getHexString()}`;
      ctx.fillRect(x, r * rowH, len, rowH);

      // A few faint grain streaks.
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = "#000";
      for (let g = 0; g < 4; g++) {
        const gy = r * rowH + rand() * rowH;
        ctx.fillRect(x, gy, len, 1 + rand() * 2);
      }
      ctx.globalAlpha = 1;

      // Joint at the end of the plank.
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(x + len - 2, r * rowH, 2, rowH);
      x += len;
    }
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, r * rowH, size, 2);
  }
  return finishCanvasTexture(canvas);
}

/** Polished concrete: soft mottling + fine speckles + large slab joints. */
function createConcreteTexture(base: string): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seeded(3);

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 60 + rand() * 160;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.1)";
    ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }
  // One slab joint per texture repeat (= every 2 m).
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(0, 0, size, 2);
  ctx.fillRect(0, 0, 2, size);
  return finishCanvasTexture(canvas);
}
