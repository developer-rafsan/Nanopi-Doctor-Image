export function Footer() {
  return (
    <footer className="mt-auto border-t border-foreground/10 py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
        <div className="flex flex-col items-center gap-1 text-center text-sm sm:flex-row sm:gap-2 sm:text-left">
          <span className="whitespace-nowrap font-semibold">
            doctor-<span className="text-gradient">image</span>
          </span>
          <span className="text-xs text-muted sm:text-sm">
            <span className="hidden sm:inline" aria-hidden="true">• </span>
            <span className="whitespace-nowrap">100% open-source,</span>{" "}
            <span className="whitespace-nowrap">self-hosted image processing</span>
          </span>
        </div>
        <div className="flex items-center gap-4 text-center text-xs text-muted">
          <span>Created by <a href="https://developerrafsan.com/" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground transition-colors hover:text-accent hover:underline">Jahid Islam Rafsan</a></span>
        </div>
      </div>
    </footer>
  );
}
