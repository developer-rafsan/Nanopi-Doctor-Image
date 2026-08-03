import { NextRequest } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { compressImage, getImageInfo } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);

    const quality = Number(options.quality ?? 80);
    const clamped = Math.min(100, Math.max(1, quality));
    const file = files[0];

    const detected = detectFormat(new Uint8Array(file.buffer));
    const sourceFormat: ImageFormat =
      detected === "svg" || detected === "gif" ? "png" : (detected as ImageFormat) ?? "png";

    const result = await processSingleFile(file, async (buffer) => {
      const out = await compressImage(buffer, clamped, sourceFormat);
      const outInfo = await getImageInfo(out);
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
