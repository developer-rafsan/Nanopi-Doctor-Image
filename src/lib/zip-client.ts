import JSZip from "jszip";

export interface ZipBlobEntry {
  name: string;
  blob: Blob;
}

export async function createZipFromBlobs(entries: ZipBlobEntry[]): Promise<Blob> {
  const zip = new JSZip();
  for (const entry of entries) {
    zip.file(entry.name, entry.blob);
  }
  return zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

export async function unzipBlob(blob: Blob): Promise<ZipBlobEntry[]> {
  const zip = await JSZip.loadAsync(blob);
  const paths = Object.keys(zip.files).filter((p) => !zip.files[p].dir);
  return Promise.all(
    paths.map(async (p) => ({
      name: p,
      blob: await zip.files[p].async("blob"),
    }))
  );
}
