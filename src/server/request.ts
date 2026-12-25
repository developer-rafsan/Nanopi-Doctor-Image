import { NextRequest, NextResponse } from "next/server";
import { MAX_UPLOAD_FILES, MAX_UPLOAD_SIZE, PROCESSING_TIMEOUT_MS } from "@/lib/constants";
import { detectFormat, extensionToFormat, getExtension, isAllowedFormat, mimeToFormat, sanitizeFileName, validateFile } from "@/lib/file";
import { rateLimit } from "./security";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
  }
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { ok: false, error: { code: error.code, message: error.message } },
      { status: error.status }
    );
  }

  // SDK errors can include private filenames, filesystem paths, or metadata.
  console.error("[doctor-image] Unexpected processing error:", error instanceof Error ? error.name : "UnknownError");
  return NextResponse.json(
    { ok: false, error: { code: "INTERNAL", message: "Could not process the request. Please try again." } },
    { status: 500 }
  );
}

export interface ParsedUploadFile {
  name: string;
  buffer: Buffer;
  originalFormat: string;
}

export interface ParsedUpload {
  files: ParsedUploadFile[];
  options: Record<string, unknown>;
}

export async function parseUpload(
  request: NextRequest,
  timeoutMs = PROCESSING_TIMEOUT_MS
): Promise<ParsedUpload> {
  const rl = rateLimit(request);
  if (!rl.ok) {
    throw new ApiError(429, "RATE_LIMITED", `Too many requests. Retry in ${rl.retryAfter}s.`);
  }

  const deadline = Date.now() + timeoutMs;
  let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
  let formData: FormData;
  try {
    formData = await Promise.race([
      request.formData(),
      new Promise<never>((_, reject) => {
        timeoutTimer = setTimeout(() => reject(new ApiError(408, "TIMEOUT", "Upload took too long.")), timeoutMs);
      }),
    ]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "INVALID_UPLOAD", "Failed to parse upload. File may be corrupted.");
  } finally {
    if (timeoutTimer) clearTimeout(timeoutTimer);
  }

  const files: ParsedUploadFile[] = [];
  const options: Record<string, unknown> = {};

  for (const [key, value] of formData.entries()) {
    if (Date.now() >= deadline) throw new ApiError(408, "TIMEOUT", "Upload took too long.");
    if (value instanceof File) {
      if (files.length >= MAX_UPLOAD_FILES) {
        throw new ApiError(400, "TOO_MANY_FILES", `Maximum ${MAX_UPLOAD_FILES} files allowed.`);
      }

      const name = sanitizeFileName(value.name);
      if (value.size > MAX_UPLOAD_SIZE) {
        throw new ApiError(413, "FILE_TOO_LARGE", `"${name}" exceeds the configured maximum upload size.`);
      }
      const buffer = Buffer.from(await value.arrayBuffer());
      if (Date.now() >= deadline) throw new ApiError(408, "TIMEOUT", "Upload took too long.");
      const validation = validateFile(buffer);
      if (!validation.ok) {
        throw new ApiError(400, "INVALID_FILE", `"${name}": ${validation.reason}`);
      }

      const detected = detectFormat(new Uint8Array(buffer));
      const byExt = extensionToFormat(getExtension(value.name));
      const byMime = mimeToFormat(value.type);
      const candidates = [detected, byExt, byMime];
      const originalFormat = candidates.find((f) => f !== "unknown") ?? "unknown";

      if (!isAllowedFormat(detected) && !isAllowedFormat(byExt)) {
        throw new ApiError(415, "UNSUPPORTED_FORMAT", `"${name}": unsupported format`);
      }

      files.push({
        name,
        buffer,
        originalFormat: originalFormat ?? "unknown",
      });
    } else if (typeof value === "string") {
      options[key] = value;
    }
  }

  if (files.length === 0) {
    throw new ApiError(400, "NO_FILES", "No valid image files were uploaded.");
  }

  return { files, options };
}
