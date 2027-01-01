export function formatRelative(isoDate: string | null, nowMs = Date.now()): string {
  if (!isoDate) return "never";
  const diffMs = nowMs - new Date(isoDate).getTime();
  if (diffMs < 0) return "just now";
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatUtcTimestamp(value: string | null | undefined): string {
  if (!value) return "Not available";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Not available" : parsed.toISOString();
}

export function isValidDoraMonth(value: string): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return month >= 1 && month <= 12;
}

export function latestCompletedDoraMonth(now: Date): string {
  if (Number.isNaN(now.getTime())) return "";
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const previousYear = month === 0 ? year - 1 : year;
  const previousMonth = month === 0 ? 12 : month;
  return `${String(previousYear).padStart(4, "0")}-${String(previousMonth).padStart(2, "0")}`;
}

export function formatCountdown(targetIso: string, nowMs = Date.now()): string {
  const diffMs = new Date(targetIso).getTime() - nowMs;
  if (diffMs <= 0) return "expired";
  const totalSeconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
