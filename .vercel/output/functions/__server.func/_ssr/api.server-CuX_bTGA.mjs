import { d as secondsToMs, n as buildLayout, s as layoutToProcessingPlan, t as AUTO_DURATIONS_MS, u as numberedFilename } from "./split-engine-BHWan3Cs.mjs";
import { createRequire } from "node:module";
import { createWriteStream } from "node:fs";
import path from "node:path";
import { mkdir, open, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import os from "node:os";
//#region node_modules/.nitro/vite/services/ssr/assets/api.server-CuX_bTGA.js
var FFMPEG_BIN = process.env.FFMPEG_PATH ?? "ffmpeg";
var FfmpegError = class extends Error {
	stderr;
	args;
	constructor(message, stderr, args) {
		super(message);
		this.name = "FfmpegError";
		this.stderr = stderr;
		this.args = args;
	}
};
async function runFfmpeg(args, options = {}) {
	const { signal, timeoutMs = 9e5, onProgress } = options;
	return new Promise((resolve, reject) => {
		const child = spawn(FFMPEG_BIN, [
			"-hide_banner",
			"-nostdin",
			...args
		], { stdio: [
			"ignore",
			"pipe",
			"pipe"
		] });
		let stderr = "";
		const timer = setTimeout(() => {
			child.kill("SIGKILL");
			reject(new FfmpegError("FFmpeg timed out.", stderr, args));
		}, timeoutMs);
		const onAbort = () => {
			child.kill("SIGKILL");
		};
		signal?.addEventListener("abort", onAbort);
		child.stderr.on("data", (chunk) => {
			const text = chunk.toString("utf8");
			stderr += text;
			onProgress?.(text);
		});
		child.stdout.on("data", () => {});
		child.on("error", (err) => {
			clearTimeout(timer);
			signal?.removeEventListener("abort", onAbort);
			reject(err);
		});
		child.on("close", (code) => {
			clearTimeout(timer);
			signal?.removeEventListener("abort", onAbort);
			if (signal?.aborted) {
				reject(new FfmpegError("FFmpeg cancelled.", stderr, args));
				return;
			}
			if (code !== 0) {
				reject(new FfmpegError(`FFmpeg exited with code ${code ?? "unknown"}.`, stderr.slice(-4e3), args));
				return;
			}
			resolve({ stderr });
		});
	});
}
async function probeFile(filePath) {
	const info = await new Promise((resolve, reject) => {
		const child = spawn(FFMPEG_BIN, [
			"-hide_banner",
			"-i",
			filePath
		], { stdio: [
			"ignore",
			"pipe",
			"pipe"
		] });
		let stderr = "";
		child.stderr.on("data", (c) => {
			stderr += c.toString("utf8");
		});
		child.on("error", reject);
		child.on("close", () => resolve(stderr));
	});
	const fileStat = await stat(filePath);
	const filename = path.basename(filePath);
	const durationMatch = info.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
	if (!durationMatch) throw new Error("Could not read a duration from this file. It may be corrupted or an unsupported container.");
	const durationMs = secondsToMs(Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3]));
	const formatName = info.match(/Input #\d+,\s*([^,]+),/)?.[1]?.trim() ?? "unknown";
	const bitrateMatch = info.match(/bitrate:\s*(\d+)\s*kb\/s/);
	const bitrate = bitrateMatch ? Number(bitrateMatch[1]) * 1e3 : void 0;
	const streams = [];
	const lines = info.split("\n");
	for (const line of lines) {
		const m = /Stream #\d+:(\d+).*?:\s*(Video|Audio|Subtitle|Data|Attachment):\s*(.+)$/.exec(line.trim());
		if (!m) continue;
		const typeRaw = m[2].toLowerCase();
		const rest = m[3];
		const codec = rest.split(",")[0].trim().split(" ")[0].trim();
		const stream = {
			index: Number(m[1]),
			type: typeRaw === "video" ? "video" : typeRaw === "audio" ? "audio" : "other",
			codec,
			codecLong: rest.split(",")[0].trim()
		};
		if (stream.type === "video") {
			const dim = rest.match(/(\d{2,5})x(\d{2,5})/);
			if (dim) {
				stream.width = Number(dim[1]);
				stream.height = Number(dim[2]);
			}
			const fps = rest.match(/(\d+(?:\.\d+)?)\s*fps/);
			if (fps) stream.fps = Number(fps[1]);
			const br = rest.match(/(\d+)\s*kb\/s/);
			if (br) stream.bitrate = Number(br[1]) * 1e3;
		}
		if (stream.type === "audio") {
			const sr = rest.match(/(\d+)\s*Hz/);
			if (sr) stream.sampleRate = Number(sr[1]);
			if (/\bmono\b/i.test(rest)) stream.channels = 1;
			else if (/\bstereo\b/i.test(rest)) stream.channels = 2;
			else {
				const ch = rest.match(/(\d)\s*channels/i);
				if (ch) stream.channels = Number(ch[1]);
			}
			const br = rest.match(/(\d+)\s*kb\/s/);
			if (br) stream.bitrate = Number(br[1]) * 1e3;
		}
		streams.push(stream);
	}
	const video = streams.find((s) => s.type === "video");
	const audio = streams.find((s) => s.type === "audio");
	const hasVideo = Boolean(video);
	const hasAudio = Boolean(audio);
	const kind = hasVideo ? "video" : "audio";
	const ext = path.extname(filename).toLowerCase();
	const browserPlayable = isBrowserPlayable({
		ext,
		formatName,
		videoCodec: video?.codec,
		audioCodec: audio?.codec,
		hasVideo
	});
	return {
		filename,
		sizeBytes: fileStat.size,
		mimeType: guessMime(ext, kind),
		formatName,
		kind,
		durationMs,
		hasVideo,
		hasAudio,
		width: video?.width,
		height: video?.height,
		fps: video?.fps,
		videoCodec: video?.codec,
		audioCodec: audio?.codec,
		bitrate,
		streams,
		browserPlayable
	};
}
function isBrowserPlayable(input) {
	const ext = input.ext.replace(/^\./, "").toLowerCase();
	const v = (input.videoCodec ?? "").toLowerCase();
	const a = (input.audioCodec ?? "").toLowerCase();
	const fmt = input.formatName.toLowerCase();
	if (input.hasVideo) {
		const containerOk = [
			"mp4",
			"m4v",
			"webm",
			"mov"
		].includes(ext) || /mp4|mov|webm|ism/.test(fmt);
		const videoOk = /h264|avc|vp8|vp9|av1/.test(v) || v === "" || ext === "webm" || ext === "mp4";
		return containerOk && videoOk && !/mpeg-|wmv|mpeg4/.test(v);
	}
	return [
		"mp3",
		"wav",
		"ogg",
		"opus",
		"m4a",
		"aac",
		"flac",
		"mp4"
	].includes(ext) || /mp3|wav|ogg|aac|flac|mp4/.test(fmt) || /mp3|aac|pcm|vorbis|opus|flac/.test(a);
}
function guessMime(ext, kind) {
	return {
		mp4: "video/mp4",
		m4v: "video/mp4",
		mov: "video/quicktime",
		webm: "video/webm",
		mkv: "video/x-matroska",
		avi: "video/x-msvideo",
		mpg: "video/mpeg",
		mpeg: "video/mpeg",
		mp3: "audio/mpeg",
		wav: "audio/wav",
		m4a: "audio/mp4",
		aac: "audio/aac",
		flac: "audio/flac",
		ogg: "audio/ogg",
		opus: "audio/ogg",
		wma: "audio/x-ms-wma"
	}[ext.replace(/^\./, "").toLowerCase()] ?? (kind === "video" ? "video/mp4" : "audio/mpeg");
}
function msToFfmpeg(ms) {
	const clamped = Math.max(0, Math.round(ms));
	const hours = Math.floor(clamped / 36e5);
	const minutes = Math.floor(clamped % 36e5 / 6e4);
	const seconds = Math.floor(clamped % 6e4 / 1e3);
	const millis = clamped % 1e3;
	const pad = (n, w = 2) => String(n).padStart(w, "0");
	return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(millis, 3)}`;
}
async function cutClip(args) {
	await mkdir(path.dirname(args.outputPath), { recursive: true });
	const start = msToFfmpeg(args.startMs);
	const duration = msToFfmpeg(args.durationMs);
	const ext = path.extname(args.outputPath).toLowerCase();
	if (args.mode === "fast-copy") {
		await runFfmpeg([
			"-ss",
			start,
			"-i",
			args.inputPath,
			"-t",
			duration,
			"-c",
			"copy",
			"-avoid_negative_ts",
			"make_zero",
			"-y",
			args.outputPath
		], { signal: args.signal });
		return;
	}
	if (!args.hasVideo) {
		const audioArgs = ext === ".wav" ? ["-c:a", "pcm_s16le"] : ext === ".flac" ? ["-c:a", "flac"] : ext === ".ogg" || ext === ".opus" ? [
			"-c:a",
			"libopus",
			"-b:a",
			"128k"
		] : [
			"-c:a",
			"libmp3lame",
			"-q:a",
			"2"
		];
		await runFfmpeg([
			"-ss",
			start,
			"-i",
			args.inputPath,
			"-t",
			duration,
			"-vn",
			...audioArgs,
			"-y",
			args.outputPath
		], { signal: args.signal });
		return;
	}
	const videoEncode = [
		"-c:v",
		"libx264",
		"-preset",
		"veryfast",
		"-crf",
		"18",
		"-pix_fmt",
		"yuv420p"
	];
	const audioEncode = args.hasAudio ? [
		"-c:a",
		"aac",
		"-b:a",
		"192k"
	] : ["-an"];
	await runFfmpeg([
		"-ss",
		start,
		"-i",
		args.inputPath,
		"-t",
		duration,
		...videoEncode,
		...audioEncode,
		"-movflags",
		"+faststart",
		"-avoid_negative_ts",
		"make_zero",
		"-y",
		args.outputPath
	], { signal: args.signal });
}
async function extractStartFrame(args) {
	await mkdir(path.dirname(args.outputPath), { recursive: true });
	await runFfmpeg([
		"-ss",
		msToFfmpeg(args.timeMs),
		"-i",
		args.inputPath,
		"-frames:v",
		"1",
		"-q:v",
		"2",
		"-y",
		args.outputPath
	], { signal: args.signal });
}
async function stripAudio(args) {
	await mkdir(path.dirname(args.outputPath), { recursive: true });
	await runFfmpeg([
		"-i",
		args.inputPath,
		"-c:v",
		"copy",
		"-an",
		"-y",
		args.outputPath
	], { signal: args.signal });
}
async function extractAudioWav(args) {
	await mkdir(path.dirname(args.outputPath), { recursive: true });
	await runFfmpeg([
		"-i",
		args.inputPath,
		"-vn",
		"-ac",
		"1",
		"-ar",
		"16000",
		"-c:a",
		"pcm_s16le",
		"-y",
		args.outputPath
	], { signal: args.signal });
}
async function generateWaveformPeaks(inputPath, options = {}) {
	const peaksPerSecond = options.peaksPerSecond ?? 20;
	const sampleRate = 8e3;
	const samplesPerPeak = Math.max(1, Math.round(sampleRate / peaksPerSecond));
	const args = [
		"-hide_banner",
		"-nostdin",
		"-i",
		inputPath,
		"-ac",
		"1",
		"-ar",
		String(sampleRate),
		"-f",
		"s16le",
		"pipe:1"
	];
	const peaks = [];
	await new Promise((resolve, reject) => {
		const child = spawn(FFMPEG_BIN, args, { stdio: [
			"ignore",
			"pipe",
			"pipe"
		] });
		let leftover = Buffer.alloc(0);
		let min = 32767;
		let max = -32768;
		let count = 0;
		let stderr = "";
		const onAbort = () => child.kill("SIGKILL");
		options.signal?.addEventListener("abort", onAbort);
		child.stderr.on("data", (c) => {
			stderr += c.toString("utf8");
		});
		child.stdout.on("data", (chunk) => {
			const buf = leftover.length ? Buffer.concat([leftover, chunk]) : chunk;
			const even = buf.length - buf.length % 2;
			for (let i = 0; i < even; i += 2) {
				const sample = buf.readInt16LE(i);
				if (sample < min) min = sample;
				if (sample > max) max = sample;
				count += 1;
				if (count >= samplesPerPeak) {
					peaks.push(encodePeak(min), encodePeak(max));
					min = 32767;
					max = -32768;
					count = 0;
				}
			}
			leftover = Buffer.from(buf.subarray(even));
		});
		child.on("error", (err) => {
			options.signal?.removeEventListener("abort", onAbort);
			reject(err);
		});
		child.on("close", (code) => {
			options.signal?.removeEventListener("abort", onAbort);
			if (options.signal?.aborted) {
				reject(new FfmpegError("Waveform cancelled.", stderr, args));
				return;
			}
			if (count > 0) peaks.push(encodePeak(min), encodePeak(max));
			if (code !== 0 && peaks.length === 0) {
				reject(new FfmpegError("Could not extract audio waveform.", stderr.slice(-2e3), args));
				return;
			}
			resolve();
		});
	});
	return Uint8Array.from(peaks);
}
function encodePeak(sample) {
	const n = Math.abs(sample) / 32768;
	return Math.max(0, Math.min(255, Math.round(n * 255)));
}
async function writeBinaryFile(filePath, data) {
	await mkdir(path.dirname(filePath), { recursive: true });
	await new Promise((resolve, reject) => {
		const stream = createWriteStream(filePath);
		stream.on("error", reject);
		stream.on("finish", resolve);
		stream.end(Buffer.from(data));
	});
}
var ROOT = path.join(os.tmpdir(), "splitmark");
var SESSION_TTL_MS = 432e5;
function sessionDir(id) {
	return path.join(ROOT, sanitizeId(id));
}
function sanitizeId(id) {
	if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Invalid session id.");
	return id;
}
async function ensureRoot() {
	await mkdir(ROOT, { recursive: true });
}
function sourcePath(session) {
	return path.join(sessionDir(session.id), `source${session.sourceExt}`);
}
function clipDir(id) {
	return path.join(sessionDir(id), "clips");
}
function thumbDir(id) {
	return path.join(sessionDir(id), "thumbs");
}
function waveformPath(id) {
	return path.join(sessionDir(id), "waveform.bin");
}
async function createSession(input) {
	await ensureRoot();
	const id = crypto.randomUUID().replace(/-/g, "");
	const ext = extFromName(input.originalName, input.mimeType);
	const record = {
		id,
		createdAt: Date.now(),
		updatedAt: Date.now(),
		originalName: path.basename(input.originalName),
		mimeType: input.mimeType,
		sizeBytes: input.sizeBytes,
		sourceExt: ext,
		uploadComplete: false,
		bytesReceived: 0,
		clips: [],
		images: [],
		transcripts: []
	};
	await mkdir(sessionDir(id), { recursive: true });
	await mkdir(clipDir(id), { recursive: true });
	await mkdir(thumbDir(id), { recursive: true });
	const src = sourcePath(record);
	const fh = await open(src, "w");
	try {
		if (input.sizeBytes > 0) await fh.truncate(input.sizeBytes);
	} finally {
		await fh.close();
	}
	await saveSession(record);
	return record;
}
async function saveSession(record) {
	record.updatedAt = Date.now();
	const file = path.join(sessionDir(record.id), "meta.json");
	await writeFile(file, JSON.stringify(record), "utf8");
}
async function loadSession(id) {
	try {
		const raw = await readFile(path.join(sessionDir(id), "meta.json"), "utf8");
		return JSON.parse(raw);
	} catch {
		return null;
	}
}
async function writeChunk(session, offset, data) {
	if (offset < 0 || offset + data.length > session.sizeBytes) throw new Error("Chunk is outside the declared file size.");
	const fh = await open(sourcePath(session), "r+");
	try {
		await fh.write(data, 0, data.length, offset);
	} finally {
		await fh.close();
	}
	session.bytesReceived = Math.min(session.sizeBytes, session.bytesReceived + data.length);
	await saveSession(session);
	return session;
}
async function deleteSession(id) {
	await rm(sessionDir(id), {
		recursive: true,
		force: true
	});
}
async function cleanupExpired(now = Date.now()) {
	await ensureRoot();
	let removed = 0;
	const entries = await readdir(ROOT, { withFileTypes: true });
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const metaPath = path.join(ROOT, entry.name, "meta.json");
		try {
			const raw = await readFile(metaPath, "utf8");
			if (now - JSON.parse(raw).updatedAt > SESSION_TTL_MS) {
				await rm(path.join(ROOT, entry.name), {
					recursive: true,
					force: true
				});
				removed += 1;
			}
		} catch {
			const dir = path.join(ROOT, entry.name);
			try {
				if (now - (await stat(dir)).mtimeMs > SESSION_TTL_MS) {
					await rm(dir, {
						recursive: true,
						force: true
					});
					removed += 1;
				}
			} catch {}
		}
	}
	return removed;
}
function extFromName(name, mime) {
	const ext = path.extname(name).toLowerCase();
	if (ext && ext.length <= 8) return ext;
	if (mime.includes("mp4")) return ".mp4";
	if (mime.includes("webm")) return ".webm";
	if (mime.includes("mpeg")) return ".mp3";
	if (mime.includes("wav")) return ".wav";
	return ".bin";
}
function outputExtForSource(session, kind) {
	if (kind === "video") return ".mp4";
	const ext = session.sourceExt.toLowerCase();
	if ([
		".mp3",
		".wav",
		".m4a",
		".flac",
		".ogg",
		".opus",
		".aac"
	].includes(ext)) return ext;
	return ".mp3";
}
var cleanupTimer = null;
function startCleanupLoop() {
	if (cleanupTimer) return;
	cleanupTimer = setInterval(() => {
		cleanupExpired().catch(() => void 0);
	}, 9e5);
	cleanupTimer.unref?.();
}
var STT_URL = "https://api.x.ai/v1/stt";
var XaiTranscriptionProvider = class {
	name = "xai-grok-stt";
	isAvailable() {
		return Boolean(process.env.XAI_API_KEY);
	}
	async transcribe(input) {
		const apiKey = process.env.XAI_API_KEY;
		if (!apiKey) throw new Error("Transcription is not available in this environment.");
		const bytes = await readFile(input.filePath);
		const form = new FormData();
		form.append("language", "en");
		form.append("file", new Blob([new Uint8Array(bytes)], { type: input.mimeType }), input.filename);
		const res = await fetch(STT_URL, {
			method: "POST",
			headers: { Authorization: `Bearer ${apiKey}` },
			body: form,
			signal: input.signal
		});
		if (!res.ok) {
			const detail = await res.text().catch(() => "");
			throw new Error(`Transcription failed (${res.status}). ${detail.slice(0, 280) || "The speech-to-text service rejected this clip."}`);
		}
		const body = await res.json();
		const text = (body.text ?? "").trim();
		if (!text) throw new Error("The transcription service returned empty text for this clip.");
		return {
			text,
			language: body.language,
			words: body.words
		};
	}
};
var cached = null;
function getTranscriptionProvider() {
	cached ??= new XaiTranscriptionProvider();
	return cached;
}
function transcriptionStatus() {
	const provider = getTranscriptionProvider();
	return {
		available: provider.isAvailable(),
		provider: provider.name
	};
}
var { ZipArchive } = createRequire(import.meta.url)("archiver");
var jobs = /* @__PURE__ */ new Map();
var controllers = /* @__PURE__ */ new Map();
function now() {
	return Date.now();
}
function getJob(id) {
	return jobs.get(id) ?? null;
}
function createJob(sessionId, type, total) {
	const job = {
		id: crypto.randomUUID().replace(/-/g, ""),
		sessionId,
		type,
		status: "queued",
		stage: "Preparing media.",
		current: 0,
		total,
		message: "Queued.",
		createdAt: now(),
		updatedAt: now(),
		resultIds: []
	};
	jobs.set(job.id, job);
	controllers.set(job.id, new AbortController());
	return job;
}
function updateJob(job, patch) {
	Object.assign(job, patch, { updatedAt: now() });
}
function cancelJob(id) {
	const job = jobs.get(id);
	if (!job) return null;
	if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") return job;
	updateJob(job, {
		status: "cancelling",
		message: "Cancelling…"
	});
	controllers.get(id)?.abort();
	return job;
}
async function pool(items, limit, fn, signal) {
	const results = new Array(items.length);
	let cursor = 0;
	const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (true) {
			if (signal?.aborted) throw new Error("Cancelled.");
			const index = cursor;
			cursor += 1;
			if (index >= items.length) return;
			results[index] = await fn(items[index], index);
		}
	});
	await Promise.all(workers);
	return results;
}
async function probeAndWaveform(session, signal) {
	const meta = await probeFile(sourcePath(session));
	session.asset = {
		id: session.id,
		originalName: session.originalName,
		storedName: `source${session.sourceExt}`,
		sizeBytes: session.sizeBytes,
		createdAt: session.createdAt,
		metadata: meta
	};
	session.uploadComplete = true;
	await saveSession(session);
	try {
		const peaks = await generateWaveformPeaks(sourcePath(session), { signal });
		await writeBinaryFile(waveformPath(session.id), peaks);
	} catch {}
	return session;
}
function startChopJob(args) {
	const job = createJob(args.sessionId, "chop", args.clips.length);
	runChop(job, args.clips, args.cutMode);
	return job;
}
async function runChop(job, clips, cutMode) {
	const signal = controllers.get(job.id)?.signal;
	updateJob(job, {
		status: "running",
		stage: "Preparing media.",
		message: "Opening source."
	});
	try {
		const session = await loadSession(job.sessionId);
		if (!session?.asset) throw new Error("Media session not found. Upload the file again.");
		const input = sourcePath(session);
		const meta = session.asset.metadata;
		const ext = outputExtForSource(session, meta.kind);
		const outDir = clipDir(session.id);
		await mkdir(outDir, { recursive: true });
		const generated = [];
		let completed = 0;
		await pool(clips, 2, async (clip) => {
			if (signal?.aborted) throw new Error("Cancelled.");
			updateJob(job, {
				current: completed,
				stage: `Generating clip ${clip.index + 1} of ${clips.length}.`,
				message: numberedFilename(clip.index, "clip", ext.slice(1))
			});
			const filename = numberedFilename(clip.index, "clip", ext.slice(1));
			const outputPath = path.join(outDir, filename);
			await cutClip({
				inputPath: input,
				outputPath,
				startMs: clip.startMs,
				durationMs: clip.durationMs,
				kind: meta.kind,
				mode: cutMode,
				hasVideo: meta.hasVideo,
				hasAudio: meta.hasAudio,
				signal
			});
			const st = await stat(outputPath);
			const item = {
				id: crypto.randomUUID().replace(/-/g, ""),
				sessionId: session.id,
				clipId: clip.id,
				index: clip.index,
				filename,
				startMs: clip.startMs,
				endMs: clip.endMs,
				durationMs: clip.durationMs,
				sizeBytes: st.size,
				mimeType: meta.kind === "video" ? "video/mp4" : session.mimeType,
				kind: meta.kind,
				hasAudio: meta.hasAudio,
				hasVideo: meta.hasVideo
			};
			generated.push(item);
			completed += 1;
			updateJob(job, {
				current: completed,
				resultIds: generated.map((g) => g.id)
			});
			return item;
		}, signal);
		generated.sort((a, b) => a.index - b.index);
		session.clips = generated;
		await saveSession(session);
		updateJob(job, {
			status: "completed",
			stage: "Done.",
			message: `Created ${generated.length} clips.`,
			current: generated.length,
			resultIds: generated.map((g) => g.id)
		});
	} catch (err) {
		const cancelled = controllers.get(job.id)?.signal.aborted;
		updateJob(job, {
			status: cancelled ? "cancelled" : "failed",
			error: err instanceof Error ? err.message : "Clip generation failed.",
			message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed.",
			stage: cancelled ? "Cancelled." : "Failed."
		});
	}
}
function startFrameJob(args) {
	const job = createJob(args.sessionId, "frames", args.clipIds.length);
	runFrames(job, args.clipIds);
	return job;
}
async function runFrames(job, clipIds) {
	const signal = controllers.get(job.id)?.signal;
	updateJob(job, {
		status: "running",
		stage: "Extracting thumbnails."
	});
	try {
		const session = await loadSession(job.sessionId);
		if (!session) throw new Error("Media session not found.");
		const selected = session.clips.filter((c) => clipIds.includes(c.id));
		if (selected.length === 0) throw new Error("No matching video clips selected.");
		const input = sourcePath(session);
		const images = [...session.images];
		let i = 0;
		for (const clip of selected) {
			if (signal?.aborted) throw new Error("Cancelled.");
			if (!clip.hasVideo) continue;
			i += 1;
			updateJob(job, {
				current: i,
				total: selected.length,
				message: `Extracting start frame ${i} of ${selected.length}.`
			});
			const filename = numberedFilename(clip.index, "clip", "jpg").replace(/\.jpg$/, "_start.jpg");
			const outputPath = path.join(clipDir(session.id), filename);
			await extractStartFrame({
				inputPath: input,
				outputPath,
				timeMs: clip.startMs,
				signal
			});
			const st = await stat(outputPath);
			clip.startFrameFilename = filename;
			const existing = images.findIndex((im) => im.clipId === clip.id);
			const image = {
				id: crypto.randomUUID().replace(/-/g, ""),
				sessionId: session.id,
				clipId: clip.id,
				filename,
				timeMs: clip.startMs,
				sizeBytes: st.size,
				mimeType: "image/jpeg"
			};
			if (existing >= 0) images[existing] = image;
			else images.push(image);
		}
		session.images = images;
		await saveSession(session);
		updateJob(job, {
			status: "completed",
			stage: "Done.",
			message: `Saved ${images.length} starting frames.`,
			current: selected.length
		});
	} catch (err) {
		const cancelled = controllers.get(job.id)?.signal.aborted;
		updateJob(job, {
			status: cancelled ? "cancelled" : "failed",
			error: err instanceof Error ? err.message : "Frame extraction failed.",
			message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed."
		});
	}
}
function startMuteJob(args) {
	const job = createJob(args.sessionId, "mute", args.clipIds.length);
	runMute(job, args.clipIds);
	return job;
}
async function runMute(job, clipIds) {
	const signal = controllers.get(job.id)?.signal;
	updateJob(job, {
		status: "running",
		stage: "Removing audio."
	});
	try {
		const session = await loadSession(job.sessionId);
		if (!session) throw new Error("Media session not found.");
		const selected = session.clips.filter((c) => clipIds.includes(c.id) && c.hasVideo);
		if (selected.length === 0) throw new Error("Select at least one video clip with audio.");
		let i = 0;
		for (const clip of selected) {
			if (signal?.aborted) throw new Error("Cancelled.");
			i += 1;
			updateJob(job, {
				current: i,
				total: selected.length,
				message: `Removing audio ${i} of ${selected.length}.`
			});
			const src = path.join(clipDir(session.id), clip.filename);
			const silentName = clip.filename.replace(/(\.[^.]+)$/, "_silent$1");
			await stripAudio({
				inputPath: src,
				outputPath: path.join(clipDir(session.id), silentName),
				signal
			});
			clip.silentFilename = silentName;
		}
		await saveSession(session);
		updateJob(job, {
			status: "completed",
			stage: "Done.",
			message: `Removed audio from ${selected.length} clips.`,
			current: selected.length
		});
	} catch (err) {
		const cancelled = controllers.get(job.id)?.signal.aborted;
		updateJob(job, {
			status: cancelled ? "cancelled" : "failed",
			error: err instanceof Error ? err.message : "Audio removal failed.",
			message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed."
		});
	}
}
function startTranscribeJob(args) {
	const job = createJob(args.sessionId, "transcribe", args.clipIds.length);
	runTranscribe(job, args.clipIds);
	return job;
}
async function runTranscribe(job, clipIds) {
	const signal = controllers.get(job.id)?.signal;
	updateJob(job, {
		status: "running",
		stage: "Transcribing."
	});
	try {
		const provider = getTranscriptionProvider();
		if (!provider.isAvailable()) throw new Error("Transcription is not available in this environment.");
		const session = await loadSession(job.sessionId);
		if (!session) throw new Error("Media session not found.");
		const selected = session.clips.filter((c) => clipIds.includes(c.id));
		if (selected.length === 0) throw new Error("Select at least one clip to transcribe.");
		let i = 0;
		for (const clip of selected) {
			if (signal?.aborted) throw new Error("Cancelled.");
			i += 1;
			updateJob(job, {
				current: i,
				total: selected.length,
				message: `Transcribing ${i} of ${selected.length}.`
			});
			const src = path.join(clipDir(session.id), clip.filename);
			const wav = path.join(clipDir(session.id), `transcribe_${clip.index}.wav`);
			await extractAudioWav({
				inputPath: src,
				outputPath: wav,
				signal
			});
			const result = await provider.transcribe({
				filePath: wav,
				filename: path.basename(wav),
				mimeType: "audio/wav",
				signal
			});
			const filename = numberedFilename(clip.index, "clip", "txt");
			await writeFile(path.join(clipDir(session.id), filename), result.text, "utf8");
			const jsonName = numberedFilename(clip.index, "clip", "json");
			const transcript = {
				id: crypto.randomUUID().replace(/-/g, ""),
				sessionId: session.id,
				clipId: clip.id,
				clipIndex: clip.index,
				startMs: clip.startMs,
				endMs: clip.endMs,
				text: result.text,
				language: result.language,
				words: result.words,
				provider: provider.name,
				filename
			};
			await writeFile(path.join(clipDir(session.id), jsonName), JSON.stringify(transcript, null, 2), "utf8");
			session.transcripts = [...session.transcripts.filter((t) => t.clipId !== clip.id), transcript];
		}
		await saveSession(session);
		updateJob(job, {
			status: "completed",
			stage: "Done.",
			message: `Transcribed ${selected.length} clips.`,
			current: selected.length
		});
	} catch (err) {
		const cancelled = controllers.get(job.id)?.signal.aborted;
		updateJob(job, {
			status: cancelled ? "cancelled" : "failed",
			error: err instanceof Error ? err.message : "Transcription failed.",
			message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed."
		});
	}
}
function startZipJob(args) {
	const job = createJob(args.sessionId, "zip", args.filenames.length);
	runZip(job, args.filenames);
	return job;
}
async function runZip(job, filenames) {
	updateJob(job, {
		status: "running",
		stage: "Creating ZIP."
	});
	try {
		const session = await loadSession(job.sessionId);
		if (!session) throw new Error("Media session not found.");
		const zipName = `splitmark_${session.id.slice(0, 8)}.zip`;
		const zipPath = path.join(clipDir(session.id), zipName);
		await mkdir(clipDir(session.id), { recursive: true });
		await new Promise((resolve, reject) => {
			const output = createWriteStream(zipPath);
			const archive = new ZipArchive({ zlib: { level: 6 } });
			output.on("close", () => resolve());
			archive.on("error", reject);
			archive.pipe(output);
			for (const name of filenames) {
				const file = path.join(clipDir(session.id), path.basename(name));
				archive.file(file, { name: path.basename(name) });
			}
			archive.finalize();
		});
		updateJob(job, {
			status: "completed",
			stage: "Done.",
			message: zipName,
			resultIds: [zipName]
		});
	} catch (err) {
		updateJob(job, {
			status: "failed",
			error: err instanceof Error ? err.message : "ZIP failed.",
			message: err instanceof Error ? err.message : "ZIP failed."
		});
	}
}
var thumbTail = Promise.resolve();
async function thumbnailAt(sessionId, timeMs) {
	const run = async () => {
		const session = await loadSession(sessionId);
		if (!session?.asset?.metadata.hasVideo) throw new Error("No video to thumbnail.");
		const rounded = Math.max(0, Math.round(timeMs));
		const file = path.join(thumbDir(sessionId), `t_${rounded}.jpg`);
		try {
			return await readFile(file);
		} catch {
			await extractStartFrame({
				inputPath: sourcePath(session),
				outputPath: file,
				timeMs: rounded
			});
			return readFile(file);
		}
	};
	const job = thumbTail.then(run, run);
	thumbTail = job.then(() => void 0, () => void 0);
	return job;
}
async function loadWaveform(sessionId) {
	try {
		const buf = await readFile(waveformPath(sessionId));
		return new Uint8Array(buf);
	} catch {
		return null;
	}
}
startCleanupLoop();
var MAX_CHUNK = 6291456;
function json(data, status = 200) {
	return Response.json(data, { status });
}
function errorResponse(message, status = 400) {
	return json({
		ok: false,
		error: message
	}, status);
}
async function readJson(request) {
	return await request.json();
}
async function handleMediaApi(request, splat, method) {
	const parts = splat.split("/").filter(Boolean);
	try {
		if (parts[0] === "health" && method === "GET") return json({
			ok: true,
			ffmpeg: true,
			transcription: transcriptionStatus()
		});
		if (parts[0] === "media" && parts[1] === "init" && method === "POST") {
			const body = await readJson(request);
			if (!body?.filename || !body.size || body.size < 1) return errorResponse("A file name and size are required.");
			if (body.size > 42949672960) return errorResponse("Files larger than 40 GB are not supported.");
			return json({
				ok: true,
				sessionId: (await createSession({
					originalName: body.filename,
					mimeType: body.mimeType || "application/octet-stream",
					sizeBytes: body.size
				})).id,
				chunkSize: 4194304
			});
		}
		if (parts[0] === "media" && parts[2] === "chunk" && method === "PUT") {
			const session = await loadSession(parts[1] ?? "");
			if (!session) return errorResponse("Unknown upload session.", 404);
			const url = new URL(request.url);
			const offset = Number(url.searchParams.get("offset") ?? "0");
			const buf = Buffer.from(await request.arrayBuffer());
			if (buf.length > MAX_CHUNK) return errorResponse("Chunk is too large.");
			await writeChunk(session, offset, buf);
			return json({
				ok: true,
				received: buf.length,
				offset
			});
		}
		if (parts[0] === "media" && parts[2] === "complete" && method === "POST") {
			const session = await loadSession(parts[1] ?? "");
			if (!session) return errorResponse("Unknown upload session.", 404);
			return json({
				ok: true,
				asset: (await probeAndWaveform(session)).asset,
				transcription: transcriptionStatus()
			});
		}
		if (parts[0] === "media" && parts.length === 2 && method === "GET") {
			const session = await loadSession(parts[1] ?? "");
			if (!session) return errorResponse("Unknown session.", 404);
			return json({
				ok: true,
				asset: session.asset,
				clips: session.clips,
				images: session.images,
				transcripts: session.transcripts
			});
		}
		if (parts[0] === "media" && parts.length === 2 && method === "DELETE") {
			await deleteSession(parts[1] ?? "");
			return json({ ok: true });
		}
		if (parts[0] === "media" && parts[2] === "waveform" && method === "GET") {
			const peaks = await loadWaveform(parts[1] ?? "");
			if (!peaks) return errorResponse("Waveform is not ready.", 404);
			return new Response(Uint8Array.from(peaks), { headers: {
				"Content-Type": "application/octet-stream",
				"Cache-Control": "no-store"
			} });
		}
		if (parts[0] === "media" && parts[2] === "thumbnail" && method === "GET") {
			const url = new URL(request.url);
			const t = Number(url.searchParams.get("t") ?? "0");
			const buf = await thumbnailAt(parts[1] ?? "", t);
			return new Response(Uint8Array.from(buf), { headers: {
				"Content-Type": "image/jpeg",
				"Cache-Control": "private, max-age=3600"
			} });
		}
		if (parts[0] === "jobs" && parts[1] === "chop" && method === "POST") {
			const body = await readJson(request);
			const session = await loadSession(body.sessionId);
			if (!session?.asset) return errorResponse("Upload and probe the media first.", 404);
			if (!AUTO_DURATIONS_MS.includes(body.autoDurationMs) && body.mode === "auto") return errorResponse("Automatic duration must be 5–10 seconds.");
			const layout = buildLayout({
				durationMs: session.asset.metadata.durationMs,
				mode: body.mode,
				autoDurationMs: body.autoDurationMs,
				markers: body.markers ?? []
			});
			let clips;
			try {
				clips = layoutToProcessingPlan(layout);
			} catch (err) {
				return errorResponse(err instanceof Error ? err.message : "Timeline is invalid.");
			}
			return json({
				ok: true,
				job: startChopJob({
					sessionId: session.id,
					clips,
					cutMode: body.cutMode ?? "accurate"
				})
			});
		}
		if (parts[0] === "jobs" && parts[1] === "frames" && method === "POST") return json({
			ok: true,
			job: startFrameJob(await readJson(request))
		});
		if (parts[0] === "jobs" && parts[1] === "mute" && method === "POST") return json({
			ok: true,
			job: startMuteJob(await readJson(request))
		});
		if (parts[0] === "jobs" && parts[1] === "transcribe" && method === "POST") return json({
			ok: true,
			job: startTranscribeJob(await readJson(request))
		});
		if (parts[0] === "jobs" && parts[1] === "zip" && method === "POST") {
			const body = await readJson(request);
			if (!body.filenames?.length) return errorResponse("Select at least one file to zip.");
			return json({
				ok: true,
				job: startZipJob(body)
			});
		}
		if (parts[0] === "jobs" && parts[2] === "cancel" && method === "POST") {
			const job = cancelJob(parts[1] ?? "");
			if (!job) return errorResponse("Job not found.", 404);
			return json({
				ok: true,
				job
			});
		}
		if (parts[0] === "jobs" && parts.length === 2 && method === "GET") {
			const job = getJob(parts[1] ?? "");
			if (!job) return errorResponse("Job not found.", 404);
			const session = await loadSession(job.sessionId);
			return json({
				ok: true,
				job,
				clips: session?.clips ?? [],
				images: session?.images ?? [],
				transcripts: session?.transcripts ?? []
			});
		}
		if (parts[0] === "files" && parts.length === 3 && method === "GET") {
			const sessionId = parts[1] ?? "";
			const filename = path.basename(parts[2] ?? "");
			const session = await loadSession(sessionId);
			if (!session) return errorResponse("Unknown session.", 404);
			const filePath = filename.startsWith("source") ? sourcePath(session) : path.join(clipDir(sessionId), filename);
			try {
				const s = await stat(filePath);
				const data = await readFile(filePath);
				const mime = guessDownloadMime(filename);
				return new Response(Uint8Array.from(data), { headers: {
					"Content-Type": mime,
					"Content-Length": String(s.size),
					"Content-Disposition": `inline; filename="${filename}"`
				} });
			} catch {
				return errorResponse("File not found.", 404);
			}
		}
		return errorResponse("Not found.", 404);
	} catch (err) {
		return errorResponse(err instanceof Error ? err.message : "Unexpected server error.", 500);
	}
}
function guessDownloadMime(filename) {
	return {
		".mp4": "video/mp4",
		".webm": "video/webm",
		".mov": "video/quicktime",
		".mp3": "audio/mpeg",
		".wav": "audio/wav",
		".m4a": "audio/mp4",
		".flac": "audio/flac",
		".ogg": "audio/ogg",
		".jpg": "image/jpeg",
		".jpeg": "image/jpeg",
		".png": "image/png",
		".zip": "application/zip",
		".json": "application/json",
		".txt": "text/plain; charset=utf-8"
	}[path.extname(filename).toLowerCase()] ?? "application/octet-stream";
}
//#endregion
export { handleMediaApi };
