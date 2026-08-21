//#region node_modules/.nitro/vite/services/ssr/assets/split-engine-BHWan3Cs.js
var AUTO_DURATIONS_MS = [
	5e3,
	6e3,
	7e3,
	8e3,
	9e3,
	1e4
];
function assertTimeMs(value, label = "time") {
	if (!Number.isFinite(value)) throw new Error(`${label} is not a finite number`);
	return Math.round(value);
}
function secondsToMs(seconds) {
	if (!Number.isFinite(seconds)) return 0;
	return Math.round(seconds * 1e3);
}
/** HH:MM:SS.xx with hundredths of a second. */
function formatTimecode(ms) {
	const clamped = Math.max(0, Math.round(ms));
	const hundredths = Math.floor(clamped % 1e3 / 10);
	const totalSeconds = Math.floor(clamped / 1e3);
	const s = totalSeconds % 60;
	const totalMinutes = Math.floor(totalSeconds / 60);
	const m = totalMinutes % 60;
	return `${pad2(Math.floor(totalMinutes / 60))}:${pad2(m)}:${pad2(s)}.${pad2(hundredths)}`;
}
function formatDurationSeconds(ms) {
	const clamped = Math.max(0, Math.round(ms));
	const hundredths = Math.floor(clamped % 1e3 / 10);
	const seconds = clamped / 1e3;
	if (seconds < 10) return `${seconds.toFixed(2)}s`;
	if (hundredths === 0) return `${Math.round(seconds)}s`;
	return `${seconds.toFixed(2)}s`;
}
function pad2(n) {
	return String(n).padStart(2, "0");
}
var markerSeq = 0;
function nextMarkerId() {
	markerSeq += 1;
	return `m_${markerSeq}`;
}
function makeMarker(timeMs, id) {
	return {
		id: id ?? nextMarkerId(),
		timeMs: assertTimeMs(timeMs, "marker")
	};
}
function makeClip(index, startMs, endMs, id) {
	const start = assertTimeMs(startMs, "clip start");
	const end = assertTimeMs(endMs, "clip end");
	return {
		id: id ?? `clip_${start}_${end}`,
		index,
		startMs: start,
		endMs: end,
		durationMs: end - start
	};
}
function sortMarkers(markers) {
	return [...markers].sort((a, b) => a.timeMs - b.timeMs || a.id.localeCompare(b.id));
}
/** Automatic splits from 0 in exact integer intervals. Last clip may be shorter. */
function autoSplit(durationMs, clipMs) {
	const duration = assertTimeMs(durationMs, "duration");
	const size = assertTimeMs(clipMs, "clip length");
	if (duration <= 0) return [];
	if (size <= 0) throw new Error("Automatic clip length must be positive");
	const clips = [];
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
function markersFromClips(clips) {
	return clips.slice(0, -1).map((clip) => makeMarker(clip.endMs));
}
function clipsFromBounds(durationMs, interiorTimesMs) {
	const duration = assertTimeMs(durationMs, "duration");
	const bounds = [
		0,
		...uniqueSortedTimes(interiorTimesMs.filter((t) => t > 0 && t < duration)),
		duration
	];
	const clips = [];
	for (let i = 0; i < bounds.length - 1; i += 1) clips.push(makeClip(i, bounds[i], bounds[i + 1]));
	return clips;
}
function clipsFromMarkers(durationMs, markers) {
	return clipsFromBounds(durationMs, markers.map((m) => m.timeMs));
}
function uniqueSortedTimes(times) {
	const rounded = times.map((t) => assertTimeMs(t));
	rounded.sort((a, b) => a - b);
	const out = [];
	for (const t of rounded) if (out.length === 0 || out[out.length - 1] !== t) out.push(t);
	return out;
}
function buildLayout(args) {
	const duration = assertTimeMs(args.durationMs, "duration");
	if (duration <= 0) return {
		clips: [],
		issues: [{
			code: "empty",
			message: "Source duration is zero."
		}],
		valid: false,
		coverageStartMs: 0,
		coverageEndMs: 0,
		sourceDurationMs: duration
	};
	if (args.mode === "auto") return analyzeClips(autoSplit(duration, args.autoDurationMs), duration, {
		allowShortFinal: true,
		allowLong: false
	});
	return analyzeClips(clipsFromMarkers(duration, args.markers), duration, {
		allowShortFinal: false,
		allowLong: false
	});
}
function analyzeClips(clips, durationMs, options) {
	const duration = assertTimeMs(durationMs, "duration");
	const issues = [];
	if (clips.length === 0) {
		issues.push({
			code: "empty",
			message: "No clips defined."
		});
		return {
			clips,
			issues,
			valid: false,
			coverageStartMs: 0,
			coverageEndMs: 0,
			sourceDurationMs: duration
		};
	}
	if (clips[0].startMs !== 0) issues.push({
		code: "incomplete-coverage",
		message: "The first clip must start at 00:00:00.00.",
		startMs: 0,
		endMs: clips[0].startMs,
		clipIndex: 0
	});
	const last = clips[clips.length - 1];
	if (last.endMs !== duration) issues.push({
		code: "incomplete-coverage",
		message: "The final clip must end at the source duration.",
		startMs: last.endMs,
		endMs: duration,
		clipIndex: last.index
	});
	for (let i = 0; i < clips.length; i += 1) {
		const clip = clips[i];
		if (clip.endMs < clip.startMs) {
			issues.push({
				code: "unordered",
				message: `Clip ${clip.index + 1} ends before it starts.`,
				clipIndex: i,
				startMs: clip.startMs,
				endMs: clip.endMs
			});
			continue;
		}
		if (clip.durationMs <= 0) issues.push({
			code: "too-short",
			message: `Clip ${clip.index + 1} has no duration.`,
			clipIndex: i,
			startMs: clip.startMs,
			endMs: clip.endMs
		});
		if (clip.startMs < 0 || clip.endMs > duration) issues.push({
			code: "out-of-range",
			message: `Clip ${clip.index + 1} extends outside the source.`,
			clipIndex: i,
			startMs: clip.startMs,
			endMs: clip.endMs
		});
		if (i > 0) {
			const prev = clips[i - 1];
			if (clip.startMs > prev.endMs) issues.push({
				code: "gap",
				message: `Gap between clip ${prev.index + 1} and clip ${clip.index + 1}.`,
				startMs: prev.endMs,
				endMs: clip.startMs,
				clipIndex: i
			});
			else if (clip.startMs < prev.endMs) issues.push({
				code: "overlap",
				message: `Clip ${clip.index + 1} overlaps clip ${prev.index + 1}.`,
				startMs: clip.startMs,
				endMs: prev.endMs,
				clipIndex: i
			});
		}
		const isFinal = i === clips.length - 1;
		const allowShort = options.allowShortFinal && isFinal;
		if (clip.durationMs < 2e3 && clip.durationMs > 0 && !allowShort) issues.push({
			code: "too-short",
			message: `Clip ${clip.index + 1} is shorter than 2.00s.`,
			clipIndex: i,
			startMs: clip.startMs,
			endMs: clip.endMs
		});
		if (!options.allowLong && clip.durationMs > 1e4) issues.push({
			code: isFinal ? "unresolved" : "too-long",
			message: `Clip ${clip.index + 1} is longer than 10.00s.`,
			clipIndex: i,
			startMs: clip.startMs,
			endMs: clip.endMs
		});
	}
	clips.flatMap((c) => [c.startMs, c.endMs]);
	const seen = /* @__PURE__ */ new Set();
	for (let i = 1; i < clips.length; i += 1) {
		const key = `${clips[i].startMs}`;
		if (seen.has(key)) issues.push({
			code: "duplicate",
			message: "Duplicate clip boundary.",
			startMs: clips[i].startMs
		});
		seen.add(key);
	}
	return {
		clips,
		issues,
		valid: issues.length === 0,
		coverageStartMs: clips[0].startMs,
		coverageEndMs: last.endMs,
		sourceDurationMs: duration
	};
}
function neighborWindow(markers, durationMs, insertTime) {
	const times = uniqueSortedTimes(markers.map((m) => m.timeMs));
	let prev = 0;
	let next = durationMs;
	for (const t of times) if (t < insertTime) prev = t;
	else if (t > insertTime) {
		next = t;
		break;
	}
	return {
		prev,
		next
	};
}
function describeInvalidPlacement(timeMs, prev, next) {
	const left = timeMs - prev;
	const right = next - timeMs;
	if (timeMs <= prev || timeMs >= next) return "Marker must sit strictly between neighboring boundaries.";
	if (left < 2e3) return `Left clip would be ${(left / 1e3).toFixed(2)}s (minimum 2.00s).`;
	if (right < 2e3) return `Right clip would be ${(right / 1e3).toFixed(2)}s (minimum 2.00s).`;
	if (left > 1e4) return `Left clip would be ${(left / 1e3).toFixed(2)}s (maximum 10.00s).`;
	if (right > 1e4) return `Right clip would be ${(right / 1e3).toFixed(2)}s (maximum 10.00s).`;
	return "Invalid marker placement.";
}
function isValidMarkerTime(timeMs, markers, durationMs, ignoreId) {
	const duration = assertTimeMs(durationMs, "duration");
	const time = assertTimeMs(timeMs, "marker");
	if (time <= 0 || time >= duration) return {
		ok: false,
		reason: "Marker must sit inside the source, not at either end."
	};
	const others = ignoreId ? markers.filter((m) => m.id !== ignoreId) : markers;
	if (others.some((m) => m.timeMs === time)) return {
		ok: false,
		reason: "A marker already exists at this time."
	};
	const { prev, next } = neighborWindow(others, duration, time);
	const left = time - prev;
	const right = next - time;
	if (left < 2e3 || right < 2e3 || left > 1e4 || right > 1e4) return {
		ok: false,
		reason: describeInvalidPlacement(time, prev, next)
	};
	return { ok: true };
}
function tryAddMarker(timeMs, markers, durationMs) {
	const check = isValidMarkerTime(timeMs, markers, durationMs);
	if (!check.ok) return {
		ok: false,
		reason: check.reason,
		markers
	};
	return {
		ok: true,
		markers: sortMarkers([...markers, makeMarker(timeMs)])
	};
}
function tryMoveMarker(markerId, timeMs, markers, durationMs) {
	if (!markers.find((m) => m.id === markerId)) return {
		ok: false,
		reason: "Marker not found.",
		markers
	};
	const check = isValidMarkerTime(timeMs, markers, durationMs, markerId);
	if (!check.ok) return {
		ok: false,
		reason: check.reason,
		markers
	};
	return {
		ok: true,
		markers: sortMarkers(markers.map((m) => m.id === markerId ? {
			...m,
			timeMs: assertTimeMs(timeMs)
		} : m))
	};
}
function tryDeleteMarker(markerId, markers, durationMs) {
	if (!markers.find((m) => m.id === markerId)) return {
		ok: false,
		reason: "Marker not found.",
		markers
	};
	const remaining = markers.filter((m) => m.id !== markerId);
	const layout = analyzeClips(clipsFromMarkers(durationMs, remaining), durationMs, {
		allowShortFinal: false,
		allowLong: false
	});
	if (!layout.valid) return {
		ok: false,
		reason: layout.issues.find((i) => i.code === "too-long" || i.code === "unresolved")?.message ?? "Deleting this marker would create an invalid clip.",
		markers
	};
	return {
		ok: true,
		markers: remaining
	};
}
function nudgeMarker(markerId, deltaMs, markers, durationMs) {
	const existing = markers.find((m) => m.id === markerId);
	if (!existing) return {
		ok: false,
		reason: "Marker not found.",
		markers
	};
	return tryMoveMarker(markerId, existing.timeMs + deltaMs, markers, durationMs);
}
function clipAtTime(clips, timeMs) {
	const t = assertTimeMs(timeMs);
	for (const clip of clips) if (t >= clip.startMs && t < clip.endMs) return clip;
	if (clips.length > 0 && t === clips[clips.length - 1].endMs) return clips[clips.length - 1];
	return null;
}
function numberedFilename(index, prefix, ext) {
	return `${prefix}_${String(index + 1).padStart(3, "0")}.${ext.replace(/^\./, "")}`;
}
function layoutToProcessingPlan(layout) {
	if (!layout.valid) throw new Error(layout.issues[0]?.message ?? "Timeline is not valid for chopping.");
	return layout.clips.map((clip, index) => ({
		...clip,
		index
	}));
}
//#endregion
export { formatTimecode as a, markersFromClips as c, secondsToMs as d, tryAddMarker as f, formatDurationSeconds as i, nudgeMarker as l, tryMoveMarker as m, buildLayout as n, isValidMarkerTime as o, tryDeleteMarker as p, clipAtTime as r, layoutToProcessingPlan as s, AUTO_DURATIONS_MS as t, numberedFilename as u };
