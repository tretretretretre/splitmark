import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import {
  AUTO_DURATIONS_MS,
  MAX_CLIP_MS,
  MIN_CLIP_MS,
  formatTimecode,
  parseTimecode,
  secondsToMs,
} from "./time.ts";
import {
  analyzeClips,
  autoSplit,
  buildLayout,
  clipsFromMarkers,
  ensureTerminalMarkers,
  extrasFromEndMarker,
  isLockedMarker,
  isValidMarkerTime,
  layoutToProcessingPlan,
  makeMarker,
  markersFromClips,
  numberedFilename,
  resetIdCountersForTests,
  tryAddMarker,
  tryDeleteMarker,
  tryMoveMarker,
  uniqueSortedTimes,
} from "./split-engine.ts";

beforeEach(() => {
  resetIdCountersForTests();
});

describe("timestamp precision", () => {
  it("formats hundredths as HH:MM:SS.xx", () => {
    assert.equal(formatTimecode(0), "00:00:00.00");
    assert.equal(formatTimecode(7_000), "00:00:07.00");
    assert.equal(formatTimecode(3_612_340), "01:00:12.34");
    assert.equal(formatTimecode(123), "00:00:00.12");
  });

  it("parses timecodes back to integer milliseconds", () => {
    assert.equal(parseTimecode("00:00:07.00"), 7_000);
    assert.equal(parseTimecode("1:00:12.34"), 3_612_340);
    assert.equal(parseTimecode("00:00:00.5"), 500);
  });

  it("rounds seconds without accumulating error", () => {
    let cursor = 0;
    for (let i = 0; i < 10_000; i += 1) {
      cursor += secondsToMs(0.1);
    }
    assert.equal(cursor, 1_000_000);
  });
});

describe("automatic splits 5–10 seconds", () => {
  for (const duration of AUTO_DURATIONS_MS) {
    it(`splits a long source into exact ${duration / 1000}s clips`, () => {
      const source = duration * 12;
      const clips = autoSplit(source, duration);
      assert.equal(clips.length, 12);
      for (const clip of clips) {
        assert.equal(clip.durationMs, duration);
        assert.equal(clip.endMs, clip.startMs + clip.durationMs);
      }
      assert.equal(clips[0]!.startMs, 0);
      assert.equal(clips.at(-1)!.endMs, source);
    });
  }

  it("keeps a short final remainder", () => {
    const clips = autoSplit(23_000, 7_000);
    assert.equal(clips.length, 4);
    assert.deepEqual(
      clips.map((c) => [c.startMs, c.endMs, c.durationMs]),
      [
        [0, 7_000, 7_000],
        [7_000, 14_000, 7_000],
        [14_000, 21_000, 7_000],
        [21_000, 23_000, 2_000],
      ],
    );
  });

  it("handles an exact divisible duration", () => {
    const clips = autoSplit(21_000, 7_000);
    assert.equal(clips.length, 3);
    assert.equal(clips.at(-1)!.durationMs, 7_000);
    assert.equal(clips.at(-1)!.endMs, 21_000);
  });

  it("does not drift across a very long duration", () => {
    const hour = 3_600_000;
    const clips = autoSplit(hour, 7_000);
    const expectedCount = Math.ceil(hour / 7_000);
    assert.equal(clips.length, expectedCount);
    assert.equal(clips[0]!.startMs, 0);
    assert.equal(clips.at(-1)!.endMs, hour);
    for (let i = 1; i < clips.length; i += 1) {
      assert.equal(clips[i]!.startMs, clips[i - 1]!.endMs);
    }
    const interiors = clips.slice(0, -1);
    assert.ok(interiors.every((c) => c.durationMs === 7_000));
    assert.equal(hour % 7_000, clips.at(-1)!.durationMs);
  });

  it("auto layout is valid even when the remainder is under 2s", () => {
    const layout = buildLayout({
      durationMs: 11_500,
      mode: "auto",
      autoDurationMs: 10_000,
      markers: [],
    });
    assert.equal(layout.valid, true);
    assert.equal(layout.clips.at(-1)!.durationMs, 1_500);
  });
});

