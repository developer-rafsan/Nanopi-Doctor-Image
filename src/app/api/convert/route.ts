import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { convertImage, convertedImageDimensions } from "@/server/image";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);

    const targetFormat = (options.format as string)?.toLowerCase();
    const validFormats: ImageFormat[] = [
      "png", "jpeg", "webp", "avif", "tiff", "gif", "heif", "svg", "bmp", "ico",
    ];
    if (!validFormats.includes(targetFormat as ImageFormat)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Invalid target format");
    }

    if (options.quality !== undefined && !Number.isFinite(Number(options.quality))) throw new ApiError(400, "INVALID_OPTIONS", "Invalid quality.");
    const quality = options.quality ? Math.min(100, Math.max(1, Number(options.quality))) : undefined;
    const file = files[0];

    const result = await processSingleFile(file, async (buffer) => {
      const out = await convertImage(buffer, {
        format: targetFormat as ImageFormat,
        quality,
      });
      const outInfo = await convertedImageDimensions(out, targetFormat as ImageFormat);
      return {
        buffer: out,
        format: targetFormat as ImageFormat,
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
