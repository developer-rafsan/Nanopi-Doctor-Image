import { NextResponse } from "next/server";
import type { ParsedUploadFile } from "./request";
import { ApiError } from "./request";
import { detectFormat } from "@/lib/file";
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
    const actualFormat = detectFormat(new Uint8Array(result.buffer));
    return attachmentResponse([
      {
        name: file.name,
        buffer: result.buffer,
        format: actualFormat === "unknown" ? result.format : actualFormat,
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
      "Could not process this image. Check the file and selected options."
    );
  }
}
