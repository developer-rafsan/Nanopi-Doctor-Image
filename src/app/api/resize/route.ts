import { NextRequest } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { processSingleFile } from "@/server/runner";
import { getImageInfo, resizeImage } from "@/server/image";
import { detectFormat } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request);
    const file = files[0];

    const width = options.width ? Number(options.width) : undefined;
    const height = options.height ? Number(options.height) : undefined;
    const percentage = options.percentage ? Number(options.percentage) : undefined;
    const fit = (options.fit as string) ?? "inside";
    const maintainAspectRatio = options.maintainAspectRatio !== "false";

    if (!width && !height && !percentage) {
      throw new Error("Provide width, height or percentage");
    }
    if (width !== undefined && (width < 1 || width > 20000)) {
      throw new Error("Width must be between 1 and 20000");
    }
    if (height !== undefined && (height < 1 || height > 20000)) {
      throw new Error("Height must be between 1 and 20000");
    }
    if (percentage !== undefined && (percentage < 1 || percentage > 2000)) {
      throw new Error("Percentage must be between 1 and 2000");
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
