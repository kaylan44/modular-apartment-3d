# Project: Modular Apartment -- Interactive 3D Configurator

## 1. Project vision

I want to build a polished, interactive 3D apartment configurator as a
professional portfolio project.

The application will allow users to customize a modern 40 m² apartment
in real time.

Users will be able to change furniture configurations, enable or disable
certain elements, and see the modifications immediately in an
interactive 3D environment.

The main purpose is twofold:

1.  Build an impressive portfolio project demonstrating frontend
    development, 3D rendering and interactive user interfaces.
2.  Learn Three.js in depth by building the entire 3D environment
    programmatically.

**Important: I want to use native Three.js, NOT React Three Fiber.**

All 3D objects must be created programmatically using Three.js
geometries, materials, groups and meshes. Do not rely on pre-existing
apartment models or external 3D assets.

The final result should look like a small architectural visualization
product rather than a basic Three.js experiment.

------------------------------------------------------------------------

## 2. Technical stack

Use:

-   Next.js (App Router)
-   React
-   TypeScript
-   Three.js (native)
-   Tailwind CSS
-   Lucide icons

Use GSAP or native Three.js animations where appropriate.

Before starting:

1.  Inspect the existing repository.
2.  Understand its current architecture and dependencies.
3.  Preserve existing project conventions.
4.  Identify any dependencies that need to be installed.
5.  Propose a clear implementation architecture.

Do not unnecessarily modify existing project configuration.

------------------------------------------------------------------------

## 3. Apartment specifications

The apartment represents a modern 40 m² one-bedroom apartment.

### Overall dimensions

-   Width: 8 meters.
-   Depth: 5 meters.
-   Total area: 40 m².
-   Ceiling height: approximately 2.6 meters.

### Layout

The apartment must contain two main areas:

**A. Bedroom -- 14 m²**

Located at the back of the apartment.

Features:

-   Double bed or foldable Murphy bed.
-   Integrated wardrobe.
-   Bedside table.
-   Window.
-   Partial partition separating it from the living room.

**B. Living room + kitchen -- 26 m²**

Located at the front of the apartment.

Features:

-   Sofa.
-   Coffee table.
-   TV cabinet.
-   Open kitchen.
-   Large window or sliding glass door.

There is NO bathroom in this project.

### Architectural layout

The bedroom is located behind the living area.

A partial partition separates the two spaces, but the apartment must
retain an open and spacious feeling.

The partition should not completely close off the bedroom.

Pay particular attention to:

-   Realistic proportions.
-   Furniture dimensions.
-   Natural circulation paths.
-   Consistent room positioning.
-   Avoiding collisions between furniture and walls.

Create a coherent apartment layout before adding decorative elements.

------------------------------------------------------------------------

## 4. Visual identity and artistic direction

The visual style must be **Low Poly Scandinavian**.

Inspiration:

-   Scandinavian interior design.
-   Minimalist architectural visualization.
-   Stylized low-poly 3D environments.
-   Modern cozy apartments.

### Color palette

Use:

-   Light oak wood.
-   Warm beige.
-   Off-white.
-   Soft grey.
-   Muted green.
-   Natural wood tones.

Avoid:

-   Excessive colors.
-   Overly realistic textures.
-   Excessive decorative objects.
-   Cartoonish proportions.

### Modeling style

The entire apartment must be built with Three.js primitives.

Use:

-   BoxGeometry.
-   CylinderGeometry.
-   SphereGeometry.
-   PlaneGeometry.
-   ExtrudeGeometry when useful.
-   Custom geometries when necessary.

Use low-poly geometry with controlled segmentation.

Furniture should look intentionally designed rather than like basic
geometric placeholders.

For example:

-   A sofa should have a seat, backrest, armrests and cushions.
-   A bed should have a frame, mattress, pillows and bedding.
-   A kitchen should have cabinets, countertop, sink and appliances.
-   A wardrobe should have doors and visible details.

Keep the geometry relatively simple while maintaining a polished visual
result.

------------------------------------------------------------------------

## 5. 3D scene architecture

Build the scene using independent Three.js groups.

Suggested structure:

-   Apartment
    -   Floor
    -   Bedroom
        -   Walls
        -   Bed
        -   Wardrobe
        -   Bedside table
        -   Window
    -   LivingRoom
        -   Sofa
        -   Coffee table
        -   TV cabinet
    -   Kitchen
        -   Cabinets
        -   Countertop
        -   Sink
        -   Cooktop
        -   Appliances
    -   Partition
    -   Decorations
    -   Lighting

Each furniture element should be independently configurable.

Use THREE.Group to organize related objects.

The apartment should be modular and easy to extend.

Do not put the entire scene inside a single React component.

------------------------------------------------------------------------

## 6. Main configuration features

Create a configuration panel on the right side of the screen.

All options must update the 3D scene immediately.

### A. Kitchen

Three possible configurations:

1.  Wall-mounted kitchen.
2.  Central kitchen island.
3.  Kitchen disabled.

The kitchen layouts are mutually exclusive.

When disabled, all kitchen-related objects should disappear.

The wall-mounted kitchen should include:

