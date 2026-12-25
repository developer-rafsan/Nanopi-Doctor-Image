import sharp from "sharp";
import type { ImageFormat } from "@/types/image";
import { encodeSpecialOutput, generatedDimensions } from "./special-output";

export interface ImageInfo {
  width: number;
  height: number;
  format: ImageFormat | "unknown";
  space: string | undefined;
  channels: number | undefined;
  density: number | undefined;
  hasAlpha: boolean;
  animated: boolean;
  size: number;
}

export type SharpOutputFormat = "png" | "jpeg" | "webp" | "avif" | "tiff" | "gif" | "heif";

const MAX_WEBP_DIMENSION = 16383;
const MAX_AVIF_DIMENSION = 32768;

const FORMAT_MAX_DIMENSION: Partial<Record<SharpOutputFormat, number>> = {
  webp: MAX_WEBP_DIMENSION,
  avif: MAX_AVIF_DIMENSION,
};

async function clampToFormatLimit(
  pipeline: ReturnType<typeof sharp>,
  targetFormat: SharpOutputFormat
): Promise<ReturnType<typeof sharp>> {
  const max = FORMAT_MAX_DIMENSION[targetFormat];
  if (!max) return pipeline;
  const meta = await pipeline.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (width <= max && height <= max) return pipeline;
  return pipeline.resize({
    width: max,
    height: max,
    fit: "inside",
    withoutEnlargement: true,
  });
}

export function toSharpOutputFormat(format: ImageFormat): SharpOutputFormat {
  const valid: SharpOutputFormat[] = ["png", "jpeg", "webp", "avif", "tiff", "gif", "heif"];
  if (valid.includes(format as SharpOutputFormat)) return format as SharpOutputFormat;
  return "png";
}

export interface ConvertOptions {
  format: ImageFormat;
  quality?: number;
}

export interface ResizeOptions {
  width?: number;
  height?: number;
  percentage?: number;
  fit: "contain" | "cover" | "fill" | "inside" | "outside" | "stretch";
  maintainAspectRatio?: boolean;
}

export interface CropOptions {
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  preset?: "center" | "square" | "social";
}

export interface RotateOptions {
  angle: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
}

export interface WatermarkOptions {
  text?: string;
  fontColor?: string;
  fontSize?: number;
  imageData?: Buffer;
  opacity: number;
  position:
    | "top-left"
    | "top-center"
    | "top-right"
    | "middle-left"
    | "center"
    | "middle-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";
  padding: number;
  scale?: number;
}

export type MetadataOutput = {
  format: string;
  size: number;
  width: number;
  height: number;
  space: string | undefined;
  channels: number | undefined;
  density: number | undefined;
  hasAlpha: boolean;
  animated: boolean;
  exif: Record<string, unknown> | null;
  iptc: Record<string, unknown> | null;
  xmp: Record<string, unknown> | null;
};

export async function getImageInfo(buffer: Buffer): Promise<ImageInfo> {
  const meta = await sharp(buffer, { animated: true, pages: -1 }).metadata();
  return {
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: (meta.format ?? "unknown") as ImageFormat,
    space: meta.space,
    channels: meta.channels,
    density: meta.density,
    hasAlpha: meta.hasAlpha ?? false,
    animated: meta.pages ? meta.pages > 1 : false,
    size: buffer.length,
  };
}

export async function convertImage(
  buffer: Buffer,
  options: ConvertOptions
): Promise<Buffer> {
  if (options.format === "bmp" || options.format === "ico" || options.format === "svg") {
    return encodeSpecialOutput(buffer, options.format);
  }
  const targetFormat = toSharpOutputFormat(options.format);

  const encodeOptions: Record<string, unknown> = {};
  if (options.quality !== undefined) encodeOptions.quality = options.quality;
  if (targetFormat === "jpeg") encodeOptions.mozjpeg = true;

  if (targetFormat === "heif") {
    for (const compression of ["hevc", "av1"] as const) {
      try {
        const pipeline = await clampToFormatLimit(
          sharp(buffer, { animated: false }),
          targetFormat
        );
        return await pipeline.toFormat("heif", { ...encodeOptions, compression }).toBuffer();
      } catch (err) {
        if (compression === "av1") throw err;
      }
    }
  }

  const pipeline = await clampToFormatLimit(
    sharp(buffer, { animated: targetFormat === "gif" && buffer.length > 0 }),
    targetFormat
  );
  return pipeline.toFormat(targetFormat, encodeOptions).toBuffer();
}

export async function convertedImageDimensions(buffer: Buffer, format: ImageFormat) {
  return generatedDimensions(buffer, format) ?? getImageInfo(buffer);
}

export async function compressImage(
  buffer: Buffer,
  quality: number,
  format: ImageFormat
): Promise<Buffer> {
  return convertImage(buffer, { format, quality });
}

