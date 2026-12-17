"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { ApartmentConfig } from "@/types/apartment";
import type { ApartmentScene } from "@/three/ApartmentScene";

export interface ThreeViewportHandle {
  resetCamera(): void;
}

interface Props {
  config: ApartmentConfig;
  className?: string;
  /** Height (px) of UI overlapping the bottom of the viewport. */
  bottomInset?: number;
  ref?: Ref<ThreeViewportHandle>;
}

declare global {
  interface Window {
    /** Dev-only handle, used by automated visual checks. */
    __apartmentScene?: ApartmentScene;
  }
}

/**
 * Bridge between React and the imperative Three.js world.
 *
 * - The scene is created ONCE, on mount, and disposed on unmount.
 * - Config changes are pushed with `applyConfig` — React never re-creates
 *   the scene, and the scene never triggers React renders.
 */
export function ThreeViewport({ config, className, bottomInset = 0, ref }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ApartmentScene | null>(null);
  // Latest config, readable from the async mount effect below.
  const configRef = useRef(config);
  const insetRef = useRef(bottomInset);
  // Fade the canvas in once the first frame exists (no flash of empty canvas).
  const [ready, setReady] = useState(false);

  useEffect(() => {
    configRef.current = config;
    sceneRef.current?.applyConfig(config);
  }, [config]);

  useEffect(() => {
    insetRef.current = bottomInset;
    sceneRef.current?.setBottomInset(bottomInset);
  }, [bottomInset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;
    let scene: ApartmentScene | null = null;

    // Load the Three.js code in its own chunk: the UI shell paints first.
    import("@/three/ApartmentScene").then(({ ApartmentScene }) => {
      if (cancelled) return;
      scene = new ApartmentScene(container);
      scene.applyConfig(configRef.current);
      scene.setBottomInset(insetRef.current);
      sceneRef.current = scene;
      if (process.env.NODE_ENV !== "production") window.__apartmentScene = scene;
      requestAnimationFrame(() => !cancelled && setReady(true));
    });

    return () => {
      // StrictMode mounts effects twice in development: this cleanup must
      // fully undo the setup (stop the loop, free the WebGL context).
      cancelled = true;
      scene?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    resetCamera: () => sceneRef.current?.resetCamera(),
  }));

  return (
    <div
      ref={containerRef}
      className={`${className ?? ""} transition-opacity duration-700 ease-out ${ready ? "opacity-100" : "opacity-0"}`}
    />
  );
}
