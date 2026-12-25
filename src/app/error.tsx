"use client";

import Link from "next/link";

export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <section role="alert" className="mx-auto max-w-lg space-y-4 px-4 py-20 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted">The tool could not load. Try again, or return to the tools list.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" className="btn-primary" onClick={unstable_retry}>Try again</button>
        <Link href="/#tools" className="btn-secondary">Back to tools</Link>
      </div>
    </section>
  );
}
