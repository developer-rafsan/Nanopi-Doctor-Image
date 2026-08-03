export function Footer() {
  return (
    <footer className="mt-auto border-t border-foreground/10 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold">
            Image<span className="text-gradient">Forge</span>
          </span>
          <span className="text-muted">
            • 100% open-source, self-hosted image processing
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted">
          <span>Powered by Sharp</span>
          <span>•</span>
          <span>No files are stored on the server</span>
        </div>
      </div>
    </footer>
  );
}
