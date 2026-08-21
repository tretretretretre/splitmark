/** Integer milliseconds. Never accumulate floating-point seconds. */
export type TimeMs = number;

export const MIN_CLIP_MS = 2_000;
export const MAX_CLIP_MS = 10_000;
export const AUTO_DURATIONS_MS = [5_000, 6_000, 7_000, 8_000, 9_000, 10_000] as const;
export type AutoDurationMs = (typeof AUTO_DURATIONS_MS)[number];

export function assertTimeMs(value: number, label = "time"): TimeMs {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} is not a finite number`);
  }
  return Math.round(value);
}

export function secondsToMs(seconds: number): TimeMs {
  if (!Number.isFinite(seconds)) return 0;
  return Math.round(seconds * 1000);
}

export function msToSeconds(ms: TimeMs): number {
  return ms / 1000;
}

/** HH:MM:SS.xx with hundredths of a second. */
export function formatTimecode(ms: TimeMs): string {
  const clamped = Math.max(0, Math.round(ms));
  const hundredths = Math.floor((clamped % 1000) / 10);
  const totalSeconds = Math.floor(clamped / 1000);
  const s = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad2(hundredths)}`;
}

/** Compact form: drop hours when zero. */
export function formatTimecodeShort(ms: TimeMs): string {
  const clamped = Math.max(0, Math.round(ms));
  const hundredths = Math.floor((clamped % 1000) / 10);
  const totalSeconds = Math.floor(clamped / 1000);
  const s = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);
  if (h > 0) return `${pad2(h)}:${pad2(m)}:${pad2(s)}.${pad2(hundredths)}`;
  return `${pad2(m)}:${pad2(s)}.${pad2(hundredths)}`;
}

export function formatDurationSeconds(ms: TimeMs): string {
  const clamped = Math.max(0, Math.round(ms));
  const hundredths = Math.floor((clamped % 1000) / 10);
  const seconds = clamped / 1000;
  if (seconds < 10) return `${seconds.toFixed(2)}s`;
  if (hundredths === 0) return `${Math.round(seconds)}s`;
  return `${seconds.toFixed(2)}s`;
}

export function parseTimecode(value: string): TimeMs | null {
  const trimmed = value.trim();
  const match = trimmed.match(
    /^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?$/,
  );
  if (!match) {
    const seconds = Number(trimmed);
    if (!Number.isFinite(seconds)) return null;
    return secondsToMs(seconds);
  }
  const hours = match[1] ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const frac = match[4] ?? "0";
  const fracMs =
    frac.length === 1
      ? Number(frac) * 100
      : frac.length === 2
        ? Number(frac) * 10
        : Number(frac.slice(0, 3));
  return hours * 3_600_000 + minutes * 60_000 + seconds * 1000 + fracMs;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
