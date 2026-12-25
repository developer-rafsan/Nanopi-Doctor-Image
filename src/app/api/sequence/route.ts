import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { convertImage } from "@/server/image";
import { attachmentResponse } from "@/server/response";
import { createZip } from "@/server/zip";
import { naturalCompare, stripExtension } from "@/lib/file";
import { FORMAT_EXTENSION, SEQUENCE_TIMEOUT_MS } from "@/lib/constants";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

function sequenceName(index: number, total: number, format: ImageFormat): string {
  const ext = FORMAT_EXTENSION[format];
  const pad = Math.max(4, String(total).length);
  return `frame_${String(index + 1).padStart(pad, "0")}.${ext}`;
}

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request, SEQUENCE_TIMEOUT_MS);

    // A valid multi-frame sequence can have a final chunk of one frame.
    const declaredTotal = Number(options.totalFiles ?? files.length);
    if (!Number.isSafeInteger(declaredTotal) || declaredTotal < 2 || declaredTotal < files.length) {
      throw new ApiError(400, "INVALID_OPTIONS", "Upload at least 2 frames");
    }

    const operation = (options.operation as string) ?? "webp";
    const quality = Number(options.quality ?? 80);
    const targetFormat: ImageFormat =
      operation === "avif" ? "avif" : (operation === "jpg" || operation === "jpeg") ? "jpeg" : "webp";

    const startIndex = Number(options.startIndex ?? 0);
    if (!Number.isSafeInteger(startIndex) || startIndex < 0 || startIndex + files.length > declaredTotal) {
      throw new ApiError(400, "INVALID_OPTIONS", "Invalid sequence frame range.");
    }
    const totalFiles = declaredTotal;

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

export async function POST(request: NextRequest) {
  return withProcessingSlot(request, () => processRequest(request));
}
