"use client";

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import { Info, Download, Trash2 } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { Button } from "@/components/ui/button";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { downloadBlob } from "@/hooks/use-process-image";
import { formatBytes } from "@/lib/format";
import { createZipFromBlobs } from "@/lib/zip-client";

interface MetadataData {
  name: string;
  format: string;
  size: number;
  width: number;
  height: number;
  space?: string;
  channels?: number;
  density?: number;
  hasAlpha: boolean;
  animated: boolean;
  exif: Record<string, unknown> | null;
  exifCount: number;
  hasGps: boolean;
  gpsCoordinates: string | null;
  cameraInfo: Record<string, unknown> | null;
}

type RemoveMode = "all" | "gps" | "camera";

const REMOVE_MODES: Array<{ value: RemoveMode; label: string; description: string }> = [
  { value: "all", label: "Remove all metadata", description: "Strip EXIF, GPS, camera & all tags" },
  { value: "gps", label: "Remove GPS only", description: "Delete location coordinates" },
  { value: "camera", label: "Remove camera only", description: "Delete camera & lens info" },
];

export default function MetadataPage() {
  const { files, addFiles, removeFile, clearAll, setFileStatus, setFileResult } = useUploadedFiles();
  const [metadatas, setMetadatas] = useState<Record<string, MetadataData>>({});
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removeMode, setRemoveMode] = useState<RemoveMode>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isProcessingAll, setIsProcessingAll] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stripProgress, setStripProgress] = useState(0);

  const currentFile = files.find((f) => f.id === activeId) || files[0] || null;
  const currentMetadata = currentFile ? metadatas[currentFile.id] : null;

  const inspect = useCallback(async () => {
    if (!currentFile) return;
    setLoading(true);
    setProgress(0);
    setError(null);
    try {
      const body = await new Promise<{ data: MetadataData }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("file", currentFile.file);

        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            setProgress(Math.round((event.loaded / event.total) * 100));
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error("Failed to parse response"));
            }
          } else {
            let message = "Failed to read metadata";
            try {
              const body = JSON.parse(xhr.responseText);
              message = body?.error?.message ?? message;
            } catch {}
            reject(new Error(message));
          }
        });

        xhr.addEventListener("error", () => reject(new Error("Network error")));
        xhr.addEventListener("timeout", () => reject(new Error("Metadata inspection timed out.")));
        xhr.open("POST", "/api/metadata");
        xhr.timeout = 300_000;
        xhr.send(formData);
      });

      setMetadatas((prev) => ({ ...prev, [currentFile.id]: body.data }));
      setFileStatus(currentFile.id, "done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read metadata");
    } finally {
      setLoading(false);
    }
  }, [currentFile, setFileStatus]);

  const strip = useCallback(async () => {
    if (!currentFile) return;
    setProcessing(true);
    setStripProgress(0);
    setError(null);
    try {
      const result = await new Promise<{ blob: Blob; fileName: string; contentType: string } | null>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("file", currentFile.file);
        formData.append("mode", removeMode);

        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            setStripProgress(Math.round((event.loaded / event.total) * 100));
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const contentType = xhr.getResponseHeader("Content-Type") ?? "application/octet-stream";
            const blob = new Blob([xhr.response], { type: contentType });
            const disposition = responseHeaderFilename(xhr.getResponseHeader("Content-Disposition"));
            resolve({
              blob,
              fileName: disposition ?? `stripped-${currentFile.name}`,
              contentType,
            });
          } else {
            let message = "Failed to strip metadata";
            try {
              const enc = new TextDecoder("utf-8");
              const arr = new Uint8Array(xhr.response);
              const body = JSON.parse(enc.decode(arr));
              message = body?.error?.message ?? message;
            } catch {}
            reject(new Error(message));
          }
        });

        xhr.addEventListener("error", () => reject(new Error("Network error")));
        xhr.responseType = "arraybuffer";
        xhr.open("POST", "/api/strip-metadata");
        xhr.send(formData);
      });

      if (result) {
        setFileResult(currentFile.id, {
          blob: result.blob,
          url: URL.createObjectURL(result.blob),
          fileName: result.fileName,
          size: result.blob.size,
          width: 0,
          height: 0,
          originalSize: currentFile.file.size,
          contentType: result.contentType,
        });
        setFileStatus(currentFile.id, "done");
        downloadBlob(result.blob, result.fileName);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to strip metadata");
    } finally {
      setProcessing(false);
    }
  }, [currentFile, removeMode, setFileResult, setFileStatus]);

  const stripAll = useCallback(async () => {
    if (files.length === 0) return;
    setIsProcessingAll(true);
    setError(null);
    try {
      const processed: { name: string; blob: Blob }[] = [];
      for (const file of files) {
        setFileStatus(file.id, "processing");
        setStripProgress(0);

        const result = await new Promise<{ blob: Blob; fileName: string; contentType: string } | null>((resolve) => {
          const xhr = new XMLHttpRequest();
          const formData = new FormData();
          formData.append("file", file.file);
          formData.append("mode", removeMode);

          xhr.upload.addEventListener("progress", (event) => {
            if (event.lengthComputable) {
              setStripProgress(Math.round((event.loaded / event.total) * 100));
            }
          });

          xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              const contentType = xhr.getResponseHeader("Content-Type") ?? "application/octet-stream";
              const blob = new Blob([xhr.response], { type: contentType });
              const disposition = responseHeaderFilename(xhr.getResponseHeader("Content-Disposition"));
              resolve({
                blob,
                fileName: disposition ?? `stripped-${file.name}`,
                contentType,
              });
            } else {
              resolve(null);
            }
          });

          xhr.addEventListener("error", () => resolve(null));
          xhr.responseType = "arraybuffer";
          xhr.open("POST", "/api/strip-metadata");
          xhr.send(formData);
        });

        if (result) {
          const resultItem = {
            blob: result.blob,
            url: URL.createObjectURL(result.blob),
            fileName: result.fileName,
            size: result.blob.size,
            width: 0,
            height: 0,
            originalSize: file.file.size,
            contentType: result.contentType,
          };
          setFileResult(file.id, resultItem);
          setFileStatus(file.id, "done");
          processed.push({ name: result.fileName, blob: result.blob });
        } else {
          setFileStatus(file.id, "error");
        }
      }

      if (processed.length > 0) {
        const zipBlob = await createZipFromBlobs(processed);
        downloadBlob(zipBlob, "cleaned-images.zip");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to strip metadata");
    } finally {
      setIsProcessingAll(false);
    }
  }, [files, removeMode, setFileResult, setFileStatus]);

  const processedFilesCount = files.filter((f) => f.result).length;

  return (
    <ToolShell
      title="Image Metadata"
      description="Inspect EXIF, GPS and camera info, then clean your images"
      icon={<Info className="size-5" />}
      aside={
        currentFile && (
          <div className="card space-y-4 p-4">
            <Button className="w-full" onClick={inspect} loading={loading} disabled={isProcessingAll || processing}>
              {loading ? (
                <>Loading ({progress}%)</>
              ) : (
                <>
                  <Info className="size-4" />
                  View metadata
                </>
              )}
            </Button>
            <div className="space-y-2">
              {REMOVE_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setRemoveMode(mode.value)}
                  className="w-full rounded-xl border p-3 text-left transition-all data-[active=true]:border-accent data-[active=true]:bg-accent/10"
                  data-active={removeMode === mode.value}
                >
                  <p className="text-sm font-medium">{mode.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{mode.description}</p>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <Button
                variant="secondary"
                className="w-full"
                onClick={strip}
                loading={processing}
                disabled={isProcessingAll}
              >
                {processing ? (
                  <>Cleaning ({stripProgress}%)</>
                ) : (
                  <>
                    <Trash2 className="size-4" />
                    Clean Active Image
                  </>
                )}
              </Button>

              {files.length > 1 && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={stripAll}
                  loading={isProcessingAll}
                  disabled={processing}
                >
                  {isProcessingAll ? (
                    <>
                      Cleaning ({files.filter((f) => f.result).length + 1}/{files.length})
                    </>
                  ) : (
                    <>Clean All ({files.length})</>
                  )}
                </Button>
              )}
            </div>
          </div>
        )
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
                {processedFilesCount} of {files.length} images cleaned successfully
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
                      downloadBlob(zipBlob, "cleaned-images.zip");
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
                    setMetadatas({});
                    clearAll();
                  }}
                >
                  Clear all
                </Button>
              </div>
            </div>
          )}

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl bg-red-500/10 p-3 text-sm text-red-500"
            >
              {error}
            </motion.p>
          )}

          {!currentMetadata && !loading && (
            <div className="card p-6 text-center text-sm text-muted">
              Select an image from the list and click <span className="font-semibold text-foreground">View metadata</span> to inspect its EXIF, GPS and camera information.
            </div>
          )}

          {loading && (
            <div className="card flex items-center justify-center p-10">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                className="size-6 rounded-full border-2 border-accent/30 border-t-accent"
              />
            </div>
          )}

          {currentMetadata && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <MetaTile label="Format" value={currentMetadata.format.toUpperCase()} />
                <MetaTile label="Dimensions" value={`${currentMetadata.width}×${currentMetadata.height}`} />
                <MetaTile label="File size" value={formatBytes(currentMetadata.size)} />
                <MetaTile label="Color space" value={currentMetadata.space ?? "—"} />
                <MetaTile label="Channels" value={String(currentMetadata.channels ?? "—")} />
                <MetaTile label="Alpha" value={currentMetadata.hasAlpha ? "Yes" : "No"} />
                <MetaTile label="Animated" value={currentMetadata.animated ? "Yes" : "No"} />
                <MetaTile label="Density" value={currentMetadata.density ? `${currentMetadata.density} DPI` : "—"} />
                <MetaTile label="Metadata tags" value={String(currentMetadata.exifCount)} />
              </div>

              {currentMetadata.hasGps && (
                <div className="card border-l-2 border-red-500/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-red-500">GPS location detected</p>
                  </div>
                  {currentMetadata.gpsCoordinates && (
                    <p className="mt-1 font-mono text-sm">{currentMetadata.gpsCoordinates}</p>
                  )}
                </div>
              )}

              {currentMetadata.exif && (
                <div className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-foreground/10 p-4">
                    <h3 className="font-semibold">EXIF data ({currentFile.name})</h3>
                    <Button variant="ghost" size="sm" onClick={() => {
                      setMetadatas((previous) => {
                        const next = { ...previous };
                        delete next[currentFile.id];
                        return next;
                      });
                    }}>
                      Clear Info
                    </Button>
                  </div>
                  <div className="max-h-96 overflow-y-auto p-4">
                    <KeyValueTable data={currentMetadata.exif} />
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      )}
    </ToolShell>
  );
}

function responseHeaderFilename(disposition: string | null): string | null {
  if (!disposition) return null;
  const match = disposition.match(/filename="?([^";]+)"?/i);
  return match?.[1] ?? null;
}

function MetaTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 truncate font-mono text-sm font-semibold">{value}</p>
    </div>
  );
}

function KeyValueTable({ data }: { data: Record<string, unknown> }) {
  return (
    <table className="w-full text-sm">
      <tbody>
        {Object.entries(data)
          .slice(0, 100)
          .map(([key, value]) => (
            <tr key={key} className="border-b border-foreground/5 last:border-0">
              <td className="py-1.5 pr-4 font-medium text-muted">{key}</td>
              <td className="break-all py-1.5 font-mono">{formatValue(value)}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
