import { NextRequest } from "next/server";
import { ApiError, errorResponse, parseUpload } from "@/server/request";
import { convertImage, resizeImage } from "@/server/image";
import { attachmentResponse } from "@/server/response";
import { createZip, dedupeNames } from "@/server/zip";
import { detectFormat, stripExtension } from "@/lib/file";
import { BATCH_TIMEOUT_MS, FORMAT_EXTENSION } from "@/lib/constants";
import type { ImageFormat } from "@/types/image";

export const runtime = "nodejs";
export const maxDuration = 300;


interface BatchFileResult {
  name: string;
  buffer: Buffer;
  format: ImageFormat;
}

export async function POST(request: NextRequest) {
  try {
    const { files, options } = await parseUpload(request, BATCH_TIMEOUT_MS);

    const doConvert = options.doConvert === "true";
    const doCompress = options.doCompress === "true";
    const doResize = options.doResize === "true";

    if (!doConvert && !doCompress && !doResize) {
      throw new ApiError(400, "INVALID_OPERATION", "Select at least one operation");
    }

    const targetFormat = (options.format as string)?.toLowerCase() as ImageFormat;
    const quality = Number(options.quality ?? 80);
    const width = Number(options.width);

    const results: BatchFileResult[] = [];
    const succeededIndices: number[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const detected = detectFormat(new Uint8Array(file.buffer));
        const sourceFormat =
          detected === "svg" ? "png" : ((detected ?? "png") as ImageFormat);

        let out = file.buffer;
        let outFormat = sourceFormat;

        if (doResize) {
          out = await resizeImage(out, {
            width,
            fit: "inside",
            maintainAspectRatio: true,
          });
        }

        if (doConvert) {
          out = await convertImage(out, { format: targetFormat, quality });
          outFormat = targetFormat;
        } else if (doCompress) {
          out = await convertImage(out, { format: sourceFormat, quality });
          outFormat = sourceFormat;
        }

        const ext = FORMAT_EXTENSION[outFormat];
        const name = `${stripExtension(file.name)}.${ext}`;
        results.push({ name, buffer: out, format: outFormat });
        succeededIndices.push(i);
      } catch (err) {
        console.error(`[imageforge] batch skip "${file.name}":`, err);
      }
    }

    if (results.length === 0) {
      throw new ApiError(
        422,
        "PROCESSING_FAILED",
        "None of the uploaded images could be processed."
      );
    }

    const deduped = dedupeNames(results.map((r) => r.name));

    const zip = await createZip(
      results.map((r, i) => ({ name: deduped[i], buffer: r.buffer }))
    );

    const zipName = `imageforge-batch-${Date.now()}.zip`;
    const res = attachmentResponse([], { zip, zipName });
    res.headers.set("X-Batch-Indexes", succeededIndices.join(","));
    return res;
  } catch (err) {
    return errorResponse(err);
  }
}