-   Base cabinets.
-   Wall cabinets.
-   Countertop.
-   Sink.
-   Cooktop.
-   Basic appliances.

The central island should have realistic dimensions and be positioned
intelligently without blocking circulation.

### B. Bedroom

Two mutually exclusive bed configurations:

1.  Classic double bed.
2.  Foldable wall-mounted bed (Murphy bed).

#### Classic bed

Display:

-   Bed frame.
-   Mattress.
-   Pillows.
-   Bedding.

#### Murphy bed

Create an actual foldable bed mechanism.

It must have two states:

-   Open: horizontal sleeping position.
-   Closed: folded vertically against the wall.

IMPORTANT:

The bed must physically rotate around a hinge using a Three.js Group or
pivot object.

Implement a smooth animation between the two states.

Do not simply hide the bed and display another object.

The animation should be visually convincing and preserve the bed's
position and orientation.

### C. Wardrobe

Add a simple on/off option for the integrated wardrobe.

### D. Living room

Add configuration options for:

-   Sofa enabled / disabled.
-   Coffee table enabled / disabled.
-   TV cabinet enabled / disabled.

Furniture should remain correctly positioned regardless of the kitchen
configuration.

### E. Materials

Allow the user to modify the floor material:

-   Light oak.
-   Dark wood.
-   Concrete.

Allow the kitchen finish to change:

-   Light wood.
-   Dark wood.
-   White.

Material changes must happen without reconstructing the entire scene.

------------------------------------------------------------------------

## 7. Camera and navigation

The 3D viewport is the main element of the application.

Use Three.js OrbitControls.

The user must be able to:

-   Rotate around the apartment freely.
-   Zoom in and out.
-   Pan.
-   Inspect the interior from different angles.

Set a default three-quarter isometric perspective.

The initial camera position must clearly show both the bedroom and the
living area.

Configure appropriate min/max zoom distances and polar angles to prevent
the camera from going underneath the floor or too far inside the
apartment.

### View controls

Add a small toolbar containing:

-   Reset camera.
-   Hide walls / Show walls.
-   Day / Night mode.

The camera must remain interactive at all times.

### Wall visibility

Implement a global wall visibility toggle.

When walls are hidden, the apartment should remain fully visible from
above.

Prefer controlled visibility or opacity changes over destroying and
recreating objects.

------------------------------------------------------------------------

## 8. Lighting

Lighting is particularly important for the final visual quality.

Implement:

-   Ambient or hemisphere lighting.
-   Directional light simulating sunlight.
-   Soft shadows.
-   Appropriate material roughness.

Create two lighting presets:

### Day mode

-   Bright natural lighting.
-   Warm sunlight.
-   Clear shadows.

### Night mode

-   Darker ambient environment.
-   Warm artificial lighting.
-   Cozy interior atmosphere.

Use efficient shadow settings and avoid unnecessary performance costs.

------------------------------------------------------------------------

## 9. User interface

Create a premium, minimalistic configurator interface.

### Layout

Desktop:

-   Main 3D viewport: approximately 75% of the available width.
-   Configuration sidebar: approximately 25%.

The 3D apartment must be the visual centerpiece.

### Configuration sidebar

Organize controls into sections:

**Kitchen**

-   Wall-mounted.
-   Central island.
-   Disabled.

**Bedroom**

-   Classic bed.
-   Murphy bed.
-   Open / close Murphy bed.
-   Wardrobe on / off.

**Living room**

-   Sofa on / off.
-   Coffee table on / off.
-   TV cabinet on / off.

**Materials**

-   Floor.
-   Kitchen finish.

Use attractive option cards, clear labels and appropriate icons.

Avoid generic-looking form controls.

Selected options should be visually identifiable.

### Additional interface elements

Include:

-   Application title: "MODULAR APARTMENT".
-   Apartment area: "40 m²".
-   Reset configuration button.
-   Camera toolbar.
-   Day / Night toggle.
-   Hide walls toggle.

The interface language must be English.

------------------------------------------------------------------------

## 10. State management

Create a centralized TypeScript configuration state.

Suggested interface:

``` ts
interface ApartmentConfig {
  kitchenLayout: 'wall' | 'island' | 'none';
  bedType: 'classic' | 'murphy';
  murphyBedOpen: boolean;
  wardrobeEnabled: boolean;
  sofaEnabled: boolean;
  coffeeTableEnabled: boolean;
  tvCabinetEnabled: boolean;
  floorMaterial: 'light-wood' | 'dark-wood' | 'concrete';
  kitchenMaterial: 'light-wood' | 'dark-wood' | 'white';
  wallsVisible: boolean;
  lightingMode: 'day' | 'night';
}
```

Use sensible default values.

The 3D scene must react to configuration changes without unnecessary
full scene reconstruction.

Separate React UI state from Three.js scene management.

Provide a clean synchronization mechanism between the React
configuration state and the 3D objects.

------------------------------------------------------------------------

## 11. Technical architecture

Organize the project into reusable modules.

Suggested structure:

