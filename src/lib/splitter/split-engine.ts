import {
  AUTO_DURATIONS_MS,
  MAX_CLIP_MS,
  MIN_CLIP_MS,
  assertTimeMs,
  type AutoDurationMs,
  type TimeMs,
} from "./time.ts";
import type {
  ClipDefinition,
  LayoutAnalysis,
  LayoutIssue,
  MarkerPlacementResult,
  SplitMarker,
  SplitMode,
} from "./types.ts";

export { AUTO_DURATIONS_MS, MAX_CLIP_MS, MIN_CLIP_MS };

export const START_MARKER_ID = "m_start";
export const END_MARKER_ID = "m_end";

let markerSeq = 0;
let clipSeq = 0;

export function resetIdCountersForTests() {
  markerSeq = 0;
  clipSeq = 0;
}

function nextMarkerId(): string {
  markerSeq += 1;
  return `m_${markerSeq}`;
}

function nextClipId(): string {
  clipSeq += 1;
  return `c_${clipSeq}`;
}

export function makeMarker(timeMs: TimeMs, id?: string): SplitMarker {
  return { id: id ?? nextMarkerId(), timeMs: assertTimeMs(timeMs, "marker"), kind: "split" };
}

export function makeStartMarker(): SplitMarker {
  return { id: START_MARKER_ID, timeMs: 0, kind: "start" };
}

export function makeEndMarker(durationMs: TimeMs): SplitMarker {
  return { id: END_MARKER_ID, timeMs: assertTimeMs(durationMs, "duration"), kind: "end" };
}

export function isLockedMarker(marker: SplitMarker): boolean {
  return marker.kind === "start" || marker.kind === "end";
}

export function interiorMarkers(markers: SplitMarker[]): SplitMarker[] {
  return sortMarkers(markers.filter((m) => !isLockedMarker(m)));
}

export function ensureTerminalMarkers(
  markers: SplitMarker[],
  durationMs: TimeMs,
): SplitMarker[] {
  const duration = assertTimeMs(durationMs, "duration");
  const interior = interiorMarkers(markers).filter((m) => m.timeMs > 0 && m.timeMs < duration);
  return [makeStartMarker(), ...interior, makeEndMarker(duration)];
}

function makeClip(
  index: number,
  startMs: TimeMs,
  endMs: TimeMs,
  id?: string,
): ClipDefinition {
  const start = assertTimeMs(startMs, "clip start");
  const end = assertTimeMs(endMs, "clip end");
  return {
    id: id ?? `clip_${start}_${end}`,
    index,
    startMs: start,
    endMs: end,
    durationMs: end - start,
  };
}

export function sortMarkers(markers: SplitMarker[]): SplitMarker[] {
  return [...markers].sort((a, b) => a.timeMs - b.timeMs || a.id.localeCompare(b.id));
}

/** Automatic splits from 0 in exact integer intervals. Last clip may be shorter. */
export function autoSplit(
  durationMs: TimeMs,
  clipMs: AutoDurationMs | number,
): ClipDefinition[] {
  const duration = assertTimeMs(durationMs, "duration");
  const size = assertTimeMs(clipMs, "clip length");
  if (duration <= 0) return [];
  if (size <= 0) throw new Error("Automatic clip length must be positive");

  const clips: ClipDefinition[] = [];
  let start = 0;
  let index = 0;
  while (start < duration) {
    const end = start + size > duration ? duration : start + size;
    clips.push(makeClip(index, start, end));
    start = end;
    index += 1;
  }
  return clips;
}

export function markersFromClips(clips: ClipDefinition[]): SplitMarker[] {
  const interior = clips.slice(0, -1);
  return interior.map((clip) => makeMarker(clip.endMs));
}

export function clipsFromBounds(
  durationMs: TimeMs,
  interiorTimesMs: TimeMs[],
): ClipDefinition[] {
  const duration = assertTimeMs(durationMs, "duration");
  const unique = uniqueSortedTimes(interiorTimesMs.filter((t) => t > 0 && t < duration));
  const bounds = [0, ...unique, duration];
  const clips: ClipDefinition[] = [];
  for (let i = 0; i < bounds.length - 1; i += 1) {
    clips.push(makeClip(i, bounds[i]!, bounds[i + 1]!));
  }
  return clips;
}

export function clipsFromMarkers(
  durationMs: TimeMs,
  markers: SplitMarker[],
): ClipDefinition[] {
  return clipsFromBounds(
    durationMs,
    markers.map((m) => m.timeMs),
  );
}

