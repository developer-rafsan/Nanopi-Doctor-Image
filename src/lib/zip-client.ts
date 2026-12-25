import { dedupeNames } from "@/lib/dedupe-names";

export interface ZipBlobEntry {
  name: string;
  blob: Blob;
}

export async function createZipFromBlobs(entries: ZipBlobEntry[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const names = dedupeNames(entries.map((entry) => entry.name));
  entries.forEach((entry, index) => {
    const compression = /\.(bmp|svg|tiff?)$/i.test(entry.name) ? "DEFLATE" : "STORE";
    zip.file(names[index], entry.blob, { compression });
  });
  return zip.generateAsync({
    type: "blob",
    compression: "STORE",
    compressionOptions: { level: 3 },
  });
}

export async function unzipBlob(blob: Blob): Promise<ZipBlobEntry[]> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(blob);
  const paths = Object.keys(zip.files).filter((p) => !zip.files[p].dir);
  return Promise.all(
    paths.map(async (p) => ({
      name: p,
      blob: await zip.files[p].async("blob"),
    }))
  );
}
