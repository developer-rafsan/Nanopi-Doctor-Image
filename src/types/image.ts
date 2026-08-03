export type ImageFormat =
  | "png"
  | "jpeg"
  | "webp"
  | "avif"
  | "tiff"
  | "gif"
  | "heif"
  | "svg"
  | "bmp"
  | "ico";

export type ToolId =
  | "convert"
  | "compress"
  | "resize"
  | "crop"
  | "rotate"
  | "metadata"
  | "watermark"
  | "batch"
  | "sequence";

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  format: ImageFormat | "unknown";
  objectUrl: string;
  file: File;
  width?: number;
  height?: number;
  status: "ready" | "processing" | "done" | "error";
  error?: string;
  result?: {
    blob: Blob;
    url: string;
    fileName: string;
    size: number;
    width: number;
    height: number;
    originalSize: number;
    contentType: string;
  };
}

export interface ProcessedResult {
  fileName: string;
  format: ImageFormat;
  size: number;
  width: number;
  height: number;
  buffer: Buffer;
  meta?: Record<string, unknown>;
}

export interface ProcessingOptions {
  quality?: number;
  [key: string]: unknown;
}