export function uniqueSortedTimes(times: TimeMs[]): TimeMs[] {
  const rounded = times.map((t) => assertTimeMs(t));
  rounded.sort((a, b) => a - b);
  const out: TimeMs[] = [];
  for (const t of rounded) {
    if (out.length === 0 || out[out.length - 1] !== t) out.push(t);
  }
  return out;
}

export function buildLayout(args: {
  durationMs: TimeMs;
  mode: SplitMode;
  autoDurationMs: AutoDurationMs;
  markers: SplitMarker[];
}): LayoutAnalysis {
  const duration = assertTimeMs(args.durationMs, "duration");
  if (duration <= 0) {
    return {
      clips: [],
      issues: [{ code: "empty", message: "Source duration is zero." }],
      valid: false,
      coverageStartMs: 0,
      coverageEndMs: 0,
      sourceDurationMs: duration,
    };
  }

  if (args.mode === "auto") {
    const clips = autoSplit(duration, args.autoDurationMs);
    return analyzeClips(clips, duration, { allowShortFinal: true, allowLong: false });
  }

  const clips = clipsFromMarkers(duration, args.markers);
  return analyzeClips(clips, duration, { allowShortFinal: false, allowLong: false });
}

export function analyzeClips(
  clips: ClipDefinition[],
  durationMs: TimeMs,
  options: { allowShortFinal: boolean; allowLong: boolean },
): LayoutAnalysis {
  const duration = assertTimeMs(durationMs, "duration");
  const issues: LayoutIssue[] = [];

  if (clips.length === 0) {
    issues.push({ code: "empty", message: "No clips defined." });
    return {
      clips,
      issues,
      valid: false,
      coverageStartMs: 0,
      coverageEndMs: 0,
      sourceDurationMs: duration,
    };
  }

  if (clips[0]!.startMs !== 0) {
    issues.push({
      code: "incomplete-coverage",
      message: "The first clip must start at 00:00:00.00.",
      startMs: 0,
      endMs: clips[0]!.startMs,
      clipIndex: 0,
    });
  }

  const last = clips[clips.length - 1]!;
  if (last.endMs !== duration) {
    issues.push({
      code: "incomplete-coverage",
      message: "The final clip must end at the source duration.",
      startMs: last.endMs,
      endMs: duration,
      clipIndex: last.index,
    });
  }

  for (let i = 0; i < clips.length; i += 1) {
    const clip = clips[i]!;
    if (clip.endMs < clip.startMs) {
      issues.push({
        code: "unordered",
        message: `Clip ${clip.index + 1} ends before it starts.`,
        clipIndex: i,
        startMs: clip.startMs,
        endMs: clip.endMs,
      });
      continue;
    }
    if (clip.durationMs <= 0) {
      issues.push({
        code: "too-short",
        message: `Clip ${clip.index + 1} has no duration.`,
        clipIndex: i,
        startMs: clip.startMs,
        endMs: clip.endMs,
      });
    }
    if (clip.startMs < 0 || clip.endMs > duration) {
      issues.push({
        code: "out-of-range",
        message: `Clip ${clip.index + 1} extends outside the source.`,
        clipIndex: i,
        startMs: clip.startMs,
        endMs: clip.endMs,
      });
    }
    if (i > 0) {
      const prev = clips[i - 1]!;
      if (clip.startMs > prev.endMs) {
        issues.push({
          code: "gap",
          message: `Gap between clip ${prev.index + 1} and clip ${clip.index + 1}.`,
          startMs: prev.endMs,
          endMs: clip.startMs,
          clipIndex: i,
        });
      } else if (clip.startMs < prev.endMs) {
        issues.push({
          code: "overlap",
          message: `Clip ${clip.index + 1} overlaps clip ${prev.index + 1}.`,
          startMs: clip.startMs,
          endMs: prev.endMs,
          clipIndex: i,
        });
      }
    }

    const isFinal = i === clips.length - 1;
    const allowShort = options.allowShortFinal && isFinal;
    if (clip.durationMs < MIN_CLIP_MS && clip.durationMs > 0 && !allowShort) {
      issues.push({
        code: "too-short",
        message: `Clip ${clip.index + 1} is shorter than 2.00s.`,
        clipIndex: i,
        startMs: clip.startMs,
        endMs: clip.endMs,
      });
    }
    if (!options.allowLong && clip.durationMs > MAX_CLIP_MS) {
      issues.push({
        code: isFinal ? "unresolved" : "too-long",
        message: `Clip ${clip.index + 1} is ${(clip.durationMs / 1000).toFixed(2)}s — add a split in this highlighted region (max 10.00s).`,
        clipIndex: i,
        startMs: clip.startMs,
        endMs: clip.endMs,
      });
    }
  }

  const times = clips.flatMap((c) => [c.startMs, c.endMs]);
  const seen = new Set<string>();
  for (let i = 1; i < clips.length; i += 1) {
    const key = `${clips[i]!.startMs}`;
    if (seen.has(key)) {
      issues.push({
        code: "duplicate",
        message: "Duplicate clip boundary.",
        startMs: clips[i]!.startMs,
      });
    }
    seen.add(key);
  }
  void times;

  return {
    clips,
    issues,
    valid: issues.length === 0,
    coverageStartMs: clips[0]!.startMs,
    coverageEndMs: last.endMs,
    sourceDurationMs: duration,
  };
}

