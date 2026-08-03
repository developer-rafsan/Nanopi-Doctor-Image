export function Footer() {
  return (
    <footer className="mt-auto border-t border-foreground/10 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold">
            doctor-<span className="text-gradient">image</span>
          </span>
          <span className="text-muted">
            • 100% open-source, self-hosted image processing
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span>Powered by <span className="font-medium text-foreground">nanopicode</span></span>
          <span>•</span>
          <span>Created by <span className="font-medium text-foreground">Jahid Islam Rafsan</span></span>
        </div>
      </div>
    </footer>
  );
}
