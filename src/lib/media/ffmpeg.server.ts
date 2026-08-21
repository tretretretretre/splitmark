import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, open, readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { MediaKind, MediaMetadata, MediaStreamInfo } from "../splitter/types.ts";
import { secondsToMs, type TimeMs } from "../splitter/time.ts";

const FFMPEG_BIN = process.env.FFMPEG_PATH ?? "ffmpeg";

export class FfmpegError extends Error {
  readonly stderr: string;
  readonly args: string[];
  constructor(message: string, stderr: string, args: string[]) {
    super(message);
    this.name = "FfmpegError";
    this.stderr = stderr;
    this.args = args;
  }
}

export async function runFfmpeg(
  args: string[],
  options: {
    signal?: AbortSignal;
    timeoutMs?: number;
    onProgress?: (line: string) => void;
  } = {},
): Promise<{ stderr: string }> {
  const { signal, timeoutMs = 15 * 60_000, onProgress } = options;
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG_BIN, ["-hide_banner", "-nostdin", ...args], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new FfmpegError("FFmpeg timed out.", stderr, args));
    }, timeoutMs);

    const onAbort = () => {
      child.kill("SIGKILL");
    };
    signal?.addEventListener("abort", onAbort);

    child.stderr.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8");
      stderr += text;
      onProgress?.(text);
    });
    child.stdout.on("data", () => {
      /* progress sometimes on stdout with -progress */
    });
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
        reject(
          new FfmpegError(
            `FFmpeg exited with code ${code ?? "unknown"}.`,
            stderr.slice(-4000),
            args,
          ),
        );
        return;
      }
      resolve({ stderr });
    });
  });
}

