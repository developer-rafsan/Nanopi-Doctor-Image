import { NextResponse } from "next/server";
import { MAX_UPLOAD_FILES, MAX_UPLOAD_SIZE } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      maxUploadFiles: MAX_UPLOAD_FILES,
      maxUploadSizeMb: Math.round(MAX_UPLOAD_SIZE / 1024 / 1024),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
