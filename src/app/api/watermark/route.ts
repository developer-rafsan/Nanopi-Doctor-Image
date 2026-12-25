import { NextRequest } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { addImageWatermark, addTextWatermark, getImageInfo } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);
    const mainFile = files[0];
    const watermarkImage = files[1];

    const opacity = Math.min(1, Math.max(0, Number(options.opacity ?? 0.5)));
    const position = (options.position as string) ?? "bottom-right";
    const padding = Math.max(0, Math.min(500, Number(options.padding ?? 16)));
    const scale = Math.min(2, Math.max(0.01, Number(options.scale ?? 1)));

    const detected = detectFormat(new Uint8Array(mainFile.buffer));
    const outFormat: ImageFormat =
      detected === "svg" ? "png" : ((detected ?? "png") as ImageFormat);

    const result = await processSingleFile(mainFile, async (buffer) => {
      let out: Buffer;
      if (watermarkImage) {
        out = await addImageWatermark(buffer, {
          imageData: watermarkImage.buffer,
          opacity,
          position: position as never,
          padding,
          scale,
        });
      } else {
        const text = (options.text as string) ?? "";
        out = await addTextWatermark(buffer, {
          text,
          fontColor: (options.fontColor as string) ?? "#ffffff",
          fontSize: options.fontSize ? Number(options.fontSize) : undefined,
          opacity,
          position: position as never,
          padding,
          scale,
        });
      }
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
