import { NextRequest } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { getImageInfo } from "@/server/image";
import { removeMetadata, type MetadataMode } from "@/server/exif";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);
    const file = files[0];

    const mode = (["all", "gps", "camera"] as string[]).includes(options.mode as string)
      ? (options.mode as MetadataMode)
      : "all";

    const detected = detectFormat(new Uint8Array(file.buffer));
    const sourceFormat = detected === "svg" ? "png" : ((detected ?? "png") as ImageFormat);

    const result = await processSingleFile(file, async (buffer) => {
      const out = await removeMetadata(buffer, sourceFormat, mode);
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

export async function POST(request: NextRequest) {
  return withProcessingSlot(request, () => processRequest(request));
}
