import type { ImageFormat } from "@/types/image";

export const APP_NAME = "doctor-image";

const maxUploadSizeMb = process.env.MAX_UPLOAD_SIZE || process.env.NEXT_PUBLIC_MAX_UPLOAD_SIZE;
export const MAX_UPLOAD_SIZE = (Number(maxUploadSizeMb) > 0 ? Number(maxUploadSizeMb) : 2048) * 1024 * 1024;

const maxUploadFiles = process.env.MAX_UPLOAD_FILES || process.env.NEXT_PUBLIC_MAX_UPLOAD_FILES;
export const MAX_UPLOAD_FILES = Number(maxUploadFiles) > 0 ? Number(maxUploadFiles) : 500;

const chunkFiles = process.env.NEXT_PUBLIC_BATCH_CHUNK_FILES;
export const BATCH_CHUNK_MAX_FILES = Number(chunkFiles) > 0 ? Number(chunkFiles) : 25;

const chunkBytesMb = process.env.NEXT_PUBLIC_BATCH_CHUNK_MB;
export const BATCH_CHUNK_MAX_BYTES =
  (Number(chunkBytesMb) > 0 ? Number(chunkBytesMb) : 2.5) * 1024 * 1024;

export const MAX_ROUTE_DURATION = Number(process.env.MAX_ROUTE_DURATION ?? 300);

export const BATCH_TIMEOUT_MS = MAX_ROUTE_DURATION * 1000;

export const SEQUENCE_TIMEOUT_MS = MAX_ROUTE_DURATION * 2 * 1000;

export const PROCESSING_TIMEOUT_MS = Number(
  process.env.PROCESSING_TIMEOUT_MS ?? 60_000
);

export const TEMP_FILE_TTL_MS = Number(process.env.TEMP_FILE_TTL_MS ?? 10 * 60 * 1000);

export const ALLOWED_FORMATS: ImageFormat[] = [
  "png",
  "jpeg",
  "webp",
  "avif",
  "tiff",
  "gif",
  "heif",
  "svg",
  "bmp",
  "ico",
];

export const FORMAT_MIME: Record<ImageFormat, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  tiff: "image/tiff",
  gif: "image/gif",
  heif: "image/heic",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  ico: "image/x-icon",
};

export const FORMAT_EXTENSION: Record<ImageFormat, string> = {
  png: "png",
  jpeg: "jpg",
  webp: "webp",
  avif: "avif",
  tiff: "tiff",
  gif: "gif",
  heif: "heic",
  svg: "svg",
  bmp: "bmp",
  ico: "ico",
};

export const QUALITY_OPTIONS = [100, 90, 80, 70, 60, 50, 30, 10] as const;

export const CONVERTIBLE_FORMATS: ImageFormat[] = [
  "png",
  "jpeg",
  "webp",
  "avif",
  "tiff",
  "gif",
  "heif",
  "svg",
  "bmp",
  "ico",
];

export const TOOL_DESCRIPTIONS: Record<string, string> = {
  convert: "Convert images between 10 formats",
  compress: "Optimize files without losing quality",
  resize: "Resize to exact dimensions or by percentage",
  crop: "Manual crop or use smart presets",
  rotate: "Rotate by exact angles or mirror your images",
  metadata: "Inspect EXIF, GPS and camera info, then clean your images",
  watermark: "Protect your images with text or logo watermarks",
  batch: "Convert, compress or resize hundreds of images in one go",
  sequence: "Convert frame sequences to WebP/AVIF, keeping order and names",
};
