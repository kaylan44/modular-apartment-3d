import * as THREE from "three";
import type { LightingMode } from "@/types/apartment";
import type { TweenManager } from "./animations/Tween";

interface LightingPreset {
  background: THREE.Color;
  skyColor: THREE.Color;
  groundColor: THREE.Color;
  hemiIntensity: number;
  sunColor: THREE.Color;
  sunIntensity: number;
  environment: number;
  /** Multiplier applied to every interior lamp (0 = off). */
  interior: number;
  exposure: number;
}

const C = (hex: string) => new THREE.Color(hex);

const PRESETS: Record<LightingMode, LightingPreset> = {
  day: {
    background: C("#ebe7e0"),
    skyColor: C("#fbf8f3"),
    groundColor: C("#ddd6cb"),
    hemiIntensity: 1.0,
    sunColor: C("#fff1de"),
    sunIntensity: 2.4,
    environment: 0.45,
    interior: 0,
    exposure: 1.0,
  },
  night: {
    background: C("#1a1f2b"),
    skyColor: C("#34446b"),
    groundColor: C("#16161c"),
    hemiIntensity: 0.3,
    sunColor: C("#a9bcff"), // moonlight
    sunIntensity: 0.35,
    environment: 0.06,
    interior: 1,
    exposure: 1.1,
  },
};

interface InteriorLight {
  light: THREE.PointLight | THREE.SpotLight;
  baseIntensity: number;
  /** Optional emissive material (lamp shade) that glows with the light. */
  emissive?: THREE.MeshStandardMaterial;
  /** A lamp whose furniture is hidden (e.g. kitchen disabled) stays dark. */
  enabled: boolean;
}

/**
 * All lights of the scene and the day ↔ night transition.
 *
 * Three.js concepts:
 *  - HemisphereLight: cheap ambient light with a sky color from above and a
 *    ground color from below — gives volume where a flat AmbientLight would
 *    look dull.
 *  - DirectionalLight: parallel rays (the sun). Its shadow is rendered with
 *    an orthographic camera; we fit that camera tightly around the apartment
 *    so the 2048² shadow map texels stay small (= crisp shadows).
 *  - Only the sun casts shadows. Point light shadows cost 6 extra renders
 *    each (one per cube face), so interior lamps don't cast any.
 */
export class LightingRig {
  readonly group = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  private readonly hemi: THREE.HemisphereLight;
  private readonly interior: InteriorLight[] = [];
  /** 0 = full day, 1 = full night. */
  private nightFactor = 0;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly renderer: THREE.WebGLRenderer,
    private readonly tweens: TweenManager,
  ) {
    this.group.name = "Lighting";

    this.hemi = new THREE.HemisphereLight();
    this.group.add(this.hemi);

    this.sun = new THREE.DirectionalLight();
    // Sun high in the front-left sky: it rakes through the bedroom window and
    // the sliding door, and furniture shadows fall towards the back walls.
    this.sun.position.set(-3.5, 9, 5.5);
    this.sun.target.position.set(0, 0, 0);
    this.sun.castShadow = true;
    const shadow = this.sun.shadow;
    shadow.mapSize.set(2048, 2048);
    const cam = shadow.camera;
    cam.left = -7;
    cam.right = 7;
    cam.top = 7;
    cam.bottom = -7;
    cam.near = 1;
    cam.far = 25;
    shadow.radius = 3; // PCF softness
    shadow.bias = -0.0004;
    shadow.normalBias = 0.025; // prevents "shadow acne" stripes on surfaces
    this.group.add(this.sun, this.sun.target);

    this.apply(0);
  }

  /** Register a lamp that turns on at night (added with the furniture). */
  addInteriorLight(
    light: THREE.PointLight | THREE.SpotLight,
    emissive?: THREE.MeshStandardMaterial,
  ): void {
    this.interior.push({ light, baseIntensity: light.intensity, emissive, enabled: true });
    this.apply(this.nightFactor);
  }

  setInteriorLightEnabled(light: THREE.Light, enabled: boolean): void {
    const entry = this.interior.find((l) => l.light === light);
    if (!entry || entry.enabled === enabled) return;
    entry.enabled = enabled;
    this.apply(this.nightFactor);
  }

  setMode(mode: LightingMode, duration = 0.9): void {
    this.tweens.start("lighting", {
      from: this.nightFactor,
      to: mode === "night" ? 1 : 0,
      duration,
      onUpdate: (t) => this.apply(t),
    });
  }

  /** Blend the two presets. Every value is interpolated, nothing rebuilt. */
  private apply(t: number): void {
    this.nightFactor = t;
    const a = PRESETS.day;
    const b = PRESETS.night;
    const lerp = THREE.MathUtils.lerp;

    if (!(this.scene.background instanceof THREE.Color)) {
      this.scene.background = new THREE.Color();
    }
    this.scene.background.lerpColors(a.background, b.background, t);
    this.hemi.color.lerpColors(a.skyColor, b.skyColor, t);
    this.hemi.groundColor.lerpColors(a.groundColor, b.groundColor, t);
    this.hemi.intensity = lerp(a.hemiIntensity, b.hemiIntensity, t);
    this.sun.color.lerpColors(a.sunColor, b.sunColor, t);
    this.sun.intensity = lerp(a.sunIntensity, b.sunIntensity, t);
    this.scene.environmentIntensity = lerp(a.environment, b.environment, t);
    this.renderer.toneMappingExposure = lerp(a.exposure, b.exposure, t);

    const k = lerp(a.interior, b.interior, t);
    for (const { light, baseIntensity, emissive, enabled } of this.interior) {
      // Intensity only — never toggle `visible`: the number of lights is
      // baked into every shader, so changing it recompiles all materials
      // (a visible hitch mid-transition).
      light.intensity = enabled ? baseIntensity * k : 0;
      if (emissive) emissive.emissiveIntensity = k * 1.6;
    }
  }
}
