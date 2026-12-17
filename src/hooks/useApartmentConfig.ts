"use client";

import { useCallback, useState } from "react";
import { DEFAULT_CONFIG, type ApartmentConfig } from "@/types/apartment";

/**
 * React side of the configuration. Plain useState is enough: the object is
 * small, and the 3D scene is not a React tree — it receives the whole config
 * and applies only what changed (see ApartmentScene.applyConfig).
 */
export function useApartmentConfig() {
  const [config, setConfig] = useState<ApartmentConfig>(() => ({ ...DEFAULT_CONFIG }));

  const update = useCallback(
    <K extends keyof ApartmentConfig>(key: K, value: ApartmentConfig[K]) =>
      setConfig((c) => (c[key] === value ? c : { ...c, [key]: value })),
    [],
  );

  const reset = useCallback(() => setConfig({ ...DEFAULT_CONFIG }), []);

  return { config, update, reset };
}
