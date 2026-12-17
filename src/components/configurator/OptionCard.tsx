"use client";

import { Check, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/*
 * Small, purpose-built controls for the configurator. They are plain
 * <button>s with ARIA roles (radio / switch), so they work with the keyboard
 * and screen readers without looking like generic form inputs.
 */

const focusRing =
  "active:scale-[0.98] outline-none focus-visible:ring-2 focus-visible:ring-stone-800/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f4ef]";

interface OptionCardProps {
  label: string;
  hint?: string;
  icon: LucideIcon;
  selected: boolean;
  onSelect: () => void;
}

/** One choice in a mutually exclusive group (role="radio"). */
export function OptionCard({ label, hint, icon: Icon, selected, onSelect }: OptionCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`group relative flex min-h-[92px] flex-col items-start rounded-xl border p-3 text-left transition-all duration-200 ${focusRing} ${
        selected
          ? "border-stone-800 bg-white shadow-[0_6px_20px_-10px_rgba(41,37,36,0.45)]"
          : "border-stone-200 bg-white/50 hover:border-stone-300 hover:bg-white"
      }`}
    >
      <span
        className={`flex size-8 items-center justify-center rounded-lg transition-colors ${
          selected ? "bg-stone-800 text-stone-50" : "bg-stone-100 text-stone-500 group-hover:text-stone-700"
        }`}
      >
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      <span className="mt-3 block">
        <span className="block text-[13px] font-medium leading-tight text-stone-800">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] text-stone-500">{hint}</span>}
      </span>
      <span
        className={`absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full bg-stone-800 text-white transition-all duration-200 ${
          selected ? "scale-100 opacity-100" : "scale-50 opacity-0"
        }`}
      >
        <Check className="size-2.5" strokeWidth={3} />
      </span>
    </button>
  );
}

interface ToggleRowProps {
  label: string;
  icon: LucideIcon;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** On / off row with a custom switch (role="switch"). */
export function ToggleRow({ label, icon: Icon, checked, onChange, disabled }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing} ${
        checked ? "border-stone-200 bg-white" : "border-stone-200/70 bg-white/40 hover:bg-white/70"
      }`}
    >
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
          checked ? "bg-[#e7ece2] text-[#5d6e51]" : "bg-stone-100 text-stone-400"
        }`}
      >
        <Icon className="size-4" strokeWidth={1.75} />
      </span>
      <span className={`flex-1 text-[13px] font-medium ${checked ? "text-stone-800" : "text-stone-500"}`}>
        {label}
      </span>
      <span
        aria-hidden
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-[#7d8f6f]" : "bg-stone-300"
        }`}
      >
        <span
          className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}

interface SwatchProps {
  label: string;
  swatch: string;
  selected: boolean;
  onSelect: () => void;
}

/** Material choice shown as a sample of the finish (role="radio"). */
export function Swatch({ label, swatch, selected, onSelect }: SwatchProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`group flex flex-col items-center gap-2 rounded-xl p-1.5 transition-colors ${focusRing} ${
        selected ? "bg-white" : "hover:bg-white/60"
      }`}
    >
      <span
        className={`block h-12 w-full rounded-lg border transition-all duration-200 ${
          selected
            ? "border-stone-800 ring-2 ring-stone-800 ring-offset-2 ring-offset-white"
            : "border-stone-300/80"
        }`}
        style={{ background: swatch }}
      />
      <span className={`text-[11px] font-medium ${selected ? "text-stone-800" : "text-stone-500"}`}>{label}</span>
    </button>
  );
}

/** Small segmented control (role="radiogroup"). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; icon: LucideIcon }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled}
      className={`grid grid-cols-2 gap-1 rounded-xl bg-stone-200/60 p-1 transition-opacity ${disabled ? "opacity-40" : ""}`}
    >
      {options.map(({ value: v, label: l, icon: Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          disabled={disabled}
          onClick={() => onChange(v)}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[12px] font-medium transition-all duration-200 disabled:cursor-not-allowed ${focusRing} ${
            value === v ? "bg-white text-stone-800 shadow-sm" : "text-stone-500 hover:text-stone-700"
          }`}
        >
          <Icon className="size-3.5" strokeWidth={1.75} />
          {l}
        </button>
      ))}
    </div>
  );
}

/** Titled group of controls. */
export function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">
        <Icon className="size-3.5" strokeWidth={2} />
        {title}
      </h2>
      {children}
    </section>
  );
}