describe("manual 2s minimum and 10s maximum", () => {
  it("accepts a 2-second clip", () => {
    const layout = buildLayout({
      durationMs: 8_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers: [makeMarker(2_000), makeMarker(6_000)],
    });
    assert.equal(layout.valid, true);
    assert.equal(layout.clips[0]!.durationMs, 2_000);
  });

  it("rejects a clip shorter than 2 seconds", () => {
    const result = tryAddMarker(1_500, [], 8_000);
    assert.equal(result.ok, false);
    assert.match(result.reason ?? "", /2\.00s/);
  });

  it("accepts a 10-second clip", () => {
    const layout = buildLayout({
      durationMs: 10_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers: [],
    });
    assert.equal(layout.valid, true);
    assert.equal(layout.clips[0]!.durationMs, 10_000);
  });

  it("rejects a clip longer than 10 seconds", () => {
    const layout = buildLayout({
      durationMs: 12_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers: [],
    });
    assert.equal(layout.valid, false);
    assert.ok(layout.issues.some((i) => i.code === "unresolved" || i.code === "too-long"));
  });

  it("allows placing a marker that leaves a neighbor longer than 10s", () => {
    const result = tryAddMarker(10_000, [], 50_000);
    assert.equal(result.ok, true);
    assert.deepEqual(
      result.markers.map((m) => m.timeMs),
      [10_000],
    );
    const layout = buildLayout({
      durationMs: 50_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers: result.markers,
    });
    assert.equal(layout.valid, false);
    assert.ok(layout.issues.some((i) => i.code === "too-long" || i.code === "unresolved"));
  });

  it("still rejects a marker closer than 2s to a neighbor", () => {
    const result = tryAddMarker(10_001, [], 12_000);
    assert.equal(result.ok, false);
  });
});

describe("invalid marker placement", () => {
  it("does not mutate markers on failure", () => {
    const original = [makeMarker(5_000)];
    const snapshot = original.map((m) => ({ ...m }));
    const result = tryAddMarker(500, original, 10_000);
    assert.equal(result.ok, false);
    assert.deepEqual(original, snapshot);
    assert.equal(result.markers.length, 1);
  });

  it("rejects markers at source start or end", () => {
    assert.equal(isValidMarkerTime(0, [], 10_000).ok, false);
    assert.equal(isValidMarkerTime(10_000, [], 10_000).ok, false);
  });

  it("rejects duplicate times", () => {
    const markers = [makeMarker(4_000)];
    const result = tryAddMarker(4_000, markers, 10_000);
    assert.equal(result.ok, false);
    assert.match(result.reason ?? "", /already exists/);
  });
});

