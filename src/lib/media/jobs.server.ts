import { createRequire } from "node:module";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  cutClip,
  extractAudioWav,
  extractStartFrame,
  generateWaveformPeaks,
  probeFile,
  stripAudio,
  writeBinaryFile,
} from "./ffmpeg.server";
import {
  clipDir,
  loadSession,
  outputExtForSource,
  saveSession,
  sourcePath,
  thumbDir,
  waveformPath,
  type SessionRecord,
} from "./storage.server";
import type {
  AccurateCutMode,
  ClipDefinition,
  GeneratedClip,
  GeneratedImage,
  ProcessingJob,
  Transcript,
} from "@/lib/splitter/types";
import { numberedFilename } from "@/lib/splitter/split-engine";
import { getTranscriptionProvider } from "@/lib/transcription/provider.server";

const require = createRequire(import.meta.url);
const { ZipArchive } = require("archiver") as {
  ZipArchive: new (opts?: { zlib?: { level: number } }) => {
    pipe: (s: NodeJS.WritableStream) => void;
    file: (name: string, opts: { name: string }) => void;
    finalize: () => Promise<void> | void;
    on: (event: string, cb: (err: Error) => void) => void;
  };
};

const jobs = new Map<string, ProcessingJob>();
const controllers = new Map<string, AbortController>();

function now() {
  return Date.now();
}

export function getJob(id: string): ProcessingJob | null {
  return jobs.get(id) ?? null;
}

function createJob(
  sessionId: string,
  type: ProcessingJob["type"],
  total: number,
): ProcessingJob {
  const job: ProcessingJob = {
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
    resultIds: [],
  };
  jobs.set(job.id, job);
  controllers.set(job.id, new AbortController());
  return job;
}

function updateJob(job: ProcessingJob, patch: Partial<ProcessingJob>) {
  Object.assign(job, patch, { updatedAt: now() });
}

export function cancelJob(id: string): ProcessingJob | null {
  const job = jobs.get(id);
  if (!job) return null;
  if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
    return job;
  }
  updateJob(job, { status: "cancelling", message: "Cancelling…" });
  controllers.get(id)?.abort();
  return job;
}

async function pool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
  signal?: AbortSignal,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      if (signal?.aborted) throw new Error("Cancelled.");
      const index = cursor;
      cursor += 1;
      if (index >= items.length) return;
      results[index] = await fn(items[index]!, index);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function probeAndWaveform(
  session: SessionRecord,
  signal?: AbortSignal,
): Promise<SessionRecord> {
  const meta = await probeFile(sourcePath(session));
  session.asset = {
    id: session.id,
    originalName: session.originalName,
    storedName: `source${session.sourceExt}`,
    sizeBytes: session.sizeBytes,
    createdAt: session.createdAt,
    metadata: meta,
  };
  session.uploadComplete = true;
  await saveSession(session);
  try {
    const peaks = await generateWaveformPeaks(sourcePath(session), { signal });
    await writeBinaryFile(waveformPath(session.id), peaks);
  } catch {
    /* audio-less video still fine */
  }
  return session;
}

export function startChopJob(args: {
  sessionId: string;
  clips: ClipDefinition[];
  cutMode: AccurateCutMode;
}): ProcessingJob {
  const job = createJob(args.sessionId, "chop", args.clips.length);
  void runChop(job, args.clips, args.cutMode);
  return job;
}

async function runChop(
  job: ProcessingJob,
  clips: ClipDefinition[],
  cutMode: AccurateCutMode,
) {
  const signal = controllers.get(job.id)?.signal;
  updateJob(job, { status: "running", stage: "Preparing media.", message: "Opening source." });
  try {
    const session = await loadSession(job.sessionId);
    if (!session?.asset) throw new Error("Media session not found. Upload the file again.");
    const input = sourcePath(session);
    const meta = session.asset.metadata;
    const ext = outputExtForSource(session, meta.kind);
    const outDir = clipDir(session.id);
    await mkdir(outDir, { recursive: true });
    const generated: GeneratedClip[] = [];

    let completed = 0;
    await pool(
      clips,
      2,
      async (clip) => {
        if (signal?.aborted) throw new Error("Cancelled.");
        updateJob(job, {
          current: completed,
          stage: `Generating clip ${clip.index + 1} of ${clips.length}.`,
          message: numberedFilename(clip.index, "clip", ext.slice(1)),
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
          signal,
        });
        const st = await stat(outputPath);
        const item: GeneratedClip = {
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
          hasVideo: meta.hasVideo,
        };
        generated.push(item);
        completed += 1;
        updateJob(job, {
          current: completed,
          resultIds: generated.map((g) => g.id),
        });
        return item;
      },
      signal,
    );

    generated.sort((a, b) => a.index - b.index);
    session.clips = generated;
    await saveSession(session);
    updateJob(job, {
      status: "completed",
      stage: "Done.",
      message: `Created ${generated.length} clips.`,
      current: generated.length,
      resultIds: generated.map((g) => g.id),
    });
  } catch (err) {
    const cancelled = controllers.get(job.id)?.signal.aborted;
    updateJob(job, {
      status: cancelled ? "cancelled" : "failed",
      error: err instanceof Error ? err.message : "Clip generation failed.",
      message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed.",
      stage: cancelled ? "Cancelled." : "Failed.",
    });
  }
}

