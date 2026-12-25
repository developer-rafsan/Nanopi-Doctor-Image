import { NextRequest, NextResponse } from "next/server";
import { ProcessingQueue, QueueError } from "./processing-queue";

function boundedInt(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = value === undefined || value.trim() === "" ? fallback : Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

const globals = globalThis as typeof globalThis & {
  doctorImageProcessingQueue?: ProcessingQueue;
};

// Shared by route handlers in one Node.js process; each replica owns its queue.
const queue = (globals.doctorImageProcessingQueue ??= new ProcessingQueue(
  boundedInt(process.env.IMAGE_PROCESSING_CONCURRENCY, 2, 1, 16),
  boundedInt(process.env.IMAGE_PROCESSING_MAX_PENDING, 8, 0, 128),
  boundedInt(process.env.IMAGE_PROCESSING_QUEUE_TIMEOUT_MS, 15_000, 100, 120_000),
));

export async function withProcessingSlot(
  request: NextRequest,
  handler: () => Promise<NextResponse>,
): Promise<NextResponse> {
  let release: (() => void) | undefined;
  try {
    release = await queue.acquire(request.signal);
    if (request.signal.aborted) throw new QueueError("QUEUE_ABORTED");
    return await handler();
  } catch (error) {
    if (!(error instanceof QueueError)) throw error;
    const aborted = error.code === "QUEUE_ABORTED";
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: error.code,
          message: aborted ? "Upload was cancelled." : "The image processor is busy. Please try again shortly.",
        },
      },
      { status: aborted ? 408 : 503, headers: { "Cache-Control": "no-store", ...(aborted ? {} : { "Retry-After": "3" }) } },
    );
  } finally {
    // Release only when processing actually finishes, even if the client disconnects.
    release?.();
  }
}
