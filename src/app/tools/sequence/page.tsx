"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Film, Download } from "lucide-react";
import { ToolShell } from "@/components/tool-shell";
import { Dropzone } from "@/components/dropzone";
import { FileList } from "@/components/file-list";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { useUploadedFiles } from "@/hooks/use-uploaded-files";
import { useProcessBatch, downloadBlob } from "@/hooks/use-process-image";
import { naturalCompare } from "@/lib/file";
import { formatBytes } from "@/lib/format";

type Target = "webp" | "avif" | "jpeg";

export default function SequencePage() {
  const { files, readyFiles, addFiles, removeFile, clearAll, setAllStatus, setFileStatus } =
    useUploadedFiles();
  const { state, error, result, process, reset } = useProcessBatch();

  const [target, setTarget] = useState<Target>("webp");
  const [quality, setQuality] = useState(80);

  const handleProcess = async () => {
    if (readyFiles.length < 2) return;
    setAllStatus("processing");
    const sorted = [...readyFiles].sort((a, b) => naturalCompare(a.name, b.name));
    const sortedFiles = sorted.map((f) => f.file);
    const zipResult = await process(
      "/api/sequence",
      sortedFiles,
      {
        operation: target,
        quality,
      },
      (chunkStartIndex) => ({
        startIndex: String(chunkStartIndex),
        totalFiles: String(sortedFiles.length),
      })
    );
    if (zipResult) {
      sorted.forEach((file, index) => {
        const outcome = zipResult.outcomes[index];
        setFileStatus(file.id, outcome?.resultName ? "done" : "error", outcome?.error);
      });
    } else {
      setAllStatus("error");
    }
  };

  return (
    <ToolShell
      title="Image Sequence Optimizer"
      description="Convert frame sequences to WebP/AVIF, keeping order and names"
      icon={<Film className="size-5" />}
      aside={
        <div className="card space-y-5 p-4">
          <SegmentedControl
            label="Target format"
            value={target}
            onChange={setTarget}
            options={[
              { value: "webp", label: "WebP" },
              { value: "avif", label: "AVIF" },
              { value: "jpeg", label: "JPG" },
            ]}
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

          <div className="rounded-xl bg-foreground/5 p-3 text-xs text-muted">
            Frames are sorted naturally (frame_0001, frame_0002 … frame_0010) and renamed
            sequentially as <code className="font-mono text-accent">frame_0001.{target}</code>.
          </div>

          <Button
            className="w-full"
            onClick={handleProcess}
            loading={state === "uploading" || state === "processing"}
            disabled={readyFiles.length < 2}
          >
            {readyFiles.length < 2
              ? "Upload at least 2 frames"
              : `Optimize ${readyFiles.length} frames → ${target.toUpperCase()}`}
          </Button>

          {state === "done" && result && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <Button
                className="w-full"
                onClick={() => downloadBlob(result.blob, result.fileName)}
              >
                <Download className="mr-2 size-4" />
                Download ZIP
              </Button>
              <p className="truncate text-center text-xs text-muted">
                {result.fileName} • {formatBytes(result.blob.size)}
              </p>
            </motion.div>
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
              {files.length} frames • kept in original order
            </p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" disabled={state === "uploading" || state === "processing"} onClick={() => { reset(); clearAll(); }}>
                Clear all
              </Button>
              <Button variant="ghost" size="sm" disabled={state === "uploading" || state === "processing"} onClick={() => { reset(); clearAll(); }}>
                New sequence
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
