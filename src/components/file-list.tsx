"use client";

import { motion } from "framer-motion";
import { X, Download } from "lucide-react";
import { formatBytes } from "@/lib/format";
import type { UploadedFile } from "@/types/image";
import { cn } from "@/lib/cn";
import { downloadBlob } from "@/hooks/use-process-image";

export interface FileListProps {
  files: UploadedFile[];
  onRemove: (id: string) => void;
  activeId?: string;
  onSelect?: (id: string) => void;
  className?: string;
}

export function FileList({ files, onRemove, activeId, onSelect, className }: FileListProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {files.map((file, index) => {
        const isActive = activeId === file.id;
        const savings = file.result && file.size > 0
          ? Math.round(((file.result.size - file.size) / file.size) * 100)
          : null;

        return (
          <motion.div
            key={file.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index, 8) * 0.04 }}
            onClick={() => onSelect?.(file.id)}
            className={cn(
              "glass flex items-center gap-3 rounded-xl p-2.5 transition-all",
              onSelect ? "cursor-pointer hover:bg-foreground/[0.03]" : "",
              isActive ? "ring-2 ring-accent bg-accent/5" : "hover:border-foreground/20"
            )}
          >
            <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-foreground/5 ring-1 ring-foreground/10">
              <img src={file.objectUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
            </div>

            <div className="min-w-0 flex-1">
              {onSelect ? (
                <button type="button" aria-pressed={isActive} onClick={(event) => { event.stopPropagation(); onSelect(file.id); }} className="block max-w-full truncate text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2">{file.name}</button>
              ) : <p className="truncate text-sm font-medium">{file.name}</p>}
              <div className="flex items-center gap-2 text-xs text-muted">
                {file.result ? (
                  <span>
                    {formatBytes(file.result.size)}{" "}
                    {savings !== null && savings < 0 && (
                      <span className="text-emerald-400 font-semibold">({savings}%)</span>
                    )}
                  </span>
                ) : (
                  <span>{formatBytes(file.size)}</span>
                )}
                <span className="text-foreground/20">•</span>
                <span className="uppercase">{file.format}</span>
                {file.width && file.height ? (
                  <>
                    <span className="text-foreground/20">•</span>
                    <span>
                      {file.width}×{file.height}
                    </span>
                  </>
                ) : null}
              </div>
              {file.status === "error" && file.error && <p role="status" className="mt-1 break-words text-xs text-red-500">{file.error}</p>}
            </div>

            {file.status === "processing" && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                className="size-4 shrink-0 rounded-full border-2 border-accent/30 border-t-accent"
              />
            )}
            {file.status === "error" && (
              <span className="shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 text-xs text-red-500">
                Error
              </span>
            )}

            {file.result && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  downloadBlob(file.result!.blob, file.result!.fileName);
                }}
                title="Download processed image"
                aria-label={`Download ${file.name}`}
                className="btn-ghost size-8 shrink-0 p-0 text-emerald-400 hover:text-emerald-300"
              >
                <Download className="size-4" />
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(file.id);
              }}
              aria-label={`Remove ${file.name}`}
              className="btn-ghost size-8 shrink-0 p-0"
            >
              <X className="size-4" />
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}

export function DownloadPill({
  onClick,
  label = "Download",
  fileName,
}: {
  onClick: () => void;
  label?: string;
  fileName?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-primary"
      title={fileName}
    >
      <Download className="size-4" />
      {label}
    </button>
  );
}