export function startFrameJob(args: {
  sessionId: string;
  clipIds: string[];
}): ProcessingJob {
  const job = createJob(args.sessionId, "frames", args.clipIds.length);
  void runFrames(job, args.clipIds);
  return job;
}

async function runFrames(job: ProcessingJob, clipIds: string[]) {
  const signal = controllers.get(job.id)?.signal;
  updateJob(job, { status: "running", stage: "Extracting thumbnails." });
  try {
    const session = await loadSession(job.sessionId);
    if (!session) throw new Error("Media session not found.");
    const selected = session.clips.filter((c) => clipIds.includes(c.id));
    if (selected.length === 0) throw new Error("No matching video clips selected.");
    const input = sourcePath(session);
    const images: GeneratedImage[] = [...session.images];
    let i = 0;
    for (const clip of selected) {
      if (signal?.aborted) throw new Error("Cancelled.");
      if (!clip.hasVideo) continue;
      i += 1;
      updateJob(job, {
        current: i,
        total: selected.length,
        message: `Extracting start frame ${i} of ${selected.length}.`,
      });
      const filename = numberedFilename(clip.index, "clip", "jpg").replace(
        /\.jpg$/,
        "_start.jpg",
      );
      const outputPath = path.join(clipDir(session.id), filename);
      await extractStartFrame({
        inputPath: input,
        outputPath,
        timeMs: clip.startMs,
        signal,
      });
      const st = await stat(outputPath);
      clip.startFrameFilename = filename;
      const existing = images.findIndex((im) => im.clipId === clip.id);
      const image: GeneratedImage = {
        id: crypto.randomUUID().replace(/-/g, ""),
        sessionId: session.id,
        clipId: clip.id,
        filename,
        timeMs: clip.startMs,
        sizeBytes: st.size,
        mimeType: "image/jpeg",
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
      current: selected.length,
    });
  } catch (err) {
    const cancelled = controllers.get(job.id)?.signal.aborted;
    updateJob(job, {
      status: cancelled ? "cancelled" : "failed",
      error: err instanceof Error ? err.message : "Frame extraction failed.",
      message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed.",
    });
  }
}

export function startMuteJob(args: {
  sessionId: string;
  clipIds: string[];
}): ProcessingJob {
  const job = createJob(args.sessionId, "mute", args.clipIds.length);
  void runMute(job, args.clipIds);
  return job;
}

async function runMute(job: ProcessingJob, clipIds: string[]) {
  const signal = controllers.get(job.id)?.signal;
  updateJob(job, { status: "running", stage: "Removing audio." });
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
        message: `Removing audio ${i} of ${selected.length}.`,
      });
      const src = path.join(clipDir(session.id), clip.filename);
      const silentName = clip.filename.replace(/(\.[^.]+)$/, "_silent$1");
      const dest = path.join(clipDir(session.id), silentName);
      await stripAudio({ inputPath: src, outputPath: dest, signal });
      clip.silentFilename = silentName;
    }
    await saveSession(session);
    updateJob(job, {
      status: "completed",
      stage: "Done.",
      message: `Removed audio from ${selected.length} clips.`,
      current: selected.length,
    });
  } catch (err) {
    const cancelled = controllers.get(job.id)?.signal.aborted;
    updateJob(job, {
      status: cancelled ? "cancelled" : "failed",
      error: err instanceof Error ? err.message : "Audio removal failed.",
      message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed.",
    });
  }
}

export function startTranscribeJob(args: {
  sessionId: string;
  clipIds: string[];
}): ProcessingJob {
  const job = createJob(args.sessionId, "transcribe", args.clipIds.length);
  void runTranscribe(job, args.clipIds);
  return job;
}

