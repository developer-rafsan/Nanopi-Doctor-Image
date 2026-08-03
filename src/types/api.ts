import type { ImageFormat } from "./image";

export interface ApiSuccess<T = unknown> {
  ok: true;
  data: T;
}

export interface ApiError {
  ok: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

export interface ProcessedItem {
  name: string;
  size: number;
  format: ImageFormat;
  dataUrl: string;
}

export interface BatchResult {
  files: ProcessedItem[];
  archiveName: string;
  totalOriginal: number;
  totalProcessed: number;
}
