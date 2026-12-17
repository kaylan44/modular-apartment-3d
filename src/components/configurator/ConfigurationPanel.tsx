"use client";

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BedDouble,
  ChefHat,
  Coffee,
  Columns3,
  LampFloor,
  Palette,
  Shirt,
  Sofa,
  Tv,
} from "lucide-react";
import type { ApartmentConfig } from "@/types/apartment";
import { OptionCard, Section, Segmented, Swatch, ToggleRow } from "./OptionCard";
import { BED_TYPES, FLOOR_MATERIALS, KITCHEN_LAYOUTS, KITCHEN_MATERIALS } from "./options";

export type UpdateConfig = <K extends keyof ApartmentConfig>(
  key: K,
  value: ApartmentConfig[K],
) => void;

interface Props {
  config: ApartmentConfig;
  update: UpdateConfig;
}

/**
 * The four configuration sections. Purely presentational: it renders the
 * config and calls `update` — it knows nothing about Three.js.
 */
export function ConfigurationPanel({ config, update }: Props) {
  const isMurphy = config.bedType === "murphy";

  return (
    <div className="space-y-7">
      <Section title="Kitchen" icon={ChefHat}>
        <div role="radiogroup" aria-label="Kitchen layout" className="grid grid-cols-3 gap-2">
          {KITCHEN_LAYOUTS.map((o) => (
            <OptionCard
              key={o.value}
              label={o.label}
              hint={o.hint}
              icon={o.icon}
              selected={config.kitchenLayout === o.value}
              onSelect={() => update("kitchenLayout", o.value)}
            />
          ))}
        </div>
      </Section>

      <Section title="Bedroom" icon={BedDouble}>
        <div role="radiogroup" aria-label="Bed type" className="grid grid-cols-2 gap-2">
          {BED_TYPES.map((o) => (
            <OptionCard
              key={o.value}
              label={o.label}
              hint={o.hint}
              icon={o.icon}
              selected={config.bedType === o.value}
              onSelect={() => update("bedType", o.value)}
            />
          ))}
        </div>
        {/* Collapses smoothly when the Murphy bed isn't selected. */}
        <div
          className={`grid transition-all duration-300 ease-out ${
            isMurphy ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
          inert={!isMurphy}
        >
          <div className="overflow-hidden">
            <Segmented
              label="Murphy bed position"
              value={config.murphyBedOpen ? "open" : "closed"}
              disabled={!isMurphy}
              onChange={(v) => update("murphyBedOpen", v === "open")}
              options={[
                { value: "open", label: "Open", icon: ArrowDownToLine },
                { value: "closed", label: "Folded", icon: ArrowUpFromLine },
              ]}
            />
          </div>
        </div>
        <div className="space-y-2">
          <ToggleRow
            label="Wardrobe"
            icon={Shirt}
            checked={config.wardrobeEnabled}
            onChange={(v) => update("wardrobeEnabled", v)}
          />
          <ToggleRow
            label="Partition"
            icon={Columns3}
            checked={config.partitionEnabled}
            onChange={(v) => update("partitionEnabled", v)}
          />
        </div>
      </Section>

      <Section title="Living room" icon={Sofa}>
        <div className="space-y-2">
          <ToggleRow label="Sofa" icon={Sofa} checked={config.sofaEnabled} onChange={(v) => update("sofaEnabled", v)} />
          <ToggleRow
            label="Coffee table"
            icon={Coffee}
            checked={config.coffeeTableEnabled}
            onChange={(v) => update("coffeeTableEnabled", v)}
          />
          <ToggleRow
            label="TV cabinet"
            icon={Tv}
            checked={config.tvCabinetEnabled}
            onChange={(v) => update("tvCabinetEnabled", v)}
          />
          <ToggleRow
            label="Floor lamp"
            icon={LampFloor}
            checked={config.floorLampEnabled}
            onChange={(v) => update("floorLampEnabled", v)}
          />
        </div>
      </Section>

      <Section title="Materials" icon={Palette}>
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[12px] font-medium text-stone-600">Floor</p>
            <div role="radiogroup" aria-label="Floor material" className="grid grid-cols-3 gap-1.5">
              {FLOOR_MATERIALS.map((o) => (
                <Swatch
                  key={o.value}
                  label={o.label}
                  swatch={o.swatch}
                  selected={config.floorMaterial === o.value}
                  onSelect={() => update("floorMaterial", o.value)}
                />
              ))}
            </div>
          </div>
          <div className={config.kitchenLayout === "none" ? "opacity-50" : ""}>
            <p className="mb-1.5 text-[12px] font-medium text-stone-600">Kitchen finish</p>
            <div role="radiogroup" aria-label="Kitchen finish" className="grid grid-cols-3 gap-1.5">
              {KITCHEN_MATERIALS.map((o) => (
                <Swatch
                  key={o.value}
                  label={o.label}
                  swatch={o.swatch}
                  selected={config.kitchenMaterial === o.value}
                  onSelect={() => update("kitchenMaterial", o.value)}
                />
              ))}
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