export async function probeFile(filePath: string): Promise<MediaMetadata> {
  const info = await new Promise<string>((resolve, reject) => {
    const child = spawn(FFMPEG_BIN, ["-hide_banner", "-i", filePath], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (c: Buffer) => {
      stderr += c.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", () => resolve(stderr));
  });

  const fileStat = await stat(filePath);
  const filename = path.basename(filePath);
  const durationMatch = info.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!durationMatch) {
    throw new Error(
      "Could not read a duration from this file. It may be corrupted or an unsupported container.",
    );
  }
  const durationMs = secondsToMs(
    Number(durationMatch[1]) * 3600 +
      Number(durationMatch[2]) * 60 +
      Number(durationMatch[3]),
  );

  const formatMatch = info.match(/Input #\d+,\s*([^,]+),/);
  const formatName = formatMatch?.[1]?.trim() ?? "unknown";
  const bitrateMatch = info.match(/bitrate:\s*(\d+)\s*kb\/s/);
  const bitrate = bitrateMatch ? Number(bitrateMatch[1]) * 1000 : undefined;

  const streams: MediaStreamInfo[] = [];
  const lines = info.split("\n");
  for (const line of lines) {
    const m =
      /Stream #\d+:(\d+).*?:\s*(Video|Audio|Subtitle|Data|Attachment):\s*(.+)$/.exec(
        line.trim(),
      );
    if (!m) continue;
    const typeRaw = m[2]!.toLowerCase();
    const rest = m[3]!;
    const codec = rest.split(",")[0]!.trim().split(" ")[0]!.trim();
    const stream: MediaStreamInfo = {
      index: Number(m[1]),
      type: typeRaw === "video" ? "video" : typeRaw === "audio" ? "audio" : "other",
      codec,
      codecLong: rest.split(",")[0]!.trim(),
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
      if (br) stream.bitrate = Number(br[1]) * 1000;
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
      if (br) stream.bitrate = Number(br[1]) * 1000;
    }
    streams.push(stream);
  }

  const video = streams.find((s) => s.type === "video");
  const audio = streams.find((s) => s.type === "audio");
  const hasVideo = Boolean(video);
  const hasAudio = Boolean(audio);
  const kind: MediaKind = hasVideo ? "video" : "audio";

  const ext = path.extname(filename).toLowerCase();
  const browserPlayable = isBrowserPlayable({
    ext,
    formatName,
    videoCodec: video?.codec,
    audioCodec: audio?.codec,
    hasVideo,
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
    browserPlayable,
  };
}

export function isBrowserPlayable(input: {
  ext: string;
  formatName: string;
  videoCodec?: string;
  audioCodec?: string;
  hasVideo: boolean;
}): boolean {
  const ext = input.ext.replace(/^\./, "").toLowerCase();
  const v = (input.videoCodec ?? "").toLowerCase();
  const a = (input.audioCodec ?? "").toLowerCase();
  const fmt = input.formatName.toLowerCase();
  if (input.hasVideo) {
    const containerOk = ["mp4", "m4v", "webm", "mov"].includes(ext) || /mp4|mov|webm|ism/.test(fmt);
    const videoOk =
      /h264|avc|vp8|vp9|av1/.test(v) || v === "" || ext === "webm" || ext === "mp4";
    return containerOk && videoOk && !/mpeg-|wmv|mpeg4/.test(v);
  }
  return ["mp3", "wav", "ogg", "opus", "m4a", "aac", "flac", "mp4"].includes(ext) ||
    /mp3|wav|ogg|aac|flac|mp4/.test(fmt) ||
    /mp3|aac|pcm|vorbis|opus|flac/.test(a);
}

function guessMime(ext: string, kind: MediaKind): string {
  const e = ext.replace(/^\./, "").toLowerCase();
  const map: Record<string, string> = {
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
    wma: "audio/x-ms-wma",
  };
  return map[e] ?? (kind === "video" ? "video/mp4" : "audio/mpeg");
}

export function msToFfmpeg(ms: TimeMs): string {
  const clamped = Math.max(0, Math.round(ms));
  const hours = Math.floor(clamped / 3_600_000);
  const minutes = Math.floor((clamped % 3_600_000) / 60_000);
  const seconds = Math.floor((clamped % 60_000) / 1000);
  const millis = clamped % 1000;
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(millis, 3)}`;
}

function splitAccurateSeek(startMs: TimeMs): { coarse: string; fine: string } {
  const preroll = Math.min(startMs, 2_000);
  return {
    coarse: msToFfmpeg(startMs - preroll),
    fine: msToFfmpeg(preroll),
  };
}

export async function cutClip(args: {
  inputPath: string;
  outputPath: string;
  startMs: TimeMs;
  durationMs: TimeMs;
  kind: MediaKind;
  mode: "accurate" | "fast-copy";
  hasVideo: boolean;
  hasAudio: boolean;
  signal?: AbortSignal;
}): Promise<void> {
  await mkdir(path.dirname(args.outputPath), { recursive: true });
  const start = msToFfmpeg(args.startMs);
  const duration = msToFfmpeg(args.durationMs);
  const ext = path.extname(args.outputPath).toLowerCase();

  if (args.mode === "fast-copy") {
    await runFfmpeg(
      [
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
        args.outputPath,
      ],
      { signal: args.signal },
    );
    return;
  }

  const seek = splitAccurateSeek(args.startMs);

  if (!args.hasVideo) {
    const audioArgs =
      ext === ".wav"
        ? (["-c:a", "pcm_s16le"] as string[])
        : ext === ".flac"
          ? (["-c:a", "flac"] as string[])
          : ext === ".ogg" || ext === ".opus"
            ? (["-c:a", "libopus", "-b:a", "128k"] as string[])
            : (["-c:a", "libmp3lame", "-q:a", "2"] as string[]);
    await runFfmpeg(
      [
        "-ss",
        seek.coarse,
        "-i",
        args.inputPath,
        "-ss",
        seek.fine,
        "-t",
        duration,
        "-vn",
        ...audioArgs,
        "-y",
        args.outputPath,
      ],
      { signal: args.signal },
    );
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
    "yuv420p",
  ];
  const audioEncode = args.hasAudio
    ? ["-c:a", "aac", "-b:a", "192k", "-af", "aresample=async=1"]
    : ["-an"];
  await runFfmpeg(
    [
      "-ss",
      seek.coarse,
      "-i",
      args.inputPath,
      "-ss",
      seek.fine,
      "-t",
      duration,
      ...videoEncode,
      ...audioEncode,
      "-movflags",
      "+faststart",
      "-y",
      args.outputPath,
    ],
    { signal: args.signal },
  );
}

export async function extractStartFrame(args: {
  inputPath: string;
  outputPath: string;
  timeMs: TimeMs;
  signal?: AbortSignal;
}): Promise<void> {
  await mkdir(path.dirname(args.outputPath), { recursive: true });
  const seek = splitAccurateSeek(args.timeMs);
  await runFfmpeg(
    [
      "-ss",
      seek.coarse,
      "-i",
      args.inputPath,
      "-ss",
      seek.fine,
      "-frames:v",
      "1",
      "-q:v",
      "2",
      "-y",
      args.outputPath,
    ],
    { signal: args.signal },
  );
}

export async function stripAudio(args: {
  inputPath: string;
  outputPath: string;
  signal?: AbortSignal;
}): Promise<void> {
  await mkdir(path.dirname(args.outputPath), { recursive: true });
  await runFfmpeg(
    ["-i", args.inputPath, "-c:v", "copy", "-an", "-y", args.outputPath],
    { signal: args.signal },
  );
}

export async function extractAudioWav(args: {
  inputPath: string;
  outputPath: string;
  signal?: AbortSignal;
}): Promise<void> {
  await mkdir(path.dirname(args.outputPath), { recursive: true });
  await runFfmpeg(
    [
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
      args.outputPath,
    ],
    { signal: args.signal },
  );
}

export async function generateWaveformPeaks(
  inputPath: string,
  options: { signal?: AbortSignal; peaksPerSecond?: number } = {},
): Promise<Uint8Array> {
  const peaksPerSecond = options.peaksPerSecond ?? 20;
  const sampleRate = 8000;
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
    "pipe:1",
  ];
  const peaks: number[] = [];
  await new Promise<void>((resolve, reject) => {
    const child = spawn(FFMPEG_BIN, args, { stdio: ["ignore", "pipe", "pipe"] });
    let leftover: Buffer = Buffer.alloc(0);
    let min = 32767;
    let max = -32768;
    let count = 0;
    let stderr = "";
    const onAbort = () => child.kill("SIGKILL");
    options.signal?.addEventListener("abort", onAbort);
    child.stderr.on("data", (c: Buffer) => {
      stderr += c.toString("utf8");
    });
    child.stdout.on("data", (chunk: Buffer) => {
      const buf = leftover.length ? Buffer.concat([leftover, chunk]) : chunk;
      const even = buf.length - (buf.length % 2);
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
        reject(new FfmpegError("Could not extract audio waveform.", stderr.slice(-2000), args));
        return;
      }
      resolve();
    });
  });
  return Uint8Array.from(peaks);
}

function encodePeak(sample: number): number {
  const n = Math.abs(sample) / 32768;
  return Math.max(0, Math.min(255, Math.round(n * 255)));
}

export async function writeBinaryFile(filePath: string, data: Uint8Array): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await new Promise<void>((resolve, reject) => {
    const stream = createWriteStream(filePath);
    stream.on("error", reject);
    stream.on("finish", resolve);
    stream.end(Buffer.from(data));
  });
}

export async function readBinaryFile(filePath: string): Promise<Buffer> {
  return readFile(filePath);
}

export async function writeAtOffset(
  filePath: string,
  offset: number,
  data: Buffer,
): Promise<void> {
  const fh = await open(filePath, "r+");
  try {
    await fh.write(data, 0, data.length, offset);
  } finally {
    await fh.close();
  }
}
