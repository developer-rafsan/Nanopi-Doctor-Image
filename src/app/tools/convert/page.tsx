"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRightLeft, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { Select } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ResultPanel } from "@/components/result-panel";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessImage, downloadBlob } from "@/hooks/use-process-image";
import { CONVERTIBLE_FORMATS } from "@/lib/constants";
import { createZipFromBlobs } from "@/lib/zip-client";

export default function ConvertPage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setFileResult } =
    useUploadedFiles();
  const { state, error, progress, process, reset } = useProcessImage();

  const [format, setFormat] = useState<string>("webp");
  const [quality, setQuality] = useState(80);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;

  const formatOptions = useMemo(
    () =>
      CONVERTIBLE_FORMATS.map((f) => ({
        value: f,
        label: f === "jpeg" ? "JPEG (.jpg)" : f === "svg" ? "SVG (.svg, raster embedded)" : `${f.toUpperCase()} (.${f})`,
      })),
    []
  );

  const handleProcess = async () => {
    if (!currentFile) return;
    setFileStatus(currentFile.id, "processing");
    const processed = await process("/api/convert", currentFile.file, {
      format,
      quality,
    });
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
      const processed = await process("/api/convert", file.file, {
        format,
        quality,
      });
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
      title="Image Converter"
      description="Convert images between 10 formats with full quality control"
      icon={<ArrowRightLeft className="size-5" />}
      aside={
        <div className="card space-y-4 p-4">
          <Select
            label="Target format"
            value={format}
            options={formatOptions}
            onChange={setFormat}
          />
          <Slider
            label="Quality"
            min={10}
            max={100}
            step={10}
            value={quality}
            onChange={setQuality}
            valueLabel={`${quality}%`}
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
                Download Converted Image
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
                  <>Convert Active Image</>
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
                    downloadBlob(zipBlob, "converted-images.zip");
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
                    <>Convert All ({files.length})</>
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

          <p className="text-center text-xs text-muted">
            {currentFile?.file.size
              ? `${currentFile.name} • ${(currentFile.file.size / 1024).toFixed(1)} KB`
              : "Convert PNG, JPG, WebP, AVIF, HEIC, SVG, BMP, TIFF and more"}
          </p>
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
                {processedFilesCount} of {files.length} images converted successfully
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
                      downloadBlob(zipBlob, "converted-images.zip");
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
