"use client";

import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/cn";

export interface CompareSliderProps {
  before: string;
  after: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
}

export function CompareSlider({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  className,
}: CompareSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const percent = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(96, Math.max(4, percent)));
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      draggingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    },
    [updateFromClientX]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (draggingRef.current) updateFromClientX(e.clientX);
    },
    [updateFromClientX]
  );

  const handlePointerUp = useCallback(() => {
    draggingRef.current = false;
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={handlePointerUp}
      className={cn(
        "relative aspect-video w-full cursor-ew-resize touch-none select-none overflow-hidden rounded-2xl ring-1 ring-foreground/10",
        className
      )}
    >
      <img
        src={before}
        alt="Before"
        draggable={false}
        className="absolute inset-0 h-full w-full object-contain"
      />
      <div
        className="absolute inset-0"
        style={{ clipPath: `inset(0 0 0 ${position}%)` }}
      >
        <img
          src={after}
          alt="After"
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain"
        />
      </div>

      <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold">
        {beforeLabel}
      </span>
      <span className="glass absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold">
        {afterLabel}
      </span>

      <div
        className="absolute inset-y-0 w-0.5 bg-white/80 shadow-lg"
        style={{ left: `${position}%` }}
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label="Compare original and processed image"
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(position)}
          onKeyDown={(event) => {
            let next = position;
            if (event.key === "ArrowLeft" || event.key === "ArrowDown") next -= 5;
            else if (event.key === "ArrowRight" || event.key === "ArrowUp") next += 5;
            else if (event.key === "Home") next = 4;
            else if (event.key === "End") next = 96;
            else return;
            event.preventDefault();
            setPosition(Math.min(96, Math.max(4, next)));
          }}
          onPointerDown={handlePointerDown}
          className="absolute top-1/2 left-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-zinc-900 shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <MoveHorizontal className="size-4" />
        </div>
      </div>
    </div>
  );
}

export function CompareSliderSkeleton({ className }: { className?: string }) {
  return (
    <motion.div
      animate={{ opacity: [0.4, 0.7, 0.4] }}
      transition={{ repeat: Infinity, duration: 1.5 }}
      className={cn(
        "aspect-video w-full rounded-2xl bg-foreground/5 ring-1 ring-foreground/10",
        className
      )}
    />
  );
}