describe("moving and deleting markers", () => {
  it("moves a marker and updates neighboring clip durations", () => {
    const a = makeMarker(4_000);
    const added = tryAddMarker(7_000, [a], 10_000);
    assert.equal(added.ok, true);
    const moved = tryMoveMarker(a.id, 5_000, added.markers, 10_000);
    assert.equal(moved.ok, true);
    const clips = clipsFromMarkers(10_000, moved.markers);
    assert.deepEqual(
      clips.map((c) => c.durationMs),
      [5_000, 2_000, 3_000],
    );
  });

  it("reflows following markers when the next clip would exceed 10s", () => {
    const markers = [10_000, 20_000, 30_000, 40_000].map((t) => makeMarker(t));
    const moved = tryMoveMarker(markers[0]!.id, 7_000, markers, 50_000);
    assert.equal(moved.ok, true);
    assert.equal(moved.cascaded, true);
    assert.deepEqual(
      moved.markers.map((m) => m.timeMs),
      [7_000, 17_000, 27_000, 37_000, 40_000],
    );
    assert.equal(moved.markers[1]!.id, markers[1]!.id);
    assert.equal(moved.markers[2]!.id, markers[2]!.id);
    assert.equal(moved.markers[3]!.id, markers[3]!.id);
    const clips = clipsFromMarkers(50_000, moved.markers);
    assert.deepEqual(
      clips.map((c) => c.durationMs),
      [7_000, 10_000, 10_000, 10_000, 3_000, 10_000],
    );
  });

  it("does not reflow when the next clip stays at or under 10s", () => {
    const a = makeMarker(5_000);
    const b = makeMarker(10_000);
    const c = makeMarker(15_000);
    const moved = tryMoveMarker(a.id, 3_000, [a, b, c], 20_000);
    assert.equal(moved.ok, true);
    assert.equal(moved.cascaded, undefined);
    assert.deepEqual(
      moved.markers.map((m) => m.timeMs),
      [3_000, 10_000, 15_000],
    );
  });

  it("preserves mixed following clip lengths while reflowing", () => {
    const a = makeMarker(10_000);
    const b = makeMarker(20_000);
    const c = makeMarker(24_000);
    const moved = tryMoveMarker(a.id, 6_000, [a, b, c], 34_000);
    assert.equal(moved.ok, true);
    assert.equal(moved.cascaded, true);
    assert.deepEqual(
      moved.markers.map((m) => m.timeMs),
      [6_000, 16_000, 20_000, 24_000],
    );
    assert.equal(moved.markers[1]!.id, b.id);
    assert.equal(moved.markers[2]!.id, c.id);
    assert.deepEqual(
      clipsFromMarkers(34_000, moved.markers).map((clip) => clip.durationMs),
      [6_000, 10_000, 4_000, 4_000, 10_000],
    );
  });

  it("adds a tail marker when a last-marker move would leave more than 10s", () => {
    const a = makeMarker(10_000);
    const b = makeMarker(20_000);
    const moved = tryMoveMarker(b.id, 12_000, [a, b], 30_000);
    assert.equal(moved.ok, true);
    assert.equal(moved.cascaded, true);
    assert.deepEqual(
      moved.markers.map((m) => m.timeMs),
      [10_000, 12_000, 20_000],
    );
    assert.deepEqual(
      clipsFromMarkers(30_000, moved.markers).map((c) => c.durationMs),
      [10_000, 2_000, 8_000, 10_000],
    );
  });

  it("snaps the extra tail marker so the final clip stays at least 2s", () => {
    const a = makeMarker(10_000);
    const moved = tryMoveMarker(a.id, 9_000, [a], 20_000);
    assert.equal(moved.ok, true);
    assert.equal(moved.cascaded, true);
    assert.deepEqual(
      moved.markers.map((m) => m.timeMs),
      [9_000, 11_000],
    );
    assert.deepEqual(
      clipsFromMarkers(20_000, moved.markers).map((c) => c.durationMs),
      [9_000, 2_000, 9_000],
    );
  });

  it("still refuses a move that would shrink the previous clip below 2s", () => {
    const a = makeMarker(10_000);
    const b = makeMarker(20_000);
    const result = tryMoveMarker(a.id, 1_000, [a, b], 30_000);
    assert.equal(result.ok, false);
    assert.equal(result.markers[0]!.timeMs, 10_000);
    assert.equal(result.markers[1]!.timeMs, 20_000);
  });

  it("keeps locked start and end markers while spawning extras from EOF", () => {
    const a = makeMarker(10_000);
    const b = makeMarker(20_000);
    const c = makeMarker(30_000);
    const d = makeMarker(40_000);
    const markers = ensureTerminalMarkers([a, b, c, d], 50_000);
    assert.equal(markers[0]!.kind, "start");
    assert.equal(markers.at(-1)!.kind, "end");
    assert.equal(markers[0]!.timeMs, 0);
    assert.equal(markers.at(-1)!.timeMs, 50_000);

    const moved = tryMoveMarker(a.id, 7_000, markers, 50_000);
    assert.equal(moved.ok, true);
    assert.equal(moved.markers[0]!.kind, "start");
    assert.equal(moved.markers[0]!.timeMs, 0);
    assert.equal(moved.markers.at(-1)!.kind, "end");
    assert.equal(moved.markers.at(-1)!.timeMs, 50_000);
    assert.deepEqual(
      moved.markers.filter((m) => m.kind !== "start" && m.kind !== "end").map((m) => m.timeMs),
      [7_000, 17_000, 27_000, 37_000, 40_000],
    );
  });

  it("refuses to move or delete start and end markers", () => {
    const markers = ensureTerminalMarkers([makeMarker(5_000)], 10_000);
    const start = markers[0]!;
    const end = markers.at(-1)!;
    assert.equal(tryMoveMarker(start.id, 3_000, markers, 10_000).ok, false);
    assert.equal(tryMoveMarker(end.id, 8_000, markers, 10_000).ok, false);
    assert.equal(tryDeleteMarker(start.id, markers, 10_000).ok, false);
    assert.equal(tryDeleteMarker(end.id, markers, 10_000).ok, false);
    assert.equal(markers.filter(isLockedMarker).length, 2);
  });

  it("can insert successive markers until a long file is fully resolved", () => {
    let markers = ensureTerminalMarkers([], 28_000);
    for (const t of [7_000, 14_000, 21_000]) {
      const added = tryAddMarker(t, markers, 28_000);
      assert.equal(added.ok, true, `should add marker at ${t}`);
      markers = added.markers;
    }
    const layout = buildLayout({
      durationMs: 28_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers,
    });
    assert.equal(layout.valid, true);
    assert.deepEqual(
      layout.clips.map((c) => c.durationMs),
      [7_000, 7_000, 7_000, 7_000],
    );
  });

  it("deletes a marker when the merged clip stays in range", () => {
    const a = makeMarker(4_000);
    const b = makeMarker(7_000);
    const result = tryDeleteMarker(a.id, [a, b], 10_000);
    assert.equal(result.ok, true);
    assert.equal(result.markers.length, 1);
    assert.equal(result.markers[0]!.id, b.id);
  });

  it("allows deleting a marker even if the merged clip exceeds 10s", () => {
    const a = makeMarker(8_000);
    const result = tryDeleteMarker(a.id, [a], 16_000);
    assert.equal(result.ok, true);
    assert.equal(result.markers.length, 0);
    const layout = buildLayout({
      durationMs: 16_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers: result.markers,
    });
    assert.equal(layout.valid, false);
    assert.ok(layout.issues.some((i) => i.code === "too-long" || i.code === "unresolved"));
  });
});