function neighborWindow(
  markers: SplitMarker[],
  durationMs: TimeMs,
  insertTime: TimeMs,
): { prev: TimeMs; next: TimeMs } {
  const times = uniqueSortedTimes(markers.map((m) => m.timeMs));
  let prev = 0;
  let next = durationMs;
  for (const t of times) {
    if (t < insertTime) prev = t;
    else if (t > insertTime) {
      next = t;
      break;
    }
  }
  return { prev, next };
}

export function describeInvalidPlacement(
  timeMs: TimeMs,
  prev: TimeMs,
  next: TimeMs,
): string {
  const left = timeMs - prev;
  const right = next - timeMs;
  if (timeMs <= prev || timeMs >= next) {
    return "Marker must sit strictly between neighboring boundaries.";
  }
  if (left < MIN_CLIP_MS) {
    return `Left clip would be ${(left / 1000).toFixed(2)}s (minimum 2.00s).`;
  }
  if (right < MIN_CLIP_MS) {
    return `Right clip would be ${(right / 1000).toFixed(2)}s (minimum 2.00s).`;
  }
  if (left > MAX_CLIP_MS) {
    return `Left clip would be ${(left / 1000).toFixed(2)}s (maximum 10.00s).`;
  }
  if (right > MAX_CLIP_MS) {
    return `Right clip would be ${(right / 1000).toFixed(2)}s (maximum 10.00s).`;
  }
  return "Invalid marker placement.";
}

export function canInsertMarker(
  timeMs: TimeMs,
  markers: SplitMarker[],
  durationMs: TimeMs,
  ignoreId?: string,
): { ok: true } | { ok: false; reason: string } {
  const duration = assertTimeMs(durationMs, "duration");
  const time = assertTimeMs(timeMs, "marker");
  if (time <= 0 || time >= duration) {
    return { ok: false, reason: "Marker must sit inside the source, not at either end." };
  }
  const others = ignoreId ? markers.filter((m) => m.id !== ignoreId) : markers;
  if (others.some((m) => m.timeMs === time)) {
    return { ok: false, reason: "A marker already exists at this time." };
  }
  const { prev, next } = neighborWindow(others, duration, time);
  const left = time - prev;
  const right = next - time;
  if (left < MIN_CLIP_MS || right < MIN_CLIP_MS) {
    return { ok: false, reason: describeInvalidPlacement(time, prev, next) };
  }
  return { ok: true };
}

export function isValidMarkerTime(
  timeMs: TimeMs,
  markers: SplitMarker[],
  durationMs: TimeMs,
  ignoreId?: string,
): { ok: true } | { ok: false; reason: string } {
  const inserted = canInsertMarker(timeMs, markers, durationMs, ignoreId);
  if (!inserted.ok) return inserted;
  const duration = assertTimeMs(durationMs, "duration");
  const time = assertTimeMs(timeMs, "marker");
  const others = ignoreId ? markers.filter((m) => m.id !== ignoreId) : markers;
  const { prev, next } = neighborWindow(others, duration, time);
  const left = time - prev;
  const right = next - time;
  if (left > MAX_CLIP_MS || right > MAX_CLIP_MS) {
    return { ok: false, reason: describeInvalidPlacement(time, prev, next) };
  }
  return { ok: true };
}

