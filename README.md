# Modular Apartment — Interactive 3D Configurator

Customize a 40 m² Scandinavian apartment in real time, right in the browser.
Every wall, cabinet and cushion is built **programmatically with native
Three.js** — no imported 3D models, no React Three Fiber.

![Modular Apartment — default view](docs/screenshots/hero.png)

## Features

- **Kitchen layouts** — wall-mounted run, central island with bar stools, or no kitchen
- **Bedroom** — classic double bed or a **Murphy bed** that really folds on its hinge
- **Furniture toggles** — wardrobe, oak-slat partition, sofa, coffee table, TV cabinet, floor lamp
- **Materials** — floor (light oak, dark wood, concrete) and kitchen finish (light wood, dark wood, white)
- **View controls** — orbit / zoom / pan, animated camera reset, hide walls, day ↔ night
- **Dollhouse view** — the back and bedroom walls stand, the front and TV walls are low curbs, so the interior is visible from every angle
- **Responsive** — sidebar on desktop, collapsible bottom sheet with touch controls on mobile

## Screenshots

| Night mode, island kitchen, Murphy bed | Walls hidden, concrete floor, dark wood kitchen |
| :---: | :---: |
| ![Night mode with island kitchen](docs/screenshots/night-island.png) | ![Walls hidden](docs/screenshots/walls-hidden.png) |

### The Murphy bed mechanism

The bed swings around a real pivot, and its foot board unfolds at the end of the motion.

| Open | Moving | Folded |
| :---: | :---: | :---: |
| ![Murphy bed open](docs/screenshots/murphy-open.png) | ![Murphy bed moving](docs/screenshots/murphy-moving.png) | ![Murphy bed folded](docs/screenshots/murphy-folded.png) |

### Mobile

| Viewport | Configuration sheet |
| :---: | :---: |
| <img src="docs/screenshots/mobile.png" width="280" alt="Mobile viewport"> | <img src="docs/screenshots/mobile-panel.png" width="280" alt="Mobile configuration sheet"> |

## Tech stack

Next.js (App Router) · React · TypeScript · Three.js (native) · Tailwind CSS · Lucide icons

## Getting started

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

## Architecture

React owns the configuration state; the Three.js world is a plain TypeScript
class that knows nothing about React. The only bridge is
`ApartmentScene.applyConfig(config)`.

```text
src/
  app/                      Next.js entry (page, layout)
  components/
    configurator/           Sidebar, option cards, viewport toolbar, layout
    three/ThreeViewport.tsx Mounts / disposes the scene, pushes config changes
  hooks/useApartmentConfig  Centralized config state
  types/apartment.ts        ApartmentConfig + defaults
  three/
    ApartmentScene.ts       Renderer, render loop, resize, disposal
    ConfigSync.ts           Diffs configs → updates only what changed
    ApartmentBuilder.ts     Assembles the scene graph
    CameraController.ts     OrbitControls, limits, animated reset
    LightingRig.ts          Hemisphere + sun + night lamps, day/night blend
    layout.ts               Every dimension of the apartment, in meters
    objects/                Room, walls, openings, partition, kitchen, rooms
    furniture/              Beds, wardrobe, sofa, tables, lamps
    materials/              Shared material library + procedural textures
    animations/             Tween engine, Murphy bed, visibility transitions
```

### Three.js techniques worth a look

- **Walls with real openings** — each wall's elevation is a 2D `Shape` with holes, extruded to the wall thickness (`objects/Wall.ts`).
- **Pivot groups** — the Murphy bed sits in a group whose origin is the hinge, so rotating the group swings the bed around it (`furniture/MurphyBed.ts`).
- **Shared geometries and materials** — identical parts reuse one GPU buffer; changing a finish mutates one shared material instead of rebuilding meshes (`geometry.ts`, `materials/materials.ts`).
- **On-demand rendering** — a frame is drawn only when the camera moves, an animation runs or the config changes; the sun's shadow map is re-rendered only when objects move, not when the camera orbits.
- **No shader recompiles at runtime** — night lamps are dimmed to zero, never hidden, because the light count is compiled into every shader.
- **Clean teardown** — geometries, materials, textures, listeners and the WebGL context are released on unmount.

## Project status

- [x] Phase 1 — 3D foundation (scene, camera, lighting, shell)
- [x] Phase 2 — Furniture
- [x] Phase 3 — Interactions (config → scene sync, animations)
- [x] Phase 4 — User interface
- [x] Phase 5 — Polish and optimization
