"use client";

import { BrickWall, Focus, Moon, SquareDashed, Sun, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import type { LightingMode } from "@/types/apartment";

interface Props {
  wallsVisible: boolean;
  lightingMode: LightingMode;
  onResetCamera: () => void;
  onToggleWalls: () => void;
  onToggleLighting: () => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * Floating toolbar over the 3D view. Its glass style follows the lighting
 * mode so it stays legible on both the light and the night background.
 */
export function ViewportToolbar({
  wallsVisible,
  lightingMode,
  onResetCamera,
  onToggleWalls,
  onToggleLighting,
  className = "",
  style,
}: Props) {
  const night = lightingMode === "night";

  return (
    <div
      role="toolbar"
      aria-label="View controls"
      style={style}
      className={`flex flex-col items-center gap-1 rounded-2xl border p-1 lg:flex-row shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] backdrop-blur-md transition-colors duration-700 ${
        night ? "border-white/10 bg-stone-900/55" : "border-white/70 bg-white/75"
      } ${className}`}
    >
      <ToolButton night={night} icon={Focus} label="Reset view" onClick={onResetCamera} />
      <Divider night={night} />
      <ToolButton
        night={night}
        icon={wallsVisible ? BrickWall : SquareDashed}
        label={wallsVisible ? "Hide walls" : "Show walls"}
        active={!wallsVisible}
        onClick={onToggleWalls}
      />
      <ToolButton
        night={night}
        icon={night ? Moon : Sun}
        label={night ? "Night" : "Day"}
        ariaLabel={night ? "Switch to day" : "Switch to night"}
        active={night}
        onClick={onToggleLighting}
      />
    </div>
  );
}

function ToolButton({
  icon: Icon,
  label,
  ariaLabel,
  onClick,
  active = false,
  night,
}: {
  icon: LucideIcon;
  label: string;
  ariaLabel?: string;
  onClick: () => void;
  active?: boolean;
  night: boolean;
}) {
  const base = night
    ? "text-stone-200 hover:bg-white/10"
    : "text-stone-600 hover:bg-stone-900/5 hover:text-stone-900";
  const on = night ? "bg-white/15 text-amber-200" : "bg-stone-800 text-stone-50 hover:bg-stone-800 hover:text-stone-50";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? label}
      aria-pressed={ariaLabel ? undefined : active}
      title={ariaLabel ?? label}
      className={`flex h-9 min-w-9 items-center justify-center gap-2 rounded-xl px-2.5 text-[12px] lg:px-3 font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-sky-500/70 ${
        active ? on : base
      }`}
    >
      <Icon className="size-4" strokeWidth={1.75} />
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}

function Divider({ night }: { night: boolean }) {
  return (
    <span
      aria-hidden
      className={`my-0.5 h-px w-5 lg:mx-0.5 lg:my-0 lg:h-5 lg:w-px ${night ? "bg-white/15" : "bg-stone-300/70"}`}
    />
  );
}
