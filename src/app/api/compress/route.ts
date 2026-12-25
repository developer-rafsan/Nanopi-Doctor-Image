import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { compressImage, convertedImageDimensions } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);

    const quality = Number(options.quality ?? 80);
    if (!Number.isFinite(quality)) throw new ApiError(400, "INVALID_OPTIONS", "Invalid quality.");
    const clamped = Math.min(100, Math.max(1, quality));
    const file = files[0];

    const detected = detectFormat(new Uint8Array(file.buffer));
    const sourceFormat: ImageFormat =
      detected === "svg" || detected === "gif" ? "png" : (detected as ImageFormat) ?? "png";

    const result = await processSingleFile(file, async (buffer) => {
      const out = await compressImage(buffer, clamped, sourceFormat);
      const outInfo = await convertedImageDimensions(out, sourceFormat);
      return {
        buffer: out,
        format: sourceFormat,
        width: outInfo.width,
        height: outInfo.height,
        originalSize: buffer.length,
      };
    });

    return result;
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  return withProcessingSlot(request, () => processRequest(request));
}