export function unresolvedClips(layout: LayoutAnalysis): ClipDefinition[] {
  return layout.clips.filter((clip) =>
    layout.issues.some(
      (issue) =>
        (issue.code === "too-long" || issue.code === "unresolved") &&
        (issue.clipIndex === clip.index ||
          (issue.startMs === clip.startMs && issue.endMs === clip.endMs)),
    ),
  );
}

export function extrasFromEndMarker(lastTime: TimeMs, durationMs: TimeMs): TimeMs[] {
  const duration = assertTimeMs(durationMs, "duration");
  const last = assertTimeMs(lastTime, "last");
  if (duration - last <= MAX_CLIP_MS) return [];

  const raw: TimeMs[] = [];
  for (let fromEnd = MAX_CLIP_MS; duration - fromEnd > last; fromEnd += MAX_CLIP_MS) {
    raw.unshift(duration - fromEnd);
  }

  if (raw.length === 0) return [];

  if (raw[0]! - last < MIN_CLIP_MS) {
    raw[0] = last + MIN_CLIP_MS;
  }

  const cleaned: TimeMs[] = [];
  let prev = last;
  for (const t of raw) {
    const time = assertTimeMs(t);
    if (time <= prev || time >= duration) continue;
    if (time - prev < MIN_CLIP_MS) continue;
    if (duration - time < MIN_CLIP_MS) continue;
    if (time - prev > MAX_CLIP_MS) {
      const inserted = extrasFromEndMarker(prev, time);
      for (const extra of inserted) {
        if (extra > prev && extra < time && extra - prev >= MIN_CLIP_MS) {
          cleaned.push(extra);
          prev = extra;
        }
      }
      if (time - prev < MIN_CLIP_MS || time - prev > MAX_CLIP_MS) continue;
    }
    cleaned.push(time);
    prev = time;
  }
  return cleaned;
}

export function tryAddMarker(
  timeMs: TimeMs,
  markers: SplitMarker[],
  durationMs: TimeMs,
): MarkerPlacementResult {
  const check = canInsertMarker(timeMs, markers, durationMs);
  if (!check.ok) return { ok: false, reason: check.reason, markers };
  const next = sortMarkers([...interiorMarkers(markers), makeMarker(timeMs)]);
  return {
    ok: true,
    markers: markers.some(isLockedMarker)
      ? ensureTerminalMarkers(next, durationMs)
      : next,
  };
}

export function tryMoveMarker(
  markerId: string,
  timeMs: TimeMs,
  markers: SplitMarker[],
  durationMs: TimeMs,
): MarkerPlacementResult {
  const existing = markers.find((m) => m.id === markerId);
  if (!existing) return { ok: false, reason: "Marker not found.", markers };
  if (isLockedMarker(existing)) {
    return {
      ok: false,
      reason: "Start and end markers are permanent.",
      markers,
    };
  }
  const duration = assertTimeMs(durationMs, "duration");
  const time = assertTimeMs(timeMs, "marker");
  if (time <= 0 || time >= duration) {
    return {
      ok: false,
      reason: "Marker must sit inside the source, not at either end.",
      markers,
    };
  }

  const sorted = sortMarkers(markers);
  const index = sorted.findIndex((m) => m.id === markerId);
  if (index < 0) return { ok: false, reason: "Marker not found.", markers };

  const prevBound = index > 0 ? sorted[index - 1]!.timeMs : 0;
  const nextBound = index + 1 < sorted.length ? sorted[index + 1]!.timeMs : duration;
  const left = time - prevBound;
  const right = nextBound - time;

  if (sorted.some((m, i) => i !== index && m.timeMs === time)) {
    return { ok: false, reason: "A marker already exists at this time.", markers };
  }
  if (left < MIN_CLIP_MS || left > MAX_CLIP_MS) {
    return {
      ok: false,
      reason: describeInvalidPlacement(time, prevBound, nextBound),
      markers,
    };
  }
  if (right >= MIN_CLIP_MS && right <= MAX_CLIP_MS) {
    const next = sortMarkers(
      markers.map((m) => (m.id === markerId ? { ...m, timeMs: time } : m)),
    );
    return { ok: true, markers: next };
  }
  if (right < MIN_CLIP_MS) {
    return {
      ok: false,
      reason: describeInvalidPlacement(time, prevBound, nextBound),
      markers,
    };
  }

  return reflowFollowingMarkers(sorted, index, time, duration, markers);
}

