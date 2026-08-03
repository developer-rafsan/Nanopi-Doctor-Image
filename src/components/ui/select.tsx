"use client";

import { cn } from "@/lib/cn";

export interface SelectOption<T extends string | number = string> {
  value: T;
  label: string;
  description?: string;
}

export interface SelectProps<T extends string | number = string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  label?: string;
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  placeholder,
  className,
  disabled,
  label,
}: SelectProps<T>) {
  return (
    <label className={cn("block w-full", className)}>
      {label && <span className="mb-1.5 block text-sm font-medium">{label}</span>}
      <div className="relative">
        <select
          value={String(value)}
          disabled={disabled}
          onChange={(e) => {
            const raw = e.target.value;
            const matched = options.find((o) => String(o.value) === raw);
            onChange(matched ? matched.value : (raw as T));
          }}
          className="input appearance-none pr-8"
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={String(option.value)} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </label>
  );
}
