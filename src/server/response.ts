import { NextResponse } from "next/server";
import { FORMAT_EXTENSION, FORMAT_MIME } from "@/lib/constants";
import { stripExtension } from "@/lib/file";
import type { ImageFormat } from "@/types/image";

export interface ResultFile {
  name: string;
  buffer: Buffer;
  format: ImageFormat;
  width?: number;
  height?: number;
  originalSize?: number;
}

export function attachmentResponse(
  files: ResultFile[],
  opts: { zip?: Buffer; zipName?: string } = {}
): NextResponse {
  if (opts.zip) {
    return new NextResponse(new Uint8Array(opts.zip), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${opts.zipName ?? "images.zip"}"`,
        "Content-Length": String(opts.zip.length),
        "Cache-Control": "no-store",
      },
    });
  }

  const file = files[0];
  const mime = FORMAT_MIME[file.format] ?? "application/octet-stream";
  const ext = FORMAT_EXTENSION[file.format];
  const baseName = `${stripExtension(file.name)}.${ext}`;

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `attachment; filename="${baseName}"`,
      "Content-Length": String(file.buffer.length),
      "Cache-Control": "no-store",
      "X-Image-Format": file.format,
      "X-Image-Width": String(file.width ?? ""),
      "X-Image-Height": String(file.height ?? ""),
      "X-Image-Original-Size": String(file.originalSize ?? ""),
    },
  });
}
