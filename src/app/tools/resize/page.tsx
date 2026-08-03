"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Shrink, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Select } from "@/components/ui/select";
import { ResultPanel } from "@/components/result-panel";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessImage, downloadBlob } from "@/hooks/use-process-image";
import { createZipFromBlobs } from "@/lib/zip-client";

type Mode = "width" | "height" | "percentage";

const MODES: Array<{ value: Mode; label: string }> = [
  { value: "width", label: "Width" },
  { value: "height", label: "Height" },
  { value: "percentage", label: "Percentage" },
];

const FIT_OPTIONS = [
  { value: "inside", label: "Contain (fit inside)" },
  { value: "cover", label: "Cover (fill, crop edges)" },
  { value: "fill", label: "Stretch to fill" },
];

export default function ResizePage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setAllStatus, setFileResult } =
    useUploadedFiles();
  const { state, error, progress, process, reset } = useProcessImage();

  const [mode, setMode] = useState<Mode>("width");
  const [value, setValue] = useState(800);
  const [maintainAspectRatio, setMaintainAspectRatio] = useState(true);
  const [fit, setFit] = useState("inside");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;

  const sliderRange = mode === "percentage" ? { min: 1, max: 500 } : { min: 16, max: 10000 };

  const handleProcess = async () => {
    if (!currentFile) return;
    setFileStatus(currentFile.id, "processing");
    const options: Record<string, string | number | boolean> = {
      maintainAspectRatio: maintainAspectRatio ? "true" : "false",
      fit,
    };
    if (mode === "width") options.width = value;
    if (mode === "height") options.height = value;
    if (mode === "percentage") options.percentage = value;

    const processed = await process("/api/resize", currentFile.file, options);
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
      const options: Record<string, string | number | boolean> = {
        maintainAspectRatio: maintainAspectRatio ? "true" : "false",
        fit,
      };
      if (mode === "width") options.width = value;
      if (mode === "height") options.height = value;
      if (mode === "percentage") options.percentage = value;

      const processed = await process("/api/resize", file.file, options);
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
      title="Resize Images"
      description="Resize to exact dimensions or by percentage"
      icon={<Shrink className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <SegmentedControl
            label="Resize by"
            value={mode}
            options={MODES}
            onChange={setMode}
          />
          <Slider
            label={mode === "percentage" ? "Percentage" : mode === "width" ? "Width (px)" : "Height (px)"}
            min={sliderRange.min}
            max={sliderRange.max}
            step={mode === "percentage" ? 5 : 1}
            value={value}
            onChange={setValue}
            valueLabel={mode === "percentage" ? `${value}%` : `${value}px`}
          />
          <Toggle
            checked={maintainAspectRatio}
            onChange={setMaintainAspectRatio}
            label="Maintain aspect ratio"
          />
          {maintainAspectRatio && (
            <Select
              label="Fit method"
              value={fit}
              options={FIT_OPTIONS}
              onChange={setFit}
            />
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
                Download Resized Image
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
                  <>Resize Active Image</>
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
                    downloadBlob(zipBlob, "resized-images.zip");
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
                    <>Resize All ({files.length})</>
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
                {processedFilesCount} of {files.length} images resized successfully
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
                      downloadBlob(zipBlob, "resized-images.zip");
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
