import { NextRequest } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { convertImage } from "@/server/image";
import { attachmentResponse } from "@/server/response";
import { createZip } from "@/server/zip";
import { naturalCompare, stripExtension } from "@/lib/file";
import { FORMAT_EXTENSION, SEQUENCE_TIMEOUT_MS } from "@/lib/constants";
import type { ImageFormat } from "@/types/image";

export const runtime = "nodejs";
export const maxDuration = 300;

function sequenceName(index: number, total: number, format: ImageFormat): string {
  const ext = FORMAT_EXTENSION[format];
  const pad = Math.max(4, String(total).length);
  return `frame_${String(index + 1).padStart(pad, "0")}.${ext}`;
}

export async function POST(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request, SEQUENCE_TIMEOUT_MS);

    if (files.length < 2) {
      throw new Error("Upload at least 2 frames");
    }

    const operation = (options.operation as string) ?? "webp";
    const quality = Number(options.quality ?? 80);
    const targetFormat: ImageFormat =
      operation === "avif" ? "avif" : operation === "jpg" ? "jpeg" : "webp";

    const startIndex = Math.max(0, Number(options.startIndex) || 0);
    const totalFiles = Math.max(
      startIndex + files.length,
      Number(options.totalFiles) || startIndex + files.length
    );

    const sorted = [...files].sort((a, b) => naturalCompare(a.name, b.name));

    const outputs: Array<{ name: string; buffer: Buffer }> = [];

    for (let i = 0; i < sorted.length; i++) {
      const file = sorted[i];
      const out = await convertImage(file.buffer, { format: targetFormat, quality });
      outputs.push({
        name: sequenceName(startIndex + i, totalFiles, targetFormat),
        buffer: out,
      });
    }

    const first = sorted[0];
    const base = stripExtension(first.name).replace(/_\d+$/, "");
    const zipName = `${base || "sequence"}-${targetFormat}-${Date.now()}.zip`;

    const zip = await createZip(outputs);

    return attachmentResponse([], {
      zip,
      zipName,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
