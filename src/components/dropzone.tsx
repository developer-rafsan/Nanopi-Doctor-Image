"use client";

import { useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CloudUpload } from "lucide-react";
import { useAppConfig } from "@/contexts/config-context";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/cn";
import { usePasteUpload } from "@/hooks/use-paste-upload";

export interface DropzoneProps {
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  maxFiles?: number;
  compact?: boolean;
  className?: string;
}

const ACCEPTED = "image/*,.svg,.heic,.heif,.avif,.ico,.tif,.tiff,.bmp";

export function Dropzone({
  onFiles,
  multiple = true,
  accept = ACCEPTED,
  maxFiles,
  compact,
  className,
}: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { maxUploadFiles, maxUploadSizeMb } = useAppConfig();
  const limit = maxFiles ?? maxUploadFiles;

  const acceptFiles = useCallback((incoming: File[]) => {
    const maxBytes = maxUploadSizeMb * 1024 * 1024;
    const valid = incoming.filter((file) => file.size > 0 && file.size <= maxBytes);
    const accepted = valid.slice(0, multiple ? limit : 1);
    const skipped = incoming.length - accepted.length;
    setUploadMessage(skipped ? `${skipped} file(s) skipped: empty, too large, or above the file count limit.` : null);
    if (accepted.length) onFiles(accepted);
  }, [maxUploadSizeMb, multiple, limit, onFiles]);

  usePasteUpload(acceptFiles, true);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      const files = Array.from(event.dataTransfer.files);
      if (files.length === 0) return;
      acceptFiles(files);
    },
    [acceptFiles]
  );

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? []);
      if (files.length === 0) return;
      acceptFiles(files);
      event.target.value = "";
    },
    [acceptFiles]
  );

  return (
    <motion.div
      whileHover={{ scale: 1.005 }}
      className={cn("relative", className)}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload images"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "glass relative flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-all duration-200",
          isDragging
            ? "border-accent bg-accent/10"
            : "border-foreground/15 hover:border-accent/60",
          compact ? "gap-2 p-6" : "gap-3 p-10 sm:p-16"
        )}
      >
        <motion.div
          animate={isDragging ? { scale: 1.1, rotate: 6 } : { scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={cn(
            "flex items-center justify-center rounded-2xl bg-accent/15 text-accent",
            compact ? "size-10" : "size-16"
          )}
        >
          <CloudUpload className={compact ? "size-5" : "size-8"} />
        </motion.div>

        <div className="text-center">
          <p className="font-semibold">
            {isDragging ? "Drop to upload" : "Drag & drop your images"}
          </p>
          {!compact && (
            <p className="mt-1 text-sm text-muted">
              or click to browse, or paste from clipboard
            </p>
          )}
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted">
            <span className="rounded-full bg-foreground/5 px-3 py-1">
              {multiple ? `Up to ${limit} files` : "Single file"}
            </span>
            <span className="rounded-full bg-foreground/5 px-3 py-1">
              Max {formatBytes(maxUploadSizeMb * 1024 * 1024)}
            </span>
            <span className="rounded-full bg-foreground/5 px-3 py-1">PNG JPG WebP AVIF HEIC</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={handleInputChange}
        />
      </div>
      {uploadMessage && <p role="status" className="mt-2 text-sm text-red-500">{uploadMessage}</p>}
    </motion.div>
  );
}
