import exifr from "exifr";
import piexif from "piexifjs";
import sharp from "sharp";

export type MetadataMode = "all" | "gps" | "camera";

const CAMERA_TAGS = new Set([
  "Make", "Model", "Software", "LensModel", "LensMake", "LensSpecification",
  "Photographer", "Copyright", "Artist", "ImageDescription", "XPTitle",
  "XPComment", "XPAuthor", "XPKeywords", "XPSubject", "UserComment",
]);

export interface ParsedExif {
  raw: Record<string, unknown>;
  gps: Record<string, unknown> | null;
  camera: Record<string, unknown>;
  hasGps: boolean;
  hasCamera: boolean;
}

export async function parseExifData(buffer: Buffer): Promise<ParsedExif | null> {
  try {
    const all = (await exifr.parse(buffer, {
      mergeOutput: true,
      translateKeys: true,
      reviveValues: true,
      tiff: true,
      exif: true,
      gps: true,
      interop: true,
      xmp: true,
      icc: false,
    })) as Record<string, unknown> | undefined;

    if (!all || Object.keys(all).length === 0) return null;

    const gpsKeys = ["latitude", "longitude", "altitude", "GPSLatitude", "GPSLongitude", "GPSAltitude"];

    const gps: Record<string, unknown> = {};
    for (const key of Object.keys(all)) {
      if (key.toLowerCase().startsWith("gps") || gpsKeys.includes(key)) {
        gps[key] = all[key];
      }
    }

    const camera: Record<string, unknown> = {};
    for (const key of Object.keys(all)) {
      if (CAMERA_TAGS.has(key) || key.startsWith("Lens") || key === "FNumber" || key === "ISOSpeedRatings" || key === "ExposureTime" || key === "FocalLength") {
        camera[key] = all[key];
      }
    }

    return {
      raw: all,
      gps: Object.keys(gps).length > 0 ? gps : null,
      camera,
      hasGps: Object.keys(gps).length > 0,
      hasCamera: Object.keys(camera).length > 0,
    };
  } catch {
    return null;
  }
}

export function formatGpsCoordinates(exif: ParsedExif): string | null {
  if (!exif.gps) return null;
  const lat = exif.gps.latitude;
  const lon = exif.gps.longitude;
  if (typeof lat === "number" && typeof lon === "number") {
    return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  }
  return null;
}

function removeJpegTags(buffer: Buffer, mode: MetadataMode): Buffer {
  try {
    const jpegData = buffer.toString("binary");
    const exifObj = piexif.load(jpegData);

    if (mode === "all") {
      piexif.remove(jpegData);
      return buffer;
    }

    if (mode === "gps" && exifObj.GPS) {
      exifObj.GPS = {};
    }
    if (mode === "camera") {
      if (exifObj["0th"]) {
        for (const key of Object.keys(exifObj["0th"])) {
          const tagName = piexif.Tags["0th"]?.[Number(key)];
          if (CAMERA_TAGS.has(tagName ?? "")) {
            delete exifObj["0th"][key];
          }
        }
      }
      if (exifObj.Exif) {
        for (const key of Object.keys(exifObj.Exif)) {
          const tagName = piexif.Tags.Exif?.[Number(key)];
          if (CAMERA_TAGS.has(tagName ?? "")) {
            delete exifObj.Exif[key];
          }
        }
      }
    }

    const exifBytes = piexif.dump(exifObj);
    return Buffer.from(piexif.insert(exifBytes, jpegData), "binary");
  } catch {
    return buffer;
  }
}

export async function removeMetadata(
  buffer: Buffer,
  format: string,
  mode: MetadataMode
): Promise<Buffer> {
  if (format === "jpeg" || format === "jpg") {
    return removeJpegTags(buffer, mode);
  }

  const outFormat = format as string;
  const valid: string[] = ["png", "jpeg", "webp", "avif", "tiff", "gif", "heif"];
  const target = valid.includes(outFormat) ? (outFormat as "png" | "jpeg" | "webp" | "avif" | "tiff" | "gif" | "heif") : "png";

  return sharp(buffer, { animated: true }).toFormat(target).toBuffer();
}

export function countMetadataItems(exif: ParsedExif | null): number {
  if (!exif) return 0;
  return Object.keys(exif.raw).length;
}
