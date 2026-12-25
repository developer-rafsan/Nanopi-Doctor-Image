import { ALLOWED_FORMATS, FORMAT_MIME, MAX_UPLOAD_SIZE } from "./constants";
import type { ImageFormat } from "@/types/image";

const MAGIC_BYTES: Array<{ format: ImageFormat; signatures: number[][] }> = [
  { format: "png", signatures: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]] },
  { format: "jpeg", signatures: [[0xff, 0xd8, 0xff]] },
  {
    format: "gif",
    signatures: [
      [0x47, 0x49, 0x46, 0x38, 0x37, 0x61],
      [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
    ],
  },
  {
    format: "bmp",
    signatures: [
      [0x42, 0x4d],
      [0x42, 0x41],
    ],
  },
  { format: "ico", signatures: [[0x00, 0x00, 0x01, 0x00]] },
  { format: "tiff", signatures: [[0x49, 0x49, 0x2a, 0x00], [0x4d, 0x4d, 0x00, 0x2a]] },
];

export function detectFormat(buffer: Uint8Array): ImageFormat | "unknown" {
  if (buffer.length >= 16 && String.fromCharCode(...buffer.slice(4, 8)) === "ftyp") {
    const brand = String.fromCharCode(...buffer.slice(8, 12));
    if (["avif", "avis"].includes(brand)) return "avif";
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) return "heif";
  }
  for (const { format, signatures } of MAGIC_BYTES) {
    for (const sig of signatures) {
      if (buffer.length >= sig.length && sig.every((byte, i) => buffer[i] === byte)) {
        return format;
      }
    }
  }
  if (buffer.length >= 12 && isRiffWebp(buffer)) return "webp";
  if (buffer.length >= 5) {
    const head = new TextDecoder().decode(buffer.slice(0, Math.min(buffer.length, 4096)));
    if (/^\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg(?:\s|>)/i.test(head)) return "svg";
  }
  return "unknown";
}

function isRiffWebp(buffer: Uint8Array): boolean {
  return (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 && // "RIFF"
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50 // "WEBP"
  );
}

export function mimeToFormat(mime: string): ImageFormat | "unknown" {
  const entry = Object.entries(FORMAT_MIME).find(([, m]) => m === mime.toLowerCase());
  if (entry) return entry[0] as ImageFormat;
  if (mime === "image/heic" || mime === "image/heif") return "heif";
  if (mime === "image/x-icon" || mime === "image/vnd.microsoft.icon") return "ico";
  return "unknown";
}

export function extensionToFormat(ext: string): ImageFormat | "unknown" {
  const map: Record<string, ImageFormat> = {
    png: "png",
    jpg: "jpeg",
    jpeg: "jpeg",
    jpe: "jpeg",
    webp: "webp",
    avif: "avif",
    tif: "tiff",
    tiff: "tiff",
    gif: "gif",
    heic: "heif",
    heif: "heif",
    svg: "svg",
    bmp: "bmp",
    ico: "ico",
  };
  return map[ext.toLowerCase()] ?? "unknown";
}

export function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx === -1 ? "" : fileName.slice(idx + 1);
}

export function stripExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx === -1 ? fileName : fileName.slice(0, idx);
}

export function isAllowedFormat(format: ImageFormat | "unknown"): format is ImageFormat {
  return ALLOWED_FORMATS.includes(format as ImageFormat);
}

export function validateFile(buffer: Buffer): { ok: true } | { ok: false; reason: string } {
  if (buffer.length === 0) return { ok: false, reason: "Empty file" };
  if (buffer.length > MAX_UPLOAD_SIZE)
    return { ok: false, reason: `File exceeds maximum size of ${MAX_UPLOAD_SIZE / 1024 / 1024}MB` };
  const format = detectFormat(new Uint8Array(buffer));
  if (!isAllowedFormat(format)) return { ok: false, reason: "Unsupported image format" };
  return { ok: true };
}

export function sanitizeFileName(name: string): string {
  const base = name.replace(/^.*[\\/]/, "").replace(/[\x00-\x1f]/g, "");
  return base.slice(0, 180) || "image";
}

export function naturalCompare(a: string, b: string): number {
  const left = a.toLowerCase().match(/\d+|\D+/g) ?? [];
  const right = b.toLowerCase().match(/\d+|\D+/g) ?? [];
  const len = Math.max(left.length, right.length);
  for (let i = 0; i < len; i++) {
    const x = left[i] ?? "";
    const y = right[i] ?? "";
    if (x === y) continue;
    const xn = /^\d+$/.test(x);
    const yn = /^\d+$/.test(y);
    if (xn && yn) {
      const diff = parseInt(x, 10) - parseInt(y, 10);
      if (diff !== 0) return diff;
    } else if (xn !== yn) {
      return xn ? -1 : 1;
    }
    return x < y ? -1 : 1;
  }
  return a.length - b.length;
}