``` text
src/
  app/
    page.tsx
    layout.tsx

  components/
    configurator/
      ConfiguratorLayout.tsx
      ConfigurationPanel.tsx
      ViewportToolbar.tsx
      OptionCard.tsx

    three/
      ThreeViewport.tsx

  three/
    ApartmentScene.ts
    CameraController.ts
    ApartmentBuilder.ts

    objects/
      Room.ts
      Bedroom.ts
      LivingRoom.ts
      Kitchen.ts
      Partition.ts

    furniture/
      ClassicBed.ts
      MurphyBed.ts
      Wardrobe.ts
      Sofa.ts
      CoffeeTable.ts
      TVCabinet.ts

    materials/
      materials.ts

    animations/
      MurphyBedAnimation.ts

  hooks/
    useApartmentConfig.ts

  types/
    apartment.ts
```

Adapt this structure to the existing repository if necessary.

------------------------------------------------------------------------

## 12. Three.js best practices

I specifically want to learn Three.js through this project.

Please follow good engineering practices:

-   Separate scene creation from rendering.
-   Use reusable geometry and material factories.
-   Organize objects with THREE.Group.
-   Avoid unnecessary geometry creation.
-   Reuse materials when possible.
-   Manage object references correctly.
-   Dispose of geometries, materials and textures when necessary.
-   Clean up event listeners.
-   Properly stop animation loops on component unmount.
-   Handle window resizing.
-   Avoid memory leaks.
-   Use requestAnimationFrame appropriately.
-   Avoid unnecessary React re-renders.

Use TypeScript types consistently.

Add short comments explaining important Three.js concepts and
non-obvious implementation decisions.

Do not overengineer the architecture.

------------------------------------------------------------------------

## 13. Responsive design

Desktop is the primary target.

However, the application should also work on tablets and mobile.

On smaller screens:

-   The 3D viewport should remain prominent.
-   The sidebar should become a collapsible bottom sheet.
-   Configuration controls should remain accessible.
-   Touch gestures should work with OrbitControls.
-   The layout should adapt without breaking the 3D scene.

------------------------------------------------------------------------

## 14. Performance

The application should remain smooth on standard laptops.

Prioritize:

-   Efficient geometry.
-   Shared materials.
-   Controlled shadow rendering.
-   Reasonable polygon counts.
-   Proper rendering resolution.
-   Efficient state synchronization.

Avoid adding unnecessary dependencies.

Do not introduce a backend, database or authentication system.

Everything should work locally in the browser.

------------------------------------------------------------------------

## 15. Development methodology

Implement the project progressively.

Do not try to build everything in one step.

### Phase 1 -- 3D foundation

Build:

-   Three.js initialization.
-   Scene.
-   Camera.
-   OrbitControls.
-   Lighting.
-   Floor and walls.
-   Bedroom and living room layout.
-   Partial partition.
-   Windows.

At the end of this phase, the apartment should already have convincing
proportions and a recognizable Scandinavian low-poly style.

### Phase 2 -- Furniture

Build:

-   Kitchen.
-   Classic bed.
-   Murphy bed.
-   Wardrobe.
-   Sofa.
-   Coffee table.
-   TV cabinet.

Make sure all objects have consistent proportions and visual quality.

### Phase 3 -- Interactions

Implement:

-   Kitchen configurations.
-   Bed configurations.
-   Murphy bed animation.
-   Furniture visibility.
-   Material changes.
-   Wall visibility.
-   Day / Night mode.

### Phase 4 -- User interface

Build the configuration sidebar and viewport toolbar.

Connect all controls to the Three.js scene.

### Phase 5 -- Polish and optimization

Improve:

-   Lighting.
-   Shadows.
-   Camera positioning.
-   Animations.
-   Responsive layout.
-   UI transitions.
-   Performance.

Test all configuration combinations.

Fix rendering bugs, TypeScript errors and interaction issues.

------------------------------------------------------------------------

## 16. Expected result

The final result should be an attractive, interactive and polished 3D
apartment configurator.

When opening the application, users should immediately see a beautifully
modeled 40 m² Scandinavian apartment.

They should be able to:

-   Explore it freely in 3D.
-   Change the kitchen layout.
-   Switch between a classic bed and a foldable Murphy bed.
-   Animate the Murphy bed.
-   Enable or disable furniture.
-   Change materials.
-   Switch between day and night.
-   Hide or show walls.

The application should feel like a real commercial architectural
configurator.

**Quality is more important than feature quantity.**

I would rather have a smaller number of beautifully modeled objects and
perfectly working interactions than many poorly implemented features.

The apartment itself must be the centerpiece of the experience.

------------------------------------------------------------------------

## 17. Important instructions for Claude

Before writing code, inspect the repository and explain the proposed
implementation plan.

Work phase by phase.

Do not skip the 3D foundation to start with the UI.

After each phase:

1.  Explain what was implemented.
2.  Identify important technical decisions.
3.  Explain any relevant Three.js concepts that I should understand.
4.  Test the implementation.
5.  Identify remaining issues before moving forward.

I want to understand the code, not just receive a finished
implementation.

Make sensible design decisions independently when details are not
specified.

Avoid asking questions about minor implementation details unless they
genuinely block progress.