export async function resizeImage(
  buffer: Buffer,
  options: ResizeOptions
): Promise<Buffer> {
  let pipeline = sharp(buffer, { animated: true });

  const format = (await sharp(buffer, { animated: true }).metadata()).format ?? "png";
  const outFormat = toSharpOutputFormat(format as ImageFormat);

  let width = options.width;
  let height = options.height;

  if (options.percentage && options.percentage > 0) {
    const info = await pipeline.metadata();
    const baseWidth = info.width ?? 0;
    const baseHeight = info.height ?? 0;
    width = Math.max(1, Math.round((baseWidth * options.percentage) / 100));
    height = Math.max(1, Math.round((baseHeight * options.percentage) / 100));
  }

  if (!width && !height) {
    throw new Error("Either width, height or percentage must be provided");
  }

  if (options.maintainAspectRatio === false) {
    pipeline = pipeline.resize(width, height, {
      fit: "fill",
      kernel: sharp.kernel.lanczos3,
    });
  } else {
    const fit = options.fit === "stretch" ? "fill" : options.fit;
    pipeline = pipeline.resize(width, height, {
      fit,
      withoutEnlargement: false,
      kernel: sharp.kernel.lanczos3,
    });
  }

  return pipeline.toFormat(outFormat).toBuffer();
}

export async function cropImage(
  buffer: Buffer,
  options: CropOptions
): Promise<Buffer> {
  let pipeline = sharp(buffer, { animated: true });
  const info = await pipeline.metadata();
  const width = info.width ?? 0;
  const height = info.height ?? 0;
  const format = info.format ?? "png";

  let left = options.left ?? 0;
  let top = options.top ?? 0;
  let cropWidth = options.width ?? width;
  let cropHeight = options.height ?? height;

  if (options.preset === "center") {
    cropWidth = Math.min(width, cropWidth || width);
    cropHeight = Math.min(height, cropHeight || height);
    left = Math.max(0, Math.round((width - cropWidth) / 2));
    top = Math.max(0, Math.round((height - cropHeight) / 2));
  }

  if (options.preset === "square") {
    const size = Math.min(width, height);
    cropWidth = size;
    cropHeight = size;
    left = Math.round((width - size) / 2);
    top = Math.round((height - size) / 2);
  }

  if (options.preset === "social") {
    const ratios: Array<[number, number]> = [
      [1200, 630],
      [1080, 1080],
      [1080, 1920],
      [1500, 1500],
    ];
    const [tw, th] = ratios[0];
    const targetRatio = tw / th;
    const sourceRatio = width / height;
    if (sourceRatio > targetRatio) {
      cropWidth = Math.round(height * targetRatio);
      cropHeight = height;
      left = Math.round((width - cropWidth) / 2);
      top = 0;
    } else {
      cropWidth = width;
      cropHeight = Math.round(width / targetRatio);
      left = 0;
      top = Math.round((height - cropHeight) / 2);
    }
  }

  cropWidth = Math.min(cropWidth, width - left);
  cropHeight = Math.min(cropHeight, height - top);

  if (cropWidth <= 0 || cropHeight <= 0 || left < 0 || top < 0) {
    throw new Error("Invalid crop region");
  }

  pipeline = pipeline.extract({
    left: Math.min(left, Math.max(0, width - 1)),
    top: Math.min(top, Math.max(0, height - 1)),
    width: Math.max(1, cropWidth),
    height: Math.max(1, cropHeight),
  });

  return pipeline.toFormat(toSharpOutputFormat(format as ImageFormat)).toBuffer();
}

export async function rotateImage(
  buffer: Buffer,
  options: RotateOptions
): Promise<Buffer> {
  let pipeline = sharp(buffer, { animated: true });
  const format = (await pipeline.metadata()).format ?? "png";

  if (options.flipH) pipeline = pipeline.flop();
  if (options.flipV) pipeline = pipeline.flip();
  if (options.angle !== 0) pipeline = pipeline.rotate(options.angle);

  return pipeline.toFormat(toSharpOutputFormat(format as ImageFormat)).toBuffer();
}

export async function getMetadata(buffer: Buffer): Promise<MetadataOutput> {
  const info = await sharp(buffer, { animated: true }).metadata();
  const exif: Record<string, unknown> | null = null;
  const iptc: Record<string, unknown> | null = null;
  const xmp: Record<string, unknown> | null = null;

  return {
    format: (info.format ?? "unknown") as string,
    size: buffer.length,
    width: info.width ?? 0,
    height: info.height ?? 0,
    space: info.space,
    channels: info.channels,
    density: info.density,
    hasAlpha: info.hasAlpha ?? false,
    animated: info.pages ? info.pages > 1 : false,
    exif,
    iptc,
    xmp,
  };
}

export async function stripMetadata(buffer: Buffer, format: ImageFormat): Promise<Buffer> {
  return sharp(buffer, { animated: true })
    .toFormat(toSharpOutputFormat(format))
    .toBuffer();
}

