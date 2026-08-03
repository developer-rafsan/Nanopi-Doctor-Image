"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { RotateCw, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ResultPanel } from "@/components/result-panel";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessImage, downloadBlob } from "@/hooks/use-process-image";
import { cn } from "@/lib/cn";
import { createZipFromBlobs } from "@/lib/zip-client";

const ANGLES = [
  { value: 90, label: "90°" },
  { value: 180, label: "180°" },
  { value: 270, label: "270°" },
];

export default function RotatePage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setAllStatus, setFileResult } =
    useUploadedFiles();
  const { state, error, progress, process, reset } = useProcessImage();

  const [angle, setAngle] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;

  const hasChanges = angle !== 0 || flipH || flipV;

  const handleProcess = async () => {
    if (!currentFile) return;
    setFileStatus(currentFile.id, "processing");
    const processed = await process("/api/rotate", currentFile.file, {
      angle,
      flipH,
      flipV,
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
      const processed = await process("/api/rotate", file.file, {
        angle,
        flipH,
        flipV,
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
      title="Rotate & Flip"
      description="Rotate by exact angles or mirror your images"
      icon={<RotateCw className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <div>
            <span className="mb-2 block text-sm font-medium">Rotation</span>
            <div className="grid grid-cols-3 gap-2">
              {ANGLES.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => setAngle(angle === a.value ? 0 : (a.value as 90 | 180 | 270))}
                  className={cn(
                    "rounded-lg border py-2.5 text-sm font-medium transition-all",
                    angle === a.value
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-foreground/10 bg-foreground/5 text-muted hover:text-foreground"
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Toggle checked={flipH} onChange={setFlipH} label="Flip horizontal" />
            <Toggle checked={flipV} onChange={setFlipV} label="Flip vertical" />
          </div>

          <div className="space-y-2">
            {currentFile?.result ? (
              <Button
                className="w-full"
                onClick={() =>
                  downloadBlob(currentFile.result!.blob, currentFile.result!.fileName)
                }
              >
                <Download className="mr-2 size-4" />
                Download Rotated Image
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={handleProcess}
                loading={state === "uploading" || state === "processing"}
                disabled={!currentFile || !hasChanges || isProcessingAll}
              >
                {state === "uploading" ? (
                  <>Uploading ({progress}%)</>
                ) : state === "processing" ? (
                  <>Converting...</>
                ) : !currentFile ? (
                  <>Upload an image first</>
                ) : !hasChanges ? (
                  <>Select rotation or flip</>
                ) : (
                  <>Apply Rotation</>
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
                      downloadBlob(zipBlob, "rotated-images.zip");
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
                  disabled={files.length === 0 || !hasChanges}
                >
                  {isProcessingAll ? (
                    <>
                      Converting ({files.filter((f) => f.result).length + 1}/{files.length})
                    </>
                  ) : (
                    <>Rotate All ({files.length})</>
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
                {processedFilesCount} of {files.length} images rotated successfully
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
                      downloadBlob(zipBlob, "rotated-images.zip");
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
