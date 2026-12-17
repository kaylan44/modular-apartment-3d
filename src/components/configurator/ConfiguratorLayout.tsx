"use client";

import { useRef } from "react";
import { useApartmentConfig } from "@/hooks/useApartmentConfig";
import { ThreeViewport, type ThreeViewportHandle } from "@/components/three/ThreeViewport";

/**
 * Page shell. Phase 1: full-bleed viewport + title. The configuration
 * sidebar and the viewport toolbar arrive in Phase 4.
 */
export function ConfiguratorLayout() {
  const { config } = useApartmentConfig();
  const viewportRef = useRef<ThreeViewportHandle>(null);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#ebe7e0]">
      <ThreeViewport ref={viewportRef} config={config} className="absolute inset-0" />

      <header className="pointer-events-none absolute left-5 top-5 select-none sm:left-8 sm:top-7">
        <h1 className="text-[13px] font-semibold tracking-[0.32em] text-stone-800">
          MODULAR APARTMENT
        </h1>
        <p className="mt-1 text-xs tracking-[0.18em] text-stone-500">
          40 m² · 1 BEDROOM
        </p>
      </header>
    </main>
  );
}
