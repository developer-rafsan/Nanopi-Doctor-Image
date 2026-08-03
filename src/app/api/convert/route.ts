import { NextRequest } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { convertImage, getImageInfo } from "@/server/image";
import type { ImageFormat } from "@/types/image";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);

    const targetFormat = (options.format as string)?.toLowerCase();
    const validFormats: ImageFormat[] = [
      "png", "jpeg", "webp", "avif", "tiff", "gif", "heif", "svg", "bmp", "ico",
    ];
    if (!validFormats.includes(targetFormat as ImageFormat)) {
      throw new Error("Invalid target format");
    }

    const quality = options.quality ? Math.min(100, Math.max(1, Number(options.quality))) : undefined;
    const file = files[0];

    const result = await processSingleFile(file, async (buffer) => {
      const out = await convertImage(buffer, {
        format: targetFormat as ImageFormat,
        quality,
      });
      const outInfo = await getImageInfo(out);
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
