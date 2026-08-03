import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { TEMP_FILE_TTL_MS } from "@/lib/constants";
import { generateTempId } from "./security";

const tempRoot = process.env.TEMP_DIR
  ? path.resolve(process.env.TEMP_DIR)
  : path.join(os.tmpdir(), "doctor-image");

let initialized = false;

export function getTempDir(): string {
  if (!initialized) {
    fs.mkdirSync(tempRoot, { recursive: true });
    initialized = true;
  }
  return tempRoot;
}

export async function writeTempBuffer(buffer: Buffer): Promise<{ path: string; id: string }> {
  const dir = getTempDir();
  const id = generateTempId();
  const filePath = path.join(dir, `${id}.bin`);
  await fsp.writeFile(filePath, buffer);
  return { path: filePath, id };
}

export async function readTempBuffer(filePath: string): Promise<Buffer> {
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(tempRoot)) {
    throw new Error("Invalid temp file path");
  }
  return fsp.readFile(resolved);
}

export async function deleteTempFile(filePath: string): Promise<void> {
  try {
    const resolved = path.resolve(filePath);
    if (resolved.startsWith(tempRoot)) {
      await fsp.unlink(resolved);
    }
  } catch {
    // best-effort cleanup
  }
}

export async function cleanupExpiredTempFiles(ttlMs = TEMP_FILE_TTL_MS): Promise<number> {
  const dir = getTempDir();
  let removed = 0;
  try {
    const files = await fsp.readdir(dir);
    const now = Date.now();
    for (const file of files) {
      try {
        const filePath = path.join(dir, file);
        const stat = await fsp.stat(filePath);
        if (now - stat.mtimeMs > ttlMs) {
          await fsp.unlink(filePath);
          removed += 1;
        }
      } catch {
        // ignore per-file errors
      }
    }
  } catch {
    // dir may not exist yet
  }
  return removed;
}

let intervalHandle: ReturnType<typeof setInterval> | null = null;

export function startTempCleanupInterval(intervalMs = 60 * 1000): void {
  if (intervalHandle) return;
  intervalHandle = setInterval(() => {
    cleanupExpiredTempFiles().catch(() => {});
  }, intervalMs);
  if (typeof intervalHandle.unref === "function") {
    intervalHandle.unref();
  }
}

export function stopTempCleanupInterval(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