describe("gaps, overlaps, coverage, numbering", () => {
  it("detects a gap", () => {
    const layout = analyzeClips(
      [
        {
          id: "c1",
          index: 0,
          startMs: 0,
          endMs: 4_000,
          durationMs: 4_000,
        },
        {
          id: "c2",
          index: 1,
          startMs: 5_000,
          endMs: 9_000,
          durationMs: 4_000,
        },
      ],
      9_000,
      { allowShortFinal: false, allowLong: false },
    );
    assert.equal(layout.valid, false);
    assert.ok(layout.issues.some((i) => i.code === "gap"));
  });

  it("detects an overlap", () => {
    const layout = analyzeClips(
      [
        { id: "c1", index: 0, startMs: 0, endMs: 5_000, durationMs: 5_000 },
        { id: "c2", index: 1, startMs: 4_000, endMs: 9_000, durationMs: 5_000 },
      ],
      9_000,
      { allowShortFinal: false, allowLong: false },
    );
    assert.equal(layout.valid, false);
    assert.ok(layout.issues.some((i) => i.code === "overlap"));
  });

  it("timeline-to-clip conversion covers 0 → duration with no gaps", () => {
    const markers = [makeMarker(3_000), makeMarker(8_000)];
    const clips = clipsFromMarkers(12_000, markers);
    const layout = analyzeClips(clips, 12_000, {
      allowShortFinal: false,
      allowLong: false,
    });
    assert.equal(layout.valid, true);
    assert.equal(layout.clips[0]!.startMs, 0);
    assert.equal(layout.clips.at(-1)!.endMs, 12_000);
    for (let i = 1; i < layout.clips.length; i += 1) {
      assert.equal(layout.clips[i]!.startMs, layout.clips[i - 1]!.endMs);
    }
  });

  it("numbers clips from 1 via zero-padded filenames", () => {
    const clips = autoSplit(21_000, 7_000);
    assert.deepEqual(
      clips.map((c) => numberedFilename(c.index, "clip", "mp4")),
      ["clip_001.mp4", "clip_002.mp4", "clip_003.mp4"],
    );
  });

  it("processing plan throws on an invalid layout", () => {
    const layout = buildLayout({
      durationMs: 15_000,
      mode: "manual",
      autoDurationMs: 5_000,
      markers: [],
    });
    assert.throws(() => layoutToProcessingPlan(layout));
  });

  it("uniqueSortedTimes drops duplicates without float noise", () => {
    assert.deepEqual(uniqueSortedTimes([7000, 0.4, 7000, 14000]), [0, 7000, 14000]);
  });

  it("markersFromClips round-trips auto splits", () => {
    const clips = autoSplit(23_000, 7_000);
    const markers = markersFromClips(clips);
    const again = clipsFromMarkers(23_000, markers);
    assert.deepEqual(
      again.map((c) => [c.startMs, c.endMs]),
      clips.map((c) => [c.startMs, c.endMs]),
    );
  });
});

describe("selection helpers", () => {
  it("selecting a subset of generated indices is stable", () => {
    const clips = autoSplit(30_000, 5_000);
    const selected = new Set([clips[1]!.id, clips[4]!.id]);
    const picked = clips.filter((c) => selected.has(c.id));
    assert.equal(picked.length, 2);
    assert.equal(picked[0]!.index, 1);
    assert.equal(picked[1]!.index, 4);
  });
});

void MIN_CLIP_MS;
void MAX_CLIP_MS;
