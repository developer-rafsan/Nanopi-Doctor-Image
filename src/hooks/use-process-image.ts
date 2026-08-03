"use client";

import { useCallback, useState } from "react";
import { createZipFromBlobs, unzipBlob } from "@/lib/zip-client";
import { BATCH_CHUNK_MAX_BYTES, BATCH_CHUNK_MAX_FILES } from "@/lib/constants";

export interface ProcessOptions {
  [key: string]: string | number | boolean | undefined;
}

export interface ProcessedImage {
  blob: Blob;
  url: string;
  fileName: string;
  size: number;
  width: number;
  height: number;
  originalSize: number;
  contentType: string;
}

export interface ZipResult {
  blob: Blob;
  url: string;
  fileName: string;
}

export interface BatchFileOutcome {
  index: number;
  name: string;
  resultName?: string;
  error?: string;
}

export interface BatchProcessResult {
  blob: Blob;
  url: string;
  fileName: string;
  entries: { name: string; blob: Blob }[];
  outcomes: BatchFileOutcome[];
}

export type ProcessState = "idle" | "uploading" | "processing" | "done" | "error";

interface UseProcessImageReturn {
  state: ProcessState;
  progress: number;
  error: string | null;
  result: ProcessedImage | null;
  process: (
    endpoint: string,
    fileOrFormData: File | FormData,
    options?: ProcessOptions
  ) => Promise<ProcessedImage | null>;
  reset: () => void;
}

export function useProcessImage(): UseProcessImageReturn {
  const [state, setState] = useState<ProcessState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedImage | null>(null);

  const process = useCallback(
    (endpoint: string, fileOrFormData: File | FormData, options?: ProcessOptions) => {
      return new Promise<ProcessedImage | null>((resolve) => {
        setState("uploading");
        setProgress(0);
        setError(null);
        setResult(null);

        const file = fileOrFormData instanceof FormData ? null : fileOrFormData;
        const xhr = new XMLHttpRequest();
        const formData = fileOrFormData instanceof FormData ? fileOrFormData : new FormData();
        
        if (!(fileOrFormData instanceof FormData)) {
          formData.append("file", fileOrFormData);
          if (options) {
            for (const [key, value] of Object.entries(options)) {
              if (value !== undefined) formData.append(key, String(value));
            }
          }
        }

        // Track upload progress
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const pct = Math.round((event.loaded / event.total) * 100);
            setProgress(pct);
            if (pct === 100) {
              setState("processing");
            }
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const contentType = xhr.getResponseHeader("Content-Type") ?? "application/octet-stream";
              const blob = new Blob([xhr.response], { type: contentType });
              const contentDisposition = xhr.getResponseHeader("Content-Disposition") ?? "";
              const fileNameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
              const fileName = fileNameMatch?.[1] ?? file?.name ?? "image.png";

              const processed: ProcessedImage = {
                blob,
                url: URL.createObjectURL(blob),
                fileName,
                size: blob.size,
                width: Number(xhr.getResponseHeader("X-Image-Width") ?? 0),
                height: Number(xhr.getResponseHeader("X-Image-Height") ?? 0),
                originalSize: Number(xhr.getResponseHeader("X-Image-Original-Size") ?? file?.size ?? blob.size),
                contentType,
              };

              setResult(processed);
              setProgress(100);
              setState("done");
              resolve(processed);
            } catch {
              setError("Failed to parse response");
              setState("error");
              resolve(null);
            }
          } else {
            let message = "Processing failed";
            try {
              const enc = new TextDecoder("utf-8");
              const arr = new Uint8Array(xhr.response);
              const body = JSON.parse(enc.decode(arr));
              message = body?.error?.message ?? message;
            } catch {
              // fallback
            }
            setError(message);
            setState("error");
            resolve(null);
          }
        });

        xhr.addEventListener("error", () => {
          setError("Network error occurred");
          setState("error");
          resolve(null);
        });

        xhr.addEventListener("abort", () => {
          setError("Processing aborted");
          setState("error");
          resolve(null);
        });

        xhr.responseType = "arraybuffer";
        xhr.open("POST", endpoint);
        xhr.send(formData);
      });
    },
    []
  );

  const reset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setError(null);
    setResult(null);
  }, []);

  return { state, progress, error, result, process, reset };
}

export interface UseProcessBatchReturn {
  state: ProcessState;
  progress: number;
  error: string | null;
  result: BatchProcessResult | null;
  process: (
    endpoint: string,
    files: File[],
    options?: ProcessOptions,
    getChunkOptions?: (chunkStartIndex: number) => ProcessOptions | undefined
  ) => Promise<BatchProcessResult | null>;
  reset: () => void;
}

function splitIntoChunks(files: File[]): File[][] {
  const chunks: File[][] = [];
  let current: File[] = [];
  let currentBytes = 0;

  for (const file of files) {
    if (
      current.length > 0 &&
      (current.length >= BATCH_CHUNK_MAX_FILES ||
        currentBytes + file.size > BATCH_CHUNK_MAX_BYTES)
    ) {
      chunks.push(current);
      current = [];
      currentBytes = 0;
    }
    current.push(file);
    currentBytes += file.size;
  }

  if (current.length > 0) chunks.push(current);
  return chunks;
}

