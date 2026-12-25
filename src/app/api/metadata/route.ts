import { NextRequest, NextResponse } from "next/server";
import { errorResponse, parseUpload } from "@/server/request";
import { getMetadata } from "@/server/image";
import { parseExifData, formatGpsCoordinates, countMetadataItems } from "@/server/exif";

import { withProcessingSlot } from "@/server/processing-admission";

export const runtime = "nodejs";
export const maxDuration = 300;

async function processRequest(request: NextRequest) {
  try {
    const { files } = await parseUpload(request);
    const file = files[0];

    const metadata = await getMetadata(file.buffer);
    const exif = await parseExifData(file.buffer);

    return NextResponse.json({
      ok: true,
      data: {
        name: file.name,
        format: metadata.format,
        size: metadata.size,
        width: metadata.width,
        height: metadata.height,
        space: metadata.space,
        channels: metadata.channels,
        density: metadata.density,
        hasAlpha: metadata.hasAlpha,
        animated: metadata.animated,
        exif: exif?.raw ?? null,
        exifCount: countMetadataItems(exif),
        hasGps: exif?.hasGps ?? false,
        gpsCoordinates: exif ? formatGpsCoordinates(exif) : null,
        cameraInfo: exif?.camera ?? null,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  return withProcessingSlot(request, () => processRequest(request));
}
