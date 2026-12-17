"use client";

import { ChevronUp, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ThreeViewport, type ThreeViewportHandle } from "@/components/three/ThreeViewport";
import { useApartmentConfig } from "@/hooks/useApartmentConfig";
import { DEFAULT_CONFIG } from "@/types/apartment";
import { ConfigurationPanel } from "./ConfigurationPanel";
import { ViewportToolbar } from "./ViewportToolbar";

const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Page shell.
 *
 *  Desktop (≥ 1024 px): 3D viewport (~75 %) | configuration sidebar (~25 %).
 *  Mobile / tablet:     full-screen viewport + collapsible bottom sheet. The
 *                       sheet's height is reported to the 3D scene so the
 *                       apartment stays centered in the visible area.
 */
export function ConfiguratorLayout() {
  const { config, update, reset } = useApartmentConfig();
  const viewportRef = useRef<ThreeViewportHandle>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [bottomInset, setBottomInset] = useState(0);
  const [isDesktop, setIsDesktop] = useState(true);
  const night = config.lightingMode === "night";
  const isDefault = (Object.keys(DEFAULT_CONFIG) as (keyof typeof DEFAULT_CONFIG)[]).every(
    (k) => config[k] === DEFAULT_CONFIG[k],
  );

  // Track how much of the viewport the bottom sheet covers (0 on desktop).
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const media = window.matchMedia(DESKTOP_QUERY);
    const measure = () => {
      setIsDesktop(media.matches);
      setBottomInset(media.matches ? 0 : sheet.offsetHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(sheet);
    media.addEventListener("change", measure);
    measure();
    return () => {
      observer.disconnect();
      media.removeEventListener("change", measure);
    };
  }, []);

  return (
    <main className="relative flex h-dvh w-full overflow-hidden bg-[#f7f4ef] text-stone-800">
      {/* ---------------- Viewport ---------------- */}
      <div className="relative h-full min-w-0 flex-1 bg-[#d8d3ca]">
        <ThreeViewport
          ref={viewportRef}
          config={config}
          bottomInset={bottomInset}
          className="absolute inset-0"
        />

        <header className="pointer-events-none absolute left-5 top-5 select-none sm:left-8 sm:top-7">
          <h1
            className={`text-[13px] font-semibold tracking-[0.32em] transition-colors duration-700 ${
              night ? "text-stone-100" : "text-stone-800"
            }`}
          >
            MODULAR APARTMENT
          </h1>
          <p
            className={`mt-2 inline-flex items-center gap-2 text-[11px] tracking-[0.16em] transition-colors duration-700 ${
              night ? "text-stone-400" : "text-stone-600"
            }`}
          >
            <span
              className={`rounded-full border px-2 py-0.5 font-semibold tracking-normal transition-colors duration-700 ${
                night ? "border-white/20 text-stone-100" : "border-stone-400/70 text-stone-700"
              }`}
            >
              40 m²
            </span>
            1 BEDROOM · OPEN KITCHEN
          </p>
        </header>

        <ViewportToolbar
          // Mobile: top-right column, clear of the sheet. Desktop: bottom center.
          className="absolute right-4 top-4 sm:right-6 sm:top-6 lg:bottom-6 lg:left-1/2 lg:right-auto lg:top-auto lg:-translate-x-1/2"
          wallsVisible={config.wallsVisible}
          lightingMode={config.lightingMode}
          onResetCamera={() => viewportRef.current?.resetCamera()}
          onToggleWalls={() => update("wallsVisible", !config.wallsVisible)}
          onToggleLighting={() => update("lightingMode", night ? "day" : "night")}
        />
      </div>

      {/* ---------------- Sidebar / bottom sheet ---------------- */}
      <aside
        ref={sheetRef}
        aria-label="Configuration"
        className={`absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden rounded-t-3xl border-t border-stone-200/80 bg-[#f7f4ef]/95 shadow-[0_-12px_40px_-20px_rgba(0,0,0,0.35)] backdrop-blur-md transition-[max-height] duration-300 ease-out ${
          sheetOpen ? "max-h-[62dvh]" : "max-h-[76px]"
        } lg:static lg:max-h-none lg:w-[25%] lg:min-w-[340px] lg:max-w-[440px] lg:rounded-none lg:border-l lg:border-t-0 lg:bg-[#f7f4ef] lg:shadow-none lg:backdrop-blur-none`}
      >
        <div className="flex items-center gap-3 px-5 pb-3 pt-3 lg:px-7 lg:pb-5 lg:pt-7">
          {/* Mobile: the whole header toggles the sheet. */}
          <button
            type="button"
            onClick={() => setSheetOpen((o) => !o)}
            aria-expanded={sheetOpen}
            aria-controls="configuration-panel"
            className="flex flex-1 items-center gap-3 text-left outline-none lg:pointer-events-none"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-stone-800 text-stone-50 lg:hidden">
              <SlidersHorizontal className="size-4" strokeWidth={1.75} />
            </span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold tracking-tight">Configure</span>
              <span className="block text-[12px] text-stone-500">Changes apply instantly</span>
            </span>
            <ChevronUp
              className={`size-5 text-stone-400 transition-transform duration-300 lg:hidden ${sheetOpen ? "rotate-180" : ""}`}
            />
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={isDefault}
            aria-label="Reset configuration"
            title="Reset configuration"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 text-[12px] font-medium text-stone-600 outline-none transition-colors hover:border-stone-300 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-800/70 disabled:cursor-default disabled:opacity-40"
          >
            <RotateCcw className="size-3.5" strokeWidth={2} />
            Reset
          </button>
        </div>

        <div
          id="configuration-panel"
          // Collapsed sheet: keep its controls out of the tab order.
          inert={!isDesktop && !sheetOpen}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-2 lg:px-7"
        >
          <ConfigurationPanel config={config} update={update} />
          <p className="mt-8 text-[11px] leading-relaxed text-stone-400">
            Drag to orbit · Scroll or pinch to zoom · Right-click or two fingers to pan
          </p>
        </div>
      </aside>
    </main>
  );
}
