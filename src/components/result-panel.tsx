"use client";

import { motion } from "framer-motion";
import { Download, RefreshCw } from "lucide-react";
import { CompareSlider } from "./compare-slider";
import { Button } from "./ui/button";
import { formatBytes, formatPercent } from "@/lib/format";
import { downloadBlob, type ProcessedImage } from "@/hooks/use-process-image";

export interface ResultPanelProps {
  result: ProcessedImage;
  originalUrl: string;
  onReset: () => void;
}

export function ResultPanel({ result, originalUrl, onReset }: ResultPanelProps) {
  const saved = ((result.originalSize - result.size) / result.originalSize) * 100;
  const isBigger = result.size > result.originalSize;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="card overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/10 p-4">
        <div>
          <h3 className="font-semibold">Result</h3>
          <p className="text-xs text-muted">{result.fileName}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={onReset}
            aria-label="Process another image"
          >
            <RefreshCw className="size-4" />
            New image
          </Button>
          <Button onClick={() => downloadBlob(result.blob, result.fileName)}>
            <Download className="size-4" />
            Download
          </Button>
        </div>
      </div>

      <div className="p-4">
        <CompareSlider before={originalUrl} after={result.url} />

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Original" value={formatBytes(result.originalSize)} />
          <StatCard label="Processed" value={formatBytes(result.size)} />
          <StatCard
            label="Change"
            value={formatPercent(saved)}
            tone={isBigger ? "red" : "green"}
          />
          <StatCard
            label="Estimated download"
            value={`${formatBytes(result.size)} @ ${result.contentType.split("/")[1] ?? "image"}`}
          />
        </div>
      </div>
    </motion.div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "green" | "red";
}) {
  return (
    <div className="rounded-xl bg-foreground/5 p-3">
      <p className="text-xs text-muted">{label}</p>
      <p
        className="mt-0.5 font-mono text-sm font-semibold"
        style={
          tone === "green"
            ? { color: "#22c55e" }
            : tone === "red"
              ? { color: "#ef4444" }
              : undefined
        }
      >
        {value}
      </p>
    </div>
  );
}
