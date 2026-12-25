import JSZip from "jszip";

export interface ZipEntry {
  name: string;
  buffer: Buffer;
}

export async function createZip(entries: ZipEntry[]): Promise<Buffer> {
  const zip = new JSZip();
  for (const entry of entries) {
    const compression = /\.(bmp|svg|tiff?)$/i.test(entry.name) ? "DEFLATE" : "STORE";
    zip.file(entry.name, entry.buffer, { compression });
  }
  return zip.generateAsync({
    type: "nodebuffer",
    compression: "STORE",
    compressionOptions: { level: 3 },
  });
}

export { dedupeNames } from "@/lib/dedupe-names";
