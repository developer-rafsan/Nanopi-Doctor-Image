import { NextResponse } from "next/server";
import sharp from "sharp";
import { getTempDir } from "@/server/temp";
import { cleanupExpiredTempFiles } from "@/server/temp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let sharpVersion = "";
  let tempDir = "";
  let cleanupRan = false;
  try {
    sharpVersion = sharp.versions.sharp ?? "unknown";
    tempDir = getTempDir();
    cleanupRan = true;
    await cleanupExpiredTempFiles();
  } catch {
    // keep health check tolerant of non-fatal issues
  }

  return NextResponse.json({
    ok: true,
    service: "doctor-image",
    sharp: sharpVersion,
    node: process.version,
    memory: {
      rss: process.memoryUsage().rss,
      heapUsed: process.memoryUsage().heapUsed,
    },
    tempDir,
    cleanup: cleanupRan,
    timestamp: new Date().toISOString(),
  });
}