export async function addTextWatermark(
  buffer: Buffer,
  options: WatermarkOptions
): Promise<Buffer> {
  const text = options.text?.trim();
  if (!text) throw new Error("Watermark text is required");

  const info = await sharp(buffer, { animated: true }).metadata();
  const width = info.width ?? 100;
  const height = info.height ?? 100;
  const format = info.format ?? "png";

  const fontSize = options.fontSize ?? Math.max(24, Math.round(width / 12));
  const padding = Math.min(options.padding, Math.floor(Math.min(width, height) / 3));

  const textWidth = Math.max(1, Math.round(fontSize * text.length * 0.6));
  const textHeight = Math.max(1, Math.round(fontSize * 1.4));
  const { x, y } = getTextAnchorPosition(
    options.position,
    width,
    height,
    textWidth,
    textHeight,
    padding
  );

  const svgText = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <text
        x="${x}"
        y="${y}"
        text-anchor="middle"
        dominant-baseline="middle"
        font-family="Arial, Helvetica, sans-serif"
        font-size="${fontSize}"
        fill="${options.fontColor ?? "#ffffff"}"
        opacity="${options.opacity}"
      >${escapeXml(text)}</text>
    </svg>
  `;

  const svgBuffer = Buffer.from(svgText);
  const overlay = await sharp(svgBuffer).png().toBuffer();

  return sharp(buffer, { animated: true })
    .composite([{ input: overlay, left: 0, top: 0 }])
    .toFormat(toSharpOutputFormat(format as ImageFormat))
    .toBuffer();
}

function getTextAnchorPosition(
  position: string,
  canvasWidth: number,
  canvasHeight: number,
  textWidth: number,
  textHeight: number,
  padding: number
): { x: number; y: number } {
  const vertical = position.split("-")[0];
  const horizontal = position.split("-")[1] ?? "center";

  let x: number;
  let y: number;

  if (horizontal === "left") x = padding + textWidth / 2;
  else if (horizontal === "right") x = canvasWidth - padding - textWidth / 2;
  else x = canvasWidth / 2;

  if (vertical === "top") y = padding + textHeight / 2;
  else if (vertical === "bottom") y = canvasHeight - padding - textHeight / 2;
  else y = canvasHeight / 2;

  return {
    x: Math.max(0, Math.min(canvasWidth, x)),
    y: Math.max(0, Math.min(canvasHeight, y)),
  };
}

export async function addImageWatermark(
  buffer: Buffer,
  options: WatermarkOptions
): Promise<Buffer> {
  if (!options.imageData) throw new Error("Watermark image is required");

  const info = await sharp(buffer, { animated: true }).metadata();
  const width = info.width ?? 100;
  const height = info.height ?? 100;
  const format = info.format ?? "png";

  const scale = options.scale ?? 0.2;
  const targetWidth = Math.max(1, Math.round(width * scale));

  const overlay = await sharp(options.imageData, { animated: true })
    .resize({ width: targetWidth, withoutEnlargement: true })
    .ensureAlpha()
    .composite([])
    .png()
    .toBuffer();

  const overlayMeta = await sharp(overlay).metadata();
  const overlayWidth = overlayMeta.width ?? 0;
  const overlayHeight = overlayMeta.height ?? 0;

  const opacity = Math.min(1, Math.max(0, options.opacity));
  const faded = await sharp(overlay)
    .composite([{ input: await createOpacityMask(overlayWidth, overlayHeight, opacity), raw: { width: overlayWidth, height: overlayHeight, channels: 1 }, blend: "dest-in" }])
    .png()
    .toBuffer();

  const position = getOverlayPosition(
    options.position,
    width,
    height,
    overlayWidth,
    overlayHeight,
    options.padding
  );

  return sharp(buffer, { animated: true })
    .composite([{ input: faded, left: position.left, top: position.top }])
    .toFormat(toSharpOutputFormat(format as ImageFormat))
    .toBuffer();
}

async function createOpacityMask(w: number, h: number, opacity: number): Promise<Buffer> {
  const svg = Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${w}" height="${h}" fill="black" opacity="${opacity}"/>
    </svg>`
  );
  return sharp(svg).raw().toBuffer();
}

function getOverlayPosition(
  position: string,
  canvasWidth: number,
  canvasHeight: number,
  overlayWidth: number,
  overlayHeight: number,
  padding: number
): { left: number; top: number } {
  const vertical = position.split("-")[0];
  const horizontal = position.split("-")[1] ?? "center";

  let left: number;
  let top: number;

  if (horizontal === "left") left = padding;
  else if (horizontal === "right") left = canvasWidth - overlayWidth - padding;
  else left = Math.round((canvasWidth - overlayWidth) / 2);

  if (vertical === "top") top = padding;
  else if (vertical === "bottom") top = canvasHeight - overlayHeight - padding;
  else top = Math.round((canvasHeight - overlayHeight) / 2);

  return { left: Math.max(0, left), top: Math.max(0, top) };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
