import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { getImageInfo, resizeImage } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);
    const file = files[0];

    const width = options.width ? Number(options.width) : undefined;
    const height = options.height ? Number(options.height) : undefined;
    const percentage = options.percentage ? Number(options.percentage) : undefined;
    const fit = (options.fit as string) ?? "inside";
    if (!["contain", "cover", "fill", "inside", "outside", "stretch"].includes(fit)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Invalid resize fit.");
    }
    const maintainAspectRatio = options.maintainAspectRatio !== "false";

    if (!width && !height && !percentage) {
      throw new ApiError(400, "INVALID_OPTIONS", "Provide width, height or percentage");
    }
    if (width !== undefined && (!Number.isInteger(width) || width < 1 || width > 20000)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Width must be between 1 and 20000");
    }
    if (height !== undefined && (!Number.isInteger(height) || height < 1 || height > 20000)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Height must be between 1 and 20000");
    }
    if (percentage !== undefined && (!Number.isFinite(percentage) || percentage < 1 || percentage > 2000)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Percentage must be between 1 and 2000");
    }

    const detected = detectFormat(new Uint8Array(file.buffer));
    const outFormat: ImageFormat =
      detected === "svg" ? "png" : ((detected ?? "png") as ImageFormat);

    const result = await processSingleFile(file, async (buffer) => {
      const out = await resizeImage(buffer, {
        width,
        height,
        percentage,
        fit: fit as "contain" | "cover" | "fill" | "inside" | "outside" | "stretch",
        maintainAspectRatio,
      });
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
