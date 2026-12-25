"use client";

import { cn } from "@/lib/cn";

export interface SliderProps {
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  label?: string;
  valueLabel?: string;
  className?: string;
  disabled?: boolean;
}

export function Slider({
  min,
  max,
  step = 1,
  value,
  onChange,
  label,
  valueLabel,
  className,
  disabled,
}: SliderProps) {
  const percent = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={cn("w-full", className)}>
      {(label || valueLabel) && (
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-medium">{label}</span>
          <span className="text-muted font-mono text-xs">{valueLabel}</span>
        </div>
      )}
      <div className="relative flex items-center">
        <input
          type="range"
          aria-label={label ?? "Value"}
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-40"
          style={{
            background: `linear-gradient(to right, var(--accent) ${percent}%, color-mix(in srgb, var(--foreground) 12%, transparent) ${percent}%)`,
          }}
        />
        <style>{`
          input[type="range"]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            height: 18px;
            width: 18px;
            border-radius: 9999px;
            background: var(--accent);
            border: 3px solid var(--background);
            box-shadow: 0 0 0 1px color-mix(in srgb, var(--accent) 50%, transparent);
            cursor: grab;
          }
          input[type="range"]::-moz-range-thumb {
            height: 18px;
            width: 18px;
            border-radius: 9999px;
            background: var(--accent);
            border: 3px solid var(--background);
            cursor: grab;
          }
        `}</style>
      </div>
    </div>
  );
}
