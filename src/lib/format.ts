export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value.toFixed(value < 10 && i > 0 ? decimals : 0)} ${sizes[i]}`;
}

export function formatPercent(saved: number): string {
  const clamped = Math.max(-999, Math.min(999, saved));
  return `${clamped >= 0 ? "" : "-"}${Math.abs(clamped).toFixed(1)}%`;
}