async function runTranscribe(job: ProcessingJob, clipIds: string[]) {
  const signal = controllers.get(job.id)?.signal;
  updateJob(job, { status: "running", stage: "Transcribing." });
  try {
    const provider = getTranscriptionProvider();
    if (!provider.isAvailable()) {
      throw new Error("Transcription is not available in this environment.");
    }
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
        message: `Transcribing ${i} of ${selected.length}.`,
      });
      const src = path.join(clipDir(session.id), clip.filename);
      const wav = path.join(clipDir(session.id), `transcribe_${clip.index}.wav`);
      await extractAudioWav({ inputPath: src, outputPath: wav, signal });
      const result = await provider.transcribe({
        filePath: wav,
        filename: path.basename(wav),
        mimeType: "audio/wav",
        signal,
      });
      const filename = numberedFilename(clip.index, "clip", "txt");
      await writeFile(path.join(clipDir(session.id), filename), result.text, "utf8");
      const jsonName = numberedFilename(clip.index, "clip", "json");
      const transcript: Transcript = {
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
        filename,
      };
      await writeFile(
        path.join(clipDir(session.id), jsonName),
        JSON.stringify(transcript, null, 2),
        "utf8",
      );
      session.transcripts = [
        ...session.transcripts.filter((t) => t.clipId !== clip.id),
        transcript,
      ];
    }
    await saveSession(session);
    updateJob(job, {
      status: "completed",
      stage: "Done.",
      message: `Transcribed ${selected.length} clips.`,
      current: selected.length,
    });
  } catch (err) {
    const cancelled = controllers.get(job.id)?.signal.aborted;
    updateJob(job, {
      status: cancelled ? "cancelled" : "failed",
      error: err instanceof Error ? err.message : "Transcription failed.",
      message: cancelled ? "Cancelled." : err instanceof Error ? err.message : "Failed.",
    });
  }
}

export async function saveEditedTranscript(
  sessionId: string,
  clipId: string,
  text: string,
): Promise<Transcript> {
  const trimmed = text.replace(/\r\n/g, "\n");
  if (trimmed.length > 200_000) {
    throw new Error("Transcript is too long.");
  }
  const session = await loadSession(sessionId);
  if (!session) throw new Error("Media session not found.");
  const existing = session.transcripts.find((t) => t.clipId === clipId);
  if (!existing) throw new Error("No transcript found for this clip.");
  const filename = existing.filename ?? numberedFilename(existing.clipIndex, "clip", "txt");
  const jsonName = filename.replace(/\.txt$/i, ".json");
  const updated: Transcript = {
    ...existing,
    text: trimmed,
    filename,
  };
  await writeFile(path.join(clipDir(session.id), filename), trimmed, "utf8");
  await writeFile(
    path.join(clipDir(session.id), jsonName),
    JSON.stringify(updated, null, 2),
    "utf8",
  );
  session.transcripts = session.transcripts.map((t) => (t.clipId === clipId ? updated : t));
  await saveSession(session);
  return updated;
}

export function startZipJob(args: {
  sessionId: string;
  filenames: string[];
}): ProcessingJob {
  const job = createJob(args.sessionId, "zip", args.filenames.length);
  void runZip(job, args.filenames);
  return job;
}

async function runZip(job: ProcessingJob, filenames: string[]) {
  updateJob(job, { status: "running", stage: "Creating ZIP." });
  try {
    const session = await loadSession(job.sessionId);
    if (!session) throw new Error("Media session not found.");
    const zipName = `splitmark_${session.id.slice(0, 8)}.zip`;
    const zipPath = path.join(clipDir(session.id), zipName);
    await mkdir(clipDir(session.id), { recursive: true });
    await new Promise<void>((resolve, reject) => {
      const output = createWriteStream(zipPath);
      const archive = new ZipArchive({ zlib: { level: 6 } });
      output.on("close", () => resolve());
      archive.on("error", reject);
      archive.pipe(output);
      for (const name of filenames) {
        const file = path.join(clipDir(session.id), path.basename(name));
        archive.file(file, { name: path.basename(name) });
      }
      void archive.finalize();
    });
    updateJob(job, {
      status: "completed",
      stage: "Done.",
      message: zipName,
      resultIds: [zipName],
    });
  } catch (err) {
    updateJob(job, {
      status: "failed",
      error: err instanceof Error ? err.message : "ZIP failed.",
      message: err instanceof Error ? err.message : "ZIP failed.",
    });
  }
}

let thumbTail: Promise<unknown> = Promise.resolve();

export async function thumbnailAt(
  sessionId: string,
  timeMs: number,
): Promise<Buffer> {
  const run = async () => {
    const session = await loadSession(sessionId);
    if (!session?.asset?.metadata.hasVideo) {
      throw new Error("No video to thumbnail.");
    }
    const rounded = Math.max(0, Math.round(timeMs));
    const file = path.join(thumbDir(sessionId), `t_${rounded}.jpg`);
    try {
      return await readFile(file);
    } catch {
      await extractStartFrame({
        inputPath: sourcePath(session),
        outputPath: file,
        timeMs: rounded,
      });
      return readFile(file);
    }
  };
  const job = thumbTail.then(run, run);
  thumbTail = job.then(
    () => undefined,
    () => undefined,
  );
  return job;
}

export async function loadWaveform(sessionId: string): Promise<Uint8Array | null> {
  try {
    const buf = await readFile(waveformPath(sessionId));
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}
