import { NextResponse } from "next/server";
import type { ParsedUploadFile } from "./request";
import { ApiError } from "./request";
import { getImageInfo } from "./image";
import type { ImageFormat } from "@/types/image";
import { attachmentResponse } from "./response";

export interface SingleFileResponse {
  buffer: Buffer;
  format: ImageFormat;
  width: number;
  height: number;
  originalSize: number;
}

export async function processSingleFile(
  file: ParsedUploadFile,
  processor: (buffer: Buffer) => Promise<SingleFileResponse>
): Promise<NextResponse> {
  try {
    const result = await processor(file.buffer);
    return attachmentResponse([
      {
        name: file.name,
        buffer: result.buffer,
        format: result.format,
        width: result.width,
        height: result.height,
        originalSize: result.originalSize,
      },
    ]);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      422,
      "PROCESSING_FAILED",
      `"${file.name}": ${err instanceof Error ? err.message : "Failed to process image"}`
    );
  }
}

export async function getDimensions(buffer: Buffer): Promise<{ width: number; height: number }> {
  const info = await getImageInfo(buffer);
  return { width: info.width, height: info.height };
}
