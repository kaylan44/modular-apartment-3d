import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ApartmentConfig } from "@/types/apartment";
import { buildApartment, type Apartment } from "./ApartmentBuilder";
import { CameraController } from "./CameraController";
import { LightingRig } from "./LightingRig";
import { TweenManager } from "./animations/Tween";
import { GeometryFactory } from "./geometry";
import { MaterialLibrary } from "./materials/materials";

/**
 * Owns the whole Three.js world: renderer, scene, camera, lights, apartment
 * and the render loop. It knows nothing about React.
 *
 * React talks to it through three methods only:
 *   - `applyConfig(config)`  — sync the 3D objects with the UI state
 *   - `resetCamera()`        — UI toolbar action
 *   - `dispose()`            — free every GPU resource on unmount
 */
export class ApartmentScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly timer = new THREE.Timer();
  private readonly tweens = new TweenManager();
  private readonly geometries = new GeometryFactory();
  private readonly materials: MaterialLibrary;
  private readonly cameraController: CameraController;
  private readonly lighting: LightingRig;
  private readonly apartment: Apartment;
  private readonly envTexture: THREE.Texture;
  private readonly resizeObserver: ResizeObserver;
  private readonly shadowCatcher: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;

  private config: ApartmentConfig | null = null;
  private frameId = 0;
  private needsRender = true;
  private disposed = false;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    // Retina screens: cap at 2× — beyond that the cost grows (4× pixels at 2×)
    // for no visible gain.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Tone mapping compresses HDR lighting into displayable range. "Neutral"
    // keeps our soft palette true to its hex values (ACES shifts hues).
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    // Image-based lighting from a procedural "studio room": soft reflections
    // and fill light on every PBR material, without any external HDR file.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    roomEnv.dispose();
    pmrem.dispose();

    this.materials = new MaterialLibrary(
      Math.min(8, this.renderer.capabilities.getMaxAnisotropy()),
    );
    this.cameraController = new CameraController(this.renderer.domElement, this.tweens);
    this.cameraController.controls.addEventListener("change", this.invalidate);

    this.lighting = new LightingRig(this.scene, this.renderer, this.tweens);
    this.scene.add(this.lighting.group);

    this.apartment = buildApartment(this.geometries, this.materials, this.tweens);
    this.scene.add(this.apartment.root);
    for (const light of Object.values(this.apartment.lights)) {
      this.lighting.addInteriorLight(light, this.materials.get<THREE.MeshStandardMaterial>("lampGlow"));
    }
    // Phase 2: default furniture state. Phase 3 drives these from the config.
    this.apartment.kitchen.setLayout("wall");
    this.lighting.setInteriorLightEnabled(this.apartment.lights.kitchenIsland, false);
    this.shadowCatcher = createShadowCatcher(this.geometries);
    this.scene.add(this.shadowCatcher);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);
    this.handleResize();
    this.cameraController.reset(0);

    this.timer.connect(document); // pauses delta accumulation in hidden tabs
    this.frameId = requestAnimationFrame(this.loop);
  }

  /**
   * Diff the incoming config against the previous one and touch only what
   * changed. Called by React whenever the configuration state changes.
   */
  applyConfig(next: ApartmentConfig): void {
    const prev = this.config;
    const first = prev === null;
    const changed = <K extends keyof ApartmentConfig>(key: K) =>
      first || prev[key] !== next[key];

    if (changed("floorMaterial")) this.materials.setFloor(next.floorMaterial);
    if (changed("kitchenMaterial")) this.materials.setKitchenFinish(next.kitchenMaterial);
    if (changed("lightingMode")) this.lighting.setMode(next.lightingMode, first ? 0 : 0.9);
    if (changed("wallsVisible")) {
      this.apartment.room.setWallsVisible(next.wallsVisible);
      const partition = this.apartment.partition;
      this.tweens.start("partition", {
        from: partition.height,
        to: next.wallsVisible ? 1 : 0,
        duration: first ? 0 : 0.45,
        onUpdate: (v) => partition.setHeight(v),
      });
    }

    this.config = { ...next };
    this.invalidate();
  }

  resetCamera(): void {
    this.cameraController.reset();
    this.invalidate();
  }

  /** Request a frame. Arrow function so it can be used as an event listener. */
  private readonly invalidate = () => {
    this.needsRender = true;
  };

  /**
   * Render loop. requestAnimationFrame runs ~60×/s, but we only *render* when
   * something changed (camera moved, tween running, config updated). An idle
   * configurator then costs almost nothing — laptop fans stay quiet.
   */
  private readonly loop = (timestamp: number) => {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.loop);

    this.timer.update(timestamp);
    // Clamp delta: after a long pause, tweens shouldn't jump to the end.
    const delta = Math.min(this.timer.getDelta(), 0.1);

    const animating = this.tweens.active;
    this.tweens.update(delta);
    const cameraMoved = this.cameraController.update();
    this.apartment.room.update(this.cameraController.camera);

    if (animating || cameraMoved || this.tweens.active || this.needsRender) {
      this.needsRender = false;
      this.renderer.render(this.scene, this.cameraController.camera);
    }
  };

  private readonly handleResize = () => {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (w === 0 || h === 0) return;
    // `false`: don't let Three.js write inline CSS size — CSS controls layout,
    // we only resize the drawing buffer to match.
    this.renderer.setSize(w, h, false);
    this.cameraController.setAspect(w / h);
    // Render synchronously: otherwise the stretched old frame flashes.
    this.renderer.render(this.scene, this.cameraController.camera);
  };

  /** Free GPU memory and detach listeners. Safe to call twice. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.timer.dispose();
    this.tweens.clear();
    this.cameraController.controls.removeEventListener("change", this.invalidate);
    this.cameraController.dispose();
    this.geometries.dispose();
    this.materials.dispose();
    this.shadowCatcher.material.dispose();
    this.envTexture.dispose();
    this.lighting.sun.shadow.map?.dispose();
    this.renderer.dispose();
    // Explicitly lose the context: browsers cap live WebGL contexts (~16) and
    // React StrictMode / hot reloads would otherwise leak them.
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

/**
 * Large invisible ground that only shows shadows, so the plinth sits on a
 * soft drop shadow instead of floating in a void.
 */
function createShadowCatcher(geo: GeometryFactory) {
  const material = new THREE.ShadowMaterial({ opacity: 0.14 });
  const mesh = new THREE.Mesh(geo.track(new THREE.PlaneGeometry(40, 40)), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.305;
  mesh.receiveShadow = true;
  mesh.name = "ShadowCatcher";
  return mesh;
}
