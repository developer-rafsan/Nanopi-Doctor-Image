"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Minimize2, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ResultPanel } from "@/components/result-panel";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessImage, downloadBlob } from "@/hooks/use-process-image";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/cn";
import { createZipFromBlobs } from "@/lib/zip-client";

const QUALITY_PRESETS = [100, 90, 80, 70, 60, 50, 30, 10];

export default function CompressPage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setAllStatus, setFileResult } =
    useUploadedFiles();
  const { state, error, progress, process, reset } = useProcessImage();

  const [quality, setQuality] = useState(80);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;

  const savingsEstimate = useMemo(() => {
    if (!currentFile) return null;
    const ratio = quality >= 90 ? 0.85 : quality >= 70 ? 0.6 : quality >= 50 ? 0.45 : 0.3;
    const estimated = Math.round(currentFile.file.size * ratio);
    const saved = currentFile.file.size - estimated;
    return { estimated, saved, pct: (saved / currentFile.file.size) * 100 };
  }, [currentFile, quality]);

  const handleProcess = async () => {
    if (!currentFile) return;
    setFileStatus(currentFile.id, "processing");
    const processed = await process("/api/compress", currentFile.file, { quality });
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
      const processed = await process("/api/compress", file.file, { quality });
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
      title="Image Compressor"
      description="Compress images with smart quality presets"
      icon={<Minimize2 className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <div>
            <p className="mb-2 text-sm font-medium">Quality</p>
            <div className="grid grid-cols-4 gap-2">
              {QUALITY_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuality(q)}
                  className={cn(
                    "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all",
                    quality === q
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-foreground/10 bg-foreground/5 text-muted hover:text-foreground"
                  )}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <Slider
            label="Fine tune"
            min={10}
            max={100}
            step={1}
            value={quality}
            onChange={setQuality}
            valueLabel={`${quality}%`}
          />

          {savingsEstimate && currentFile && (
            <motion.div
              layout
              className="space-y-2 rounded-xl bg-foreground/5 p-3 text-sm"
            >
              <div className="flex justify-between">
                <span className="text-muted">Original</span>
                <span className="font-mono">{formatBytes(currentFile.file.size)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Est. compressed</span>
                <span className="font-mono">{formatBytes(savingsEstimate.estimated)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Est. saved</span>
                <span className="font-mono text-green-500">
                  {savingsEstimate.pct.toFixed(1)}%
                </span>
              </div>
            </motion.div>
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
                Download Compressed Image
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
                  <>Compress Active Image</>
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
                    const zipBlob = await createZipFromBlobs(processed);
                    downloadBlob(zipBlob, "compressed-images.zip");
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
                    <>Compress All ({files.length})</>
                  )}
                </Button>
              ))}
          </div>

          {files.length > 0 && (
            <Button
              className="w-full"
              variant="ghost"
              onClick={() => {
                reset();
                clearAll();
              }}
            >
              Clear all
            </Button>
          )}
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
                {processedFilesCount} of {files.length} images compressed successfully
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
                      downloadBlob(zipBlob, "compressed-images.zip");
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