function sendBatchRequest(
  endpoint: string,
  formData: FormData,
  fileCount: number,
  onUploadProgress: (loaded: number, total: number) => void
): Promise<{ blob: Blob; indexes: number[]; fileName: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onUploadProgress(event.loaded, event.total);
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const contentType = xhr.getResponseHeader("Content-Type") ?? "application/zip";
          const disposition = xhr.getResponseHeader("Content-Disposition") ?? "";
          const match = disposition.match(/filename="?([^";]+)"?/i);
          const header = xhr.getResponseHeader("X-Batch-Indexes");
          const indexes =
            header !== null && header !== ""
              ? header
                  .split(",")
                  .map((v) => Number(v.trim()))
                  .filter((v) => Number.isInteger(v))
              : Array.from({ length: fileCount }, (_, i) => i);

          resolve({
            blob: new Blob([xhr.response], { type: contentType }),
            indexes,
            fileName: match?.[1] ?? "images.zip",
          });
        } catch {
          reject(new Error("Failed to parse zip response"));
        }
      } else {
        let message = "Batch processing failed";
        try {
          const enc = new TextDecoder("utf-8");
          const arr = new Uint8Array(xhr.response);
          const body = JSON.parse(enc.decode(arr));
          message = body?.error?.message ?? message;
        } catch {
          // fallback
        }
        reject(new Error(message));
      }
    });

    xhr.addEventListener("error", () => reject(new Error("Network error occurred")));
    xhr.addEventListener("abort", () => reject(new Error("Processing aborted")));

    xhr.responseType = "arraybuffer";
    xhr.open("POST", endpoint);
    xhr.send(formData);
  });
}

export function useProcessBatch(): UseProcessBatchReturn {
  const [state, setState] = useState<ProcessState>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchProcessResult | null>(null);

  const process = useCallback(
    (endpoint: string, files: File[], options?: ProcessOptions, getChunkOptions?: (chunkStartIndex: number) => ProcessOptions | undefined) => {
      return new Promise<BatchProcessResult | null>((resolve) => {
        setState("uploading");
        setProgress(0);
        setError(null);
        setResult(null);

        const noChunk = options?.noChunk === "true";
        const chunks = noChunk ? [files] : splitIntoChunks(files);
        const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
        const outcomes: BatchFileOutcome[] = files.map((file, index) => ({
          index,
          name: file.name,
        }));
        const collected: { name: string; blob: Blob }[] = [];
        let uploadedBytes = 0;
        let fileName = "images.zip";

        const run = async () => {
          try {
            let fileOffset = 0;

            for (const chunk of chunks) {
              const chunkStart = fileOffset;
              fileOffset += chunk.length;
              const chunkBytes = chunk.reduce((sum, f) => sum + f.size, 0);

              const formData = new FormData();
              for (const file of chunk) formData.append("files", file);
              if (options) {
                for (const [key, value] of Object.entries(options)) {
                  if (value !== undefined) formData.append(key, String(value));
                }
              }
              if (getChunkOptions) {
                const extra = getChunkOptions(chunkStart);
                if (extra) {
                  for (const [key, value] of Object.entries(extra)) {
                    if (value !== undefined) formData.append(key, String(value));
                  }
                }
              }

              let blob: Blob;
              let indexes: number[];
              try {
                const res = await sendBatchRequest(
                  endpoint,
                  formData,
                  chunk.length,
                  (loaded) => {
                    setProgress(
                      Math.min(
                        99,
                        Math.round(
                          ((uploadedBytes + loaded) / Math.max(totalBytes, 1)) * 100
                        )
                      )
                    );
                  }
                );
                blob = res.blob;
                indexes = res.indexes;
                fileName = res.fileName;
              } catch (err) {
                const message =
                  err instanceof Error ? err.message : "Batch processing failed";
                chunk.forEach((file, i) => {
                  const outcome = outcomes[chunkStart + i];
                  if (outcome) outcome.error = message;
                });
                uploadedBytes += chunkBytes;
                continue;
              }

              const entries = await unzipBlob(blob);
              indexes.forEach((fileIndex, pos) => {
                const entry = entries[pos];
                if (!entry) return;
                collected.push({ name: entry.name, blob: entry.blob });
                const outcome = outcomes[chunkStart + fileIndex];
                if (outcome) outcome.resultName = entry.name;
              });

              uploadedBytes += chunkBytes;
            }

            setState("processing");

            const seen = new Map<string, number>();
            const renamed = new Map<string, string>();
            const deduped: { name: string; blob: Blob }[] = [];

            for (const entry of collected) {
              const idx = entry.name.lastIndexOf(".");
              const stem = idx === -1 ? entry.name : entry.name.slice(0, idx);
              const ext = idx === -1 ? "" : entry.name.slice(idx);
              const count = seen.get(stem) ?? 0;
              seen.set(stem, count + 1);
              const finalName = count === 0 ? entry.name : `${stem} (${count})${ext}`;
              if (finalName !== entry.name) renamed.set(entry.name, finalName);
              deduped.push({ name: finalName, blob: entry.blob });
            }

            for (const outcome of outcomes) {
              if (outcome.resultName) {
                outcome.resultName = renamed.get(outcome.resultName) ?? outcome.resultName;
              }
            }

            if (deduped.length === 0) {
              setError("None of the uploaded files could be processed.");
              setState("error");
              resolve(null);
              return;
            }

            const mergedBlob = await createZipFromBlobs(deduped);
            const mergedUrl = URL.createObjectURL(mergedBlob);
            const batchResult: BatchProcessResult = {
              blob: mergedBlob,
              url: mergedUrl,
              fileName,
              entries: deduped,
              outcomes,
            };

            setResult(batchResult);
            setProgress(100);
            setState("done");
            resolve(batchResult);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Batch processing failed");
            setState("error");
            resolve(null);
          }
        };

        run();
      });
    },
    []
  );

  const reset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setError(null);
    setResult(null);
  }, []);

  return { state, progress, error, result, process, reset };
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