/**
 * When moving a marker would stretch the next clip past 10s, keep every
 * following clip's existing duration and rebuild from the new time. If the
 * last clip would still exceed 10s, extra splits are spawned backward from
 * the permanent end marker in 10.00s steps.
 */
export function reflowFollowingMarkers(
  sorted: SplitMarker[],
  index: number,
  newTime: TimeMs,
  durationMs: TimeMs,
  original: SplitMarker[],
): MarkerPlacementResult {
  const moved = sorted[index]!;
  const delta = newTime - moved.timeMs;
  const prefix = sorted.slice(0, index).filter((m) => !isLockedMarker(m) || m.kind === "start");
  const following = sorted.slice(index + 1).filter((m) => !isLockedMarker(m));
  const hadTerminals = original.some(isLockedMarker);

  const shifted: SplitMarker[] = [];
  for (const marker of following) {
    const t = assertTimeMs(marker.timeMs + delta);
    if (t <= newTime || t >= durationMs) continue;
    if (durationMs - t < MIN_CLIP_MS) continue;
    shifted.push({ ...marker, timeMs: t });
  }

  const lastT = shifted.at(-1)?.timeMs ?? newTime;
  const occupied = new Set<number>([newTime, ...shifted.map((m) => m.timeMs)]);
  const extras: SplitMarker[] = [];
  for (const t of extrasFromEndMarker(lastT, durationMs)) {
    if (occupied.has(t)) continue;
    extras.push(makeMarker(t));
    occupied.add(t);
  }

  const interiors = [
    ...prefix.filter((m) => !isLockedMarker(m)),
    { ...moved, timeMs: newTime },
    ...shifted,
    ...extras,
  ];
  const next = hadTerminals
    ? ensureTerminalMarkers(interiors, durationMs)
    : sortMarkers(interiors);

  const layout = analyzeClips(clipsFromMarkers(durationMs, next), durationMs, {
    allowShortFinal: false,
    allowLong: false,
  });
  if (!layout.valid) {
    return {
      ok: false,
      reason: layout.issues[0]?.message ?? "Cannot reflow following markers.",
      markers: original,
    };
  }
  return { ok: true, markers: next, cascaded: true };
}

export function tryDeleteMarker(
  markerId: string,
  markers: SplitMarker[],
  durationMs: TimeMs,
): MarkerPlacementResult {
  const existing = markers.find((m) => m.id === markerId);
  if (!existing) return { ok: false, reason: "Marker not found.", markers };
  if (isLockedMarker(existing)) {
    return {
      ok: false,
      reason: "Start and end markers are permanent.",
      markers,
    };
  }
  assertTimeMs(durationMs, "duration");
  const remaining = markers.filter((m) => m.id !== markerId);
  return { ok: true, markers: remaining };
}

export function nudgeMarker(
  markerId: string,
  deltaMs: number,
  markers: SplitMarker[],
  durationMs: TimeMs,
): MarkerPlacementResult {
  const existing = markers.find((m) => m.id === markerId);
  if (!existing) return { ok: false, reason: "Marker not found.", markers };
  return tryMoveMarker(markerId, existing.timeMs + deltaMs, markers, durationMs);
}

export function clipAtTime(clips: ClipDefinition[], timeMs: TimeMs): ClipDefinition | null {
  const t = assertTimeMs(timeMs);
  for (const clip of clips) {
    if (t >= clip.startMs && t < clip.endMs) return clip;
  }
  if (clips.length > 0 && t === clips[clips.length - 1]!.endMs) {
    return clips[clips.length - 1]!;
  }
  return null;
}

export function adjacentMarkersForClip(
  clip: ClipDefinition,
  markers: SplitMarker[],
): { start: SplitMarker | null; end: SplitMarker | null } {
  const start = markers.find((m) => m.timeMs === clip.startMs) ?? null;
  const end = markers.find((m) => m.timeMs === clip.endMs) ?? null;
  return { start, end };
}

export function numberedFilename(index: number, prefix: string, ext: string): string {
  const n = String(index + 1).padStart(3, "0");
  const cleanExt = ext.replace(/^\./, "");
  return `${prefix}_${n}.${cleanExt}`;
}

export function layoutToProcessingPlan(layout: LayoutAnalysis): ClipDefinition[] {
  if (!layout.valid) {
    throw new Error(
      layout.issues[0]?.message ?? "Timeline is not valid for chopping.",
    );
  }
  return layout.clips.map((clip, index) => ({
    ...clip,
    index,
  }));
}
