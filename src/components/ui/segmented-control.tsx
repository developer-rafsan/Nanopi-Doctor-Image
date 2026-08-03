"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/cn";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export interface SegmentedControlProps<T extends string = string> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
  className?: string;
  disabled?: boolean;
  label?: string;
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className,
  disabled,
  label,
}: SegmentedControlProps<T>) {
  return (
    <div className={cn("w-full", className)}>
      {label && <span className="mb-1.5 block text-sm font-medium">{label}</span>}
      <div className="glass flex w-full rounded-xl p-1" role="tablist">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                active ? "text-foreground" : "text-muted hover:text-foreground",
                disabled && "opacity-40 pointer-events-none"
              )}
            >
              {active && (
                <motion.span
                  layoutId={`segmented-${label ?? "control"}`}
                  className="absolute inset-0 rounded-lg bg-accent/15 ring-1 ring-accent/30"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              {option.icon}
              <span className="relative z-10">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
