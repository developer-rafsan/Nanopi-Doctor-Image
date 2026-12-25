"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Layers, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessBatch, downloadBlob } from "@/hooks/use-process-image";
import { CONVERTIBLE_FORMATS } from "@/lib/constants";
import { useAppConfig } from "@/contexts/config-context";
import { Select } from "@/components/ui/select";

type Operation = "convert" | "compress" | "resize";

export default function BatchPage() {
  const { maxUploadFiles } = useAppConfig();
  const { files, readyFiles, addFiles, removeFile, clearAll, setAllStatus, setFileStatus, setFileResult } =
    useUploadedFiles();
  const { state, progress, error, result, process, reset } = useProcessBatch();

  const [enabledOps, setEnabledOps] = useState<Set<Operation>>(new Set(["convert"]));
  const [format, setFormat] = useState("webp");
  const [quality, setQuality] = useState(80);
  const [resizeWidth, setResizeWidth] = useState(1200);

  const toggleOp = (op: Operation) => {
    setEnabledOps((prev) => {
      const next = new Set(prev);
      if (next.has(op)) next.delete(op);
      else next.add(op);
      return next;
    });
  };

  const handleProcess = async () => {
    if (readyFiles.length === 0 || enabledOps.size === 0) return;
    setAllStatus("processing");
    const options: Record<string, string | number> = {
      doConvert: enabledOps.has("convert") ? "true" : "false",
      doCompress: enabledOps.has("compress") ? "true" : "false",
      doResize: enabledOps.has("resize") ? "true" : "false",
      quality,
    };
    if (enabledOps.has("convert")) options.format = format;
    if (enabledOps.has("resize")) options.width = resizeWidth;
    const zipResult = await process("/api/batch", readyFiles.map((f) => f.file), options);
    if (zipResult) {
      const entryByName = new Map(zipResult.entries.map((e) => [e.name, e.blob]));

      readyFiles.forEach((file, index) => {
        const outcome = zipResult.outcomes[index];
        const blob = outcome?.resultName ? entryByName.get(outcome.resultName) : undefined;

        if (outcome?.resultName && blob) {
          setFileResult(file.id, {
            blob,
            url: URL.createObjectURL(blob),
            fileName: outcome.resultName,
            size: blob.size,
            width: 0,
            height: 0,
            originalSize: file.file.size,
            contentType: blob.type || "application/octet-stream",
          });
          setFileStatus(file.id, "done");
        } else {
          setFileStatus(file.id, "error", outcome?.error ?? "Conversion failed");
        }
      });
    } else {
      readyFiles.forEach((file) => setFileStatus(file.id, "error", error ?? "Batch processing failed"));
    }
  };

  return (
    <ToolShell
      title="Batch Processing"
      description="Convert, compress or resize hundreds of images in one go"
      icon={<Layers className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <div className="space-y-2">
            <span className="mb-1 block text-sm font-medium">Operations</span>
            <Toggle
              checked={enabledOps.has("convert")}
              onChange={() => toggleOp("convert")}
              label="Convert"
            />
            <Toggle
              checked={enabledOps.has("compress")}
              onChange={() => toggleOp("compress")}
              label="Compress"
            />
            <Toggle
              checked={enabledOps.has("resize")}
              onChange={() => toggleOp("resize")}
              label="Resize"
            />
          </div>

          {enabledOps.has("convert") && (
            <Select
              label="Target format"
              value={format}
              onChange={setFormat}
              options={CONVERTIBLE_FORMATS.map((f) => ({
                value: f,
                label: f === "jpeg" ? "JPEG (.jpg)" : f === "svg" ? "SVG (.svg, raster embedded)" : `${f.toUpperCase()} (.${f})`,
              }))}
            />
          )}

          {enabledOps.has("resize") && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Max width (px)</span>
              <input
                type="number"
                min={16}
                max={10000}
                value={resizeWidth}
                onChange={(e) => setResizeWidth(Number(e.target.value))}
                className="input"
              />
            </label>
          )}

          {(enabledOps.has("compress") || enabledOps.has("convert")) && (
            <Slider
              label="Quality"
              min={10}
              max={100}
              step={10}
              value={quality}
              onChange={setQuality}
              valueLabel={`${quality}%`}
            />
          )}

          <Button
            className="w-full"
            onClick={handleProcess}
            loading={state === "uploading" || state === "processing"}
            disabled={readyFiles.length === 0 || enabledOps.size === 0}
          >
            {state === "uploading" ? (
              <>Uploading ({progress}%)</>
            ) : state === "processing" ? (
              <>Processing ZIP...</>
            ) : readyFiles.length === 0 ? (
              "Upload images first"
            ) : enabledOps.size === 0 ? (
              "Select an operation"
            ) : (
              `Process ${readyFiles.length} image${readyFiles.length > 1 ? "s" : ""}`
            )}
          </Button>

          {state === "done" && result && (
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => downloadBlob(result.blob, result.fileName)}
            >
              <Download className="mr-2 size-4" />
              Download All (ZIP)
            </Button>
          )}

          {state === "error" && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
            >
              {error}
            </motion.p>
          )}
        </div>
      }
    >
      {files.length === 0 ? (
        <Dropzone onFiles={addFiles} />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">
              {files.length} of {maxUploadFiles} files
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" disabled={state === "uploading" || state === "processing"} onClick={() => { reset(); clearAll(); }}>
                Clear all
              </Button>
              <Button variant="ghost" size="sm" disabled={state === "uploading" || state === "processing"} onClick={() => { reset(); clearAll(); }}>
                New batch
              </Button>
            </div>
          </div>
          <FileList files={files} onRemove={removeFile} />
          <Dropzone onFiles={addFiles} compact />
        </div>
      )}
    </ToolShell>
  );
}
