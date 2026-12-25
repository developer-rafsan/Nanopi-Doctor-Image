import sharp from "sharp";
import type { ImageFormat } from "@/types/image";

/** Encode formats that Sharp does not produce directly. SVG embeds a raster, not traced vectors. */
export async function encodeSpecialOutput(
  input: Buffer,
  format: "bmp" | "ico" | "svg"
): Promise<Buffer> {
  if (format === "ico") {
    const { data, info } = await sharp(input)
      .resize(256, 256, { fit: "inside", withoutEnlargement: true })
      .ensureAlpha().png().toBuffer({ resolveWithObject: true });
    const header = Buffer.alloc(22);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(1, 4);
    header[6] = info.width === 256 ? 0 : info.width;
    header[7] = info.height === 256 ? 0 : info.height;
    header.writeUInt16LE(1, 10);
    header.writeUInt16LE(32, 12);
    header.writeUInt32LE(data.length, 14);
    header.writeUInt32LE(header.length, 18);
    return Buffer.concat([header, data]);
  }

  if (format === "svg") {
    const { data, info } = await sharp(input).png().toBuffer({ resolveWithObject: true });
    return Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}" viewBox="0 0 ${info.width} ${info.height}"><image width="${info.width}" height="${info.height}" href="data:image/png;base64,${data.toString("base64")}"/></svg>`,
    );
  }

  const { data, info } = await sharp(input, { limitInputPixels: 25_000_000 })
    .flatten({ background: "#ffffff" })
    .toColourspace("srgb").removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (info.channels !== 3) throw new Error("BMP requires RGB output");
  const stride = Math.ceil(info.width * 3 / 4) * 4;
  const headerSize = 54;
  const output = Buffer.alloc(headerSize + stride * info.height);
  output.write("BM", 0, "ascii");
  output.writeUInt32LE(output.length, 2);
  output.writeUInt32LE(headerSize, 10);
  output.writeUInt32LE(40, 14);
  output.writeInt32LE(info.width, 18);
  output.writeInt32LE(info.height, 22);
  output.writeUInt16LE(1, 26);
  output.writeUInt16LE(24, 28);
  output.writeUInt32LE(stride * info.height, 34);
  for (let row = 0; row < info.height; row++) {
    const target = headerSize + (info.height - row - 1) * stride;
    for (let col = 0; col < info.width; col++) {
      const i = (row * info.width + col) * 3;
      const j = target + col * 3;
      output[j] = data[i + 2];
      output[j + 1] = data[i + 1];
      output[j + 2] = data[i];
    }
  }
  return output;
}

/** Only used with freshly encoded output, not arbitrary uploaded file headers. */
export function generatedDimensions(buffer: Buffer, format: ImageFormat): { width: number; height: number } | undefined {
  if (format === "bmp" && buffer.length >= 54)
    return { width: buffer.readInt32LE(18), height: buffer.readInt32LE(22) };
  if (format === "ico" && buffer.length >= 22)
    return { width: buffer[6] || 256, height: buffer[7] || 256 };
}
