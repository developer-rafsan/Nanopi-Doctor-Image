"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Crop, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Button } from "@/components/ui/button";
import { ResultPanel } from "@/components/result-panel";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessImage, downloadBlob } from "@/hooks/use-process-image";
import { cn } from "@/lib/cn";
import { createZipFromBlobs } from "@/lib/zip-client";

type CropMode = "manual" | "center" | "square" | "social";

const MODES: Array<{ value: CropMode; label: string }> = [
  { value: "manual", label: "Manual" },
  { value: "center", label: "Center" },
  { value: "square", label: "Square" },
  { value: "social", label: "Social" },
];

const SOCIAL_PRESETS = [
  { value: "1200x630", label: "1200×630 · OG card" },
  { value: "1080x1080", label: "1080×1080 · Square post" },
  { value: "1080x1920", label: "1080×1920 · Story" },
  { value: "1500x1500", label: "1500×1500 · High-res post" },
];

export default function CropPage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setAllStatus, setFileResult } =
    useUploadedFiles();
  const { state, error, progress, process, reset } = useProcessImage();

  const [mode, setMode] = useState<CropMode>("manual");
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(800);
  const [left, setLeft] = useState<number | null>(null);
  const [top, setTop] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;

  const handleProcess = async () => {
    if (!currentFile) return;
    setFileStatus(currentFile.id, "processing");
    const options: Record<string, string | number | boolean> = { preset: mode };
    if (mode === "manual") {
      options.width = width;
      options.height = height;
      if (left !== null) options.left = left;
      if (top !== null) options.top = top;
    }
    const processed = await process("/api/crop", currentFile.file, options);
    if (processed) {
      setFileResult(currentFile.id, processed);
      setFileStatus(currentFile.id, "done");
    } else {
      setFileStatus(currentFile.id, "error");
    }
  };

  const handleProcessAll = async () => {
    if (files.length === 0) return;
    setIsProcessingAll(true);
    for (const file of files) {
      setFileStatus(file.id, "processing");
      const options: Record<string, string | number | boolean> = { preset: mode };
      if (mode === "manual") {
        options.width = width;
        options.height = height;
        if (left !== null) options.left = left;
        if (top !== null) options.top = top;
      }
      const processed = await process("/api/crop", file.file, options);
      if (processed) {
        setFileResult(file.id, processed);
        setFileStatus(file.id, "done");
      } else {
        setFileStatus(file.id, "error");
      }
    }
    setIsProcessingAll(false);
  };

  const processedFilesCount = files.filter((f) => f.result).length;

  return (
    <ToolShell
      title="Crop Images"
      description="Manual crop or use smart presets"
      icon={<Crop className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <SegmentedControl label="Crop mode" value={mode} options={MODES} onChange={setMode} />

          {mode === "manual" && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Width</span>
                <input
                  type="number"
                  min={1}
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value) || 0)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Height</span>
                <input
                  type="number"
                  min={1}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value) || 0)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Left (optional)</span>
                <input
                  type="number"
                  min={0}
                  placeholder="Auto"
                  value={left ?? ""}
                  onChange={(e) =>
                    setLeft(e.target.value === "" ? null : Number(e.target.value))
                  }
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Top (optional)</span>
                <input
                  type="number"
                  min={0}
                  placeholder="Auto"
                  value={top ?? ""}
                  onChange={(e) =>
                    setTop(e.target.value === "" ? null : Number(e.target.value))
                  }
                  className="input"
                />
              </label>
            </div>
          )}

          {mode === "social" && (
            <div>
              <span className="mb-2 block text-sm font-medium">Social preset</span>
              <div className="grid grid-cols-2 gap-2">
                {SOCIAL_PRESETS.map((preset) => {
                  const [w, h] = preset.value.split("x").map(Number);
                  const active = width === w && height === h;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => {
                        setWidth(w);
                        setHeight(h);
                      }}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                        active
                          ? "border-accent bg-accent/15 text-accent"
                          : "border-foreground/10 bg-foreground/5 text-muted hover:text-foreground"
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            {currentFile?.result ? (
              <Button
                className="w-full"
                onClick={() =>
                  downloadBlob(currentFile.result!.blob, currentFile.result!.fileName)
                }
              >
                <Download className="mr-2 size-4" />
                Download Cropped Image
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={handleProcess}
                loading={state === "uploading" || state === "processing"}
                disabled={!currentFile || isProcessingAll}
              >
                {state === "uploading" ? (
                  <>Uploading ({progress}%)</>
                ) : state === "processing" ? (
                  <>Converting...</>
                ) : currentFile ? (
                  <>Crop Active Image</>
                ) : (
                  <>Upload an image first</>
                )}
              </Button>
            )}

            {files.length > 1 &&
              (files.every((f) => f.result) ? (
                <Button
                  className="w-full"
                  variant="secondary"
                  onClick={async () => {
                    const processed = files.filter((f) => f.result).map((f) => ({
                      name: f.result!.fileName,
                      blob: f.result!.blob,
                    }));
                    if (processed.length > 0) {
                      const zipBlob = await createZipFromBlobs(processed);
                      downloadBlob(zipBlob, "cropped-images.zip");
                    }
                  }}
                >
                  <Download className="mr-2 size-4" />
                  Download All (ZIP)
                </Button>
              ) : (
                <Button
                  className="w-full"
                  variant="secondary"
                  onClick={handleProcessAll}
                  loading={isProcessingAll}
                  disabled={files.length === 0}
                >
                  {isProcessingAll ? (
                    <>
                      Converting ({files.filter((f) => f.result).length + 1}/{files.length})
                    </>
                  ) : (
                    <>Crop All ({files.length})</>
                  )}
                </Button>
              ))}
          </div>
        </div>
      }
    >
      {!currentFile ? (
        <Dropzone onFiles={addFiles} multiple={true} />
      ) : (
        <div className="space-y-6">
          <FileList
            files={files}
            onRemove={removeFile}
            activeId={currentFile.id}
            onSelect={setActiveId}
          />

          {processedFilesCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4">
              <span className="text-sm font-medium">
                {processedFilesCount} of {files.length} images cropped successfully
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    const processed = files.filter((f) => f.result).map((f) => ({
                      name: f.result!.fileName,
                      blob: f.result!.blob,
                    }));
                    if (processed.length > 0) {
                      const zipBlob = await createZipFromBlobs(processed);
                      downloadBlob(zipBlob, "cropped-images.zip");
                    }
                  }}
                >
                  <Download className="mr-2 size-4" />
                  Download All (ZIP)
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    reset();
                    clearAll();
                  }}
                >
                  Clear all
                </Button>
              </div>
            </div>
          )}

          {currentFile.result ? (
            <div className="rounded-2xl border border-foreground/10 p-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Preview & Details: {currentFile.name}
              </p>
              <ResultPanel
                result={currentFile.result}
                originalUrl={currentFile.objectUrl}
                onReset={() => {
                  setFileResult(currentFile.id, undefined);
                  setFileStatus(currentFile.id, "ready");
                }}
              />
            </div>
          ) : state === "error" && error ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
            >
              {error}
            </motion.p>
          ) : null}
        </div>
      )}
    </ToolShell>
  );
}
