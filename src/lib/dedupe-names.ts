export function dedupeNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const idx = name.lastIndexOf(".");
    const stem = idx === -1 ? name : name.slice(0, idx);
    const ext = idx === -1 ? "" : name.slice(idx);
    let candidate = name;
    let suffix = 1;
    while (used.has(candidate)) {
      candidate = `${stem} (${suffix++})${ext}`;
    }
    used.add(candidate);
    return candidate;
  });
}
