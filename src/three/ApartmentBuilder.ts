import * as THREE from "three";
import type { TweenManager } from "./animations/Tween";
import { createKitchenLight } from "./furniture/Lamps";
import type { GeometryFactory } from "./geometry";
import { KITCHEN } from "./layout";
import type { MaterialLibrary } from "./materials/materials";
import { Bedroom } from "./objects/Bedroom";
import { Decorations } from "./objects/Decorations";
import { Kitchen } from "./objects/Kitchen";
import { LivingRoom } from "./objects/LivingRoom";
import { Partition } from "./objects/Partition";
import { Room } from "./objects/Room";

/** Night lights, kept outside every toggleable group (see LightingRig). */
export interface InteriorLights {
  bedside: THREE.PointLight;
  floorLamp: THREE.PointLight;
  kitchenCounter: THREE.PointLight;
  kitchenIsland: THREE.PointLight;
}

/**
 * Handles to every configurable part of the apartment. The scene keeps these
 * references so a config change touches exactly the objects concerned —
 * never a full rebuild, never a scene-graph search by name.
 */
export interface Apartment {
  root: THREE.Group;
  room: Room;
  partition: Partition;
  bedroom: Bedroom;
  livingRoom: LivingRoom;
  kitchen: Kitchen;
  decorations: Decorations;
  lights: InteriorLights;
}

/**
 * Assembles the scene graph:
 *
 *   Apartment
 *   ├── Room          floor, walls + windows
 *   ├── Partition
 *   ├── Bedroom       classic bed | Murphy bed, wardrobe, bedside table
 *   ├── LivingRoom    sofa, coffee table, TV cabinet
 *   ├── Kitchen       wall layout | island layout
 *   ├── Decorations   rugs, plant, floor lamp
 *   └── InteriorLights
 */
export function buildApartment(
  geo: GeometryFactory,
  mats: MaterialLibrary,
  tweens: TweenManager,
): Apartment {
  const root = new THREE.Group();
  root.name = "Apartment";

  const room = new Room(geo, mats, tweens);
  const partition = new Partition(geo, mats);
  const bedroom = new Bedroom(geo, mats, tweens);
  const livingRoom = new LivingRoom(geo, mats);
  const kitchen = new Kitchen(geo, mats);
  const decorations = new Decorations(geo, mats);

  const lights: InteriorLights = {
    bedside: bedroom.lamp.light,
    floorLamp: decorations.floorLamp.light,
    kitchenCounter: createKitchenLight(KITCHEN.cooktopX - 0.6, 1.3, -2.05),
    kitchenIsland: createKitchenLight(KITCHEN.island.x, 1.6, KITCHEN.island.z),
  };
  const lightsGroup = new THREE.Group();
  lightsGroup.name = "InteriorLights";
  lightsGroup.add(...Object.values(lights));

  root.add(
    room.group,
    partition.group,
    bedroom.group,
    livingRoom.group,
    kitchen.group,
    decorations.group,
    lightsGroup,
  );
  return { root, room, partition, bedroom, livingRoom, kitchen, decorations, lights };
}
