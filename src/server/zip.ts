import JSZip from "jszip";

export interface ZipEntry {
  name: string;
  buffer: Buffer;
}

export async function createZip(entries: ZipEntry[]): Promise<Buffer> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.name, entry.buffer);
  }
  return zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

export function dedupeNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const idx = name.lastIndexOf(".");
    const stem = idx === -1 ? name : name.slice(0, idx);
    const ext = idx === -1 ? "" : name.slice(idx);
    const count = seen.get(stem) ?? 0;
    seen.set(stem, count + 1);
    return count === 0 ? name : `${stem} (${count})${ext}`;
  });
}
