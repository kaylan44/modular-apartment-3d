import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ApartmentConfig } from "@/types/apartment";
import { buildApartment, type Apartment } from "./ApartmentBuilder";
import { CameraController } from "./CameraController";
import { ConfigSync } from "./ConfigSync";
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

  private readonly sync: ConfigSync;
  private frameId = 0;
  private needsRender = true;
  private shadowsDirty = true;
  private disposed = false;
  /** Pixels at the bottom of the canvas covered by UI (mobile bottom sheet). */
  private bottomInset = 0;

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
    // The sun never moves, so its shadow map only changes when objects do.
    // Re-rendering it every frame (a full extra scene pass) would be wasted
    // while the user merely orbits the camera: we update it on demand.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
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
    this.sync = new ConfigSync(this.apartment, this.materials, this.lighting, this.tweens);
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
   * Push the React configuration into the scene. ConfigSync diffs it against
   * the previous one and touches only what changed.
   */
  applyConfig(next: ApartmentConfig): void {
    this.sync.apply(next);
    this.shadowsDirty = true;
    this.invalidate();
  }

  /** Last applied configuration (dev tooling / tests). */
  get config(): ApartmentConfig | null {
    return this.sync.current;
  }

  /**
   * Keep the apartment centered in the part of the canvas that is not
   * covered by UI. Three.js concept — `setViewOffset` renders a shifted
   * window of a larger virtual frame: here we slide the frame by half the
   * inset, which moves the image up, and lower `camera.zoom` so the
   * apartment fits the smaller visible area.
   */
  setBottomInset(px: number): void {
    if (Math.abs(px - this.bottomInset) < 0.5) return;
    this.bottomInset = px;
    this.handleResize();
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
    // Something in the scene moved (furniture tween, Murphy bed, walls…).
    const sceneChanged = animating || this.tweens.active;

    if (sceneChanged || cameraMoved || this.needsRender) {
      if (sceneChanged || this.shadowsDirty) this.renderer.shadowMap.needsUpdate = true;
      this.shadowsDirty = false;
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
    const camera = this.cameraController.camera;
    if (this.bottomInset > 0) {
      // Slide the image up so it is centered in the uncovered area, and
      // shrink it only if the apartment (≈ 0.6 × canvas width tall in the
      // default view) no longer fits that area's height.
      const inset = Math.min(this.bottomInset, h * 0.8);
      camera.zoom = Math.min(1, (h - inset) / (0.6 * w));
      camera.setViewOffset(w, h, 0, inset / 2, w, h);
    } else {
      camera.zoom = 1;
      camera.clearViewOffset();
    }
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
