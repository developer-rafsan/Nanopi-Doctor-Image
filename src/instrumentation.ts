export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Prevent running during build phase or on Vercel (serverless environment)
    if (
      process.env.NEXT_PHASE === "phase-production-build" ||
      process.env.VERCEL === "1"
    ) {
      return;
    }
    const { startTempCleanupInterval } = await import("./server/temp");
    startTempCleanupInterval();
  }
}

