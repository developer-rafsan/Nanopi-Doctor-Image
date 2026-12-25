import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { cropImage, getImageInfo } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);
    const file = files[0];

    const preset = ["center", "square", "social"].includes(options.preset as string)
      ? (options.preset as "center" | "square" | "social")
      : undefined;

    const width = options.width ? Number(options.width) : undefined;
    const height = options.height ? Number(options.height) : undefined;
    const left = options.left ? Number(options.left) : undefined;
    const top = options.top ? Number(options.top) : undefined;

    if (!preset && (!width || !height)) {
      throw new ApiError(400, "INVALID_OPTIONS", "Provide crop dimensions or select a preset");
    }

    const detected = detectFormat(new Uint8Array(file.buffer));
    const outFormat: ImageFormat =
      detected === "svg" ? "png" : ((detected ?? "png") as ImageFormat);

    const result = await processSingleFile(file, async (buffer) => {
      const out = await cropImage(buffer, { left, top, width, height, preset });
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
