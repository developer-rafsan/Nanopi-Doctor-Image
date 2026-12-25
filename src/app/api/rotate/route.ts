import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { getImageInfo, rotateImage } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);
    const file = files[0];

    const angle = Number(options.angle ?? 0) as 0 | 90 | 180 | 270;
    const flipH = options.flipH === "true";
    const flipV = options.flipV === "true";

    if (![0, 90, 180, 270].includes(angle)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Invalid rotation options");
    }

    const detected = detectFormat(new Uint8Array(file.buffer));
    const outFormat: ImageFormat =
      detected === "svg" ? "png" : ((detected ?? "png") as ImageFormat);

    const result = await processSingleFile(file, async (buffer) => {
      const out = await rotateImage(buffer, { angle, flipH, flipV });
      const outInfo = await getImageInfo(out);
      return {
        buffer: out,
        format: outFormat,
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
