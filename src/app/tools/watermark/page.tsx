"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Stamp, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ResultPanel } from "@/components/result-panel";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessImage, downloadBlob } from "@/hooks/use-process-image";
import { cn } from "@/lib/cn";
import { createZipFromBlobs } from "@/lib/zip-client";
import type { UploadedFile } from "@/types/image";

type WatermarkType = "text" | "image";

const POSITIONS = [
  "top-left", "top-center", "top-right",
  "middle-left", "center", "middle-right",
  "bottom-left", "bottom-center", "bottom-right",
] as const;

type Position = (typeof POSITIONS)[number];

export default function WatermarkPage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setAllStatus, setFileResult } =
    useUploadedFiles();
  const { state, error, progress, process, reset } = useProcessImage();

  const [type, setType] = useState<WatermarkType>("text");
  const [text, setText] = useState("© doctor-image");
  const [fontSize, setFontSize] = useState(48);
  const [fontColor, setFontColor] = useState("#ffffff");
  const [opacity, setOpacity] = useState(0.5);
  const [position, setPosition] = useState<Position>("bottom-right");
  const [padding, setPadding] = useState(24);
  const [scale, setScale] = useState(0.2);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [logoFile, setLogoFile] = useState<UploadedFile | null>(null);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;

  const handleProcess = async () => {
    if (!currentFile) return;
    setFileStatus(currentFile.id, "processing");
    const formData = new FormData();
    formData.append("file", currentFile.file);
    if (type === "image" && logoFile) {
      formData.append("watermark", logoFile.file);
    }
    formData.append("opacity", String(opacity));
    formData.append("position", position);
    formData.append("padding", String(padding));
    formData.append("scale", String(type === "image" ? scale : 1));
    if (type === "text") {
      formData.append("text", text);
      formData.append("fontSize", String(fontSize));
      formData.append("fontColor", fontColor);
    }

    try {
      const processed = await process("/api/watermark", formData);
      if (processed) {
        setFileResult(currentFile.id, processed);
        setFileStatus(currentFile.id, "done");
      } else {
        setFileStatus(currentFile.id, "error");
      }
    } catch {
      setFileStatus(currentFile.id, "error");
    }
  };

  const handleProcessAll = async () => {
    if (files.length === 0) return;
    setIsProcessingAll(true);
    for (const file of files) {
      setFileStatus(file.id, "processing");
      const formData = new FormData();
      formData.append("file", file.file);
      if (type === "image" && logoFile) {
        formData.append("watermark", logoFile.file);
      }
      formData.append("opacity", String(opacity));
      formData.append("position", position);
      formData.append("padding", String(padding));
      formData.append("scale", String(type === "image" ? scale : 1));
      if (type === "text") {
        formData.append("text", text);
        formData.append("fontSize", String(fontSize));
        formData.append("fontColor", fontColor);
      }

      try {
        const processed = await process("/api/watermark", formData);
        if (processed) {
          setFileResult(file.id, processed);
          setFileStatus(file.id, "done");
        } else {
          setFileStatus(file.id, "error");
        }
      } catch {
        setFileStatus(file.id, "error");
      }
    }
    setIsProcessingAll(false);
  };

  const processedFilesCount = files.filter((f) => f.result).length;

  return (
    <ToolShell
      title="Watermark"
      description="Protect your images with text or logo watermarks"
      icon={<Stamp className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <SegmentedControl
            label="Watermark type"
            value={type}
            options={[
              { value: "text", label: "Text" },
              { value: "image", label: "Image" },
            ]}
            onChange={setType}
          />

          {type === "text" ? (
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Text</span>
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Enter watermark text"
                  className="input"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Font size</span>
                  <input
                    type="number"
                    min={12}
                    max={300}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="input"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium">Color</span>
                  <input
                    type="color"
                    value={fontColor}
                    onChange={(e) => setFontColor(e.target.value)}
                    className="h-10 w-full cursor-pointer rounded-xl border border-foreground/10 bg-foreground/5 p-1"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div>
              <span className="mb-1.5 block text-sm font-medium">Watermark image</span>
              {logoFile ? (
                <div className="flex items-center gap-3 rounded-xl bg-foreground/5 p-2.5">
                  <img
                    src={logoFile.objectUrl}
                    alt="Watermark"
                    className="size-12 rounded-lg object-contain"
                  />
                  <span className="truncate text-sm">{logoFile.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(logoFile.objectUrl);
                      setLogoFile(null);
                    }}
                    className="text-xs text-red-400 hover:text-red-300 ml-auto"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <Dropzone
                  onFiles={(incoming) => {
                    if (incoming[0]) {
                      setLogoFile({
                        id: "logo",
                        name: incoming[0].name,
                        size: incoming[0].size,
                        type: incoming[0].type,
                        format: "unknown",
                        objectUrl: URL.createObjectURL(incoming[0]),
                        file: incoming[0],
                        status: "ready",
                      });
                    }
                  }}
                  multiple={false}
                  compact
                />
              )}
              <Slider
                className="mt-4"
                label="Scale"
                min={0.05}
                max={1}
                step={0.05}
                value={scale}
                onChange={setScale}
                valueLabel={`${Math.round(scale * 100)}%`}
              />
            </div>
          )}

          <Slider
            label="Opacity"
            min={0.05}
            max={1}
            step={0.05}
            value={opacity}
            onChange={setOpacity}
            valueLabel={`${Math.round(opacity * 100)}%`}
          />

          <div>
            <span className="mb-2 block text-sm font-medium">Position</span>
            <div className="grid grid-cols-3 gap-1.5">
              {POSITIONS.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosition(pos)}
                  aria-label={pos}
                  className={cn(
                    "h-8 rounded-lg border text-xs transition-all",
                    position === pos
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-foreground/10 bg-foreground/5 text-muted hover:text-foreground"
                  )}
                >
                  <span className="mx-auto block size-1.5 rounded-full bg-current" />
                </button>
              ))}
            </div>
          </div>

          <Slider
            label="Padding"
            min={0}
            max={100}
            step={2}
            value={padding}
            onChange={setPadding}
            valueLabel={`${padding}px`}
          />

          <div className="space-y-2">
            {currentFile?.result ? (
              <Button
                className="w-full"
                onClick={() =>
                  downloadBlob(currentFile.result!.blob, currentFile.result!.fileName)
                }
              >
                <Download className="mr-2 size-4" />
                Download Watermarked Image
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={handleProcess}
                loading={state === "uploading" || state === "processing"}
                disabled={!currentFile || (type === "image" && !logoFile) || isProcessingAll}
              >
                {state === "uploading" ? (
                  <>Uploading ({progress}%)</>
                ) : state === "processing" ? (
                  <>Converting...</>
                ) : !currentFile ? (
                  <>Upload an image first</>
                ) : type === "image" && !logoFile ? (
                  <>Add a watermark image</>
                ) : (
                  <>Apply Watermark</>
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
                      downloadBlob(zipBlob, "watermarked-images.zip");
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
                  disabled={files.length === 0 || (type === "image" && !logoFile)}
                >
                  {isProcessingAll ? (
                    <>
                      Converting ({files.filter((f) => f.result).length + 1}/{files.length})
                    </>
                  ) : (
                    <>Watermark All ({files.length})</>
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
                {processedFilesCount} of {files.length} images watermarked successfully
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
                      downloadBlob(zipBlob, "watermarked-images.zip");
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

async function processForm(endpoint: string, formData: FormData) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 300_000);
  try {
    const response = await fetch(endpoint, { method: "POST", body: formData, signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) {
      let message = "Processing failed";
      try {
        const body = await response.json();
        message = body?.error?.message ?? message;
      } catch {
        // fallback
      }
      throw new Error(message);
    }
    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const match = disposition.match(/filename="?([^";]+)"?/i);
    return {
      blob,
      url: URL.createObjectURL(blob),
      fileName: match?.[1] ?? "watermarked.png",
      size: blob.size,
      width: Number(response.headers.get("X-Image-Width") ?? 0),
      height: Number(response.headers.get("X-Image-Height") ?? 0),
      originalSize: Number(response.headers.get("X-Image-Original-Size") ?? 0),
      contentType: response.headers.get("Content-Type") ?? "application/octet-stream",
    };
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}
