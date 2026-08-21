import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import {
  buildLayout,
  layoutToProcessingPlan,
} from "@/lib/splitter/split-engine";
import { AUTO_DURATIONS_MS, type AutoDurationMs } from "@/lib/splitter/time";
import type { ClipDefinition, SplitMarker, SplitMode } from "@/lib/splitter/types";
import {
  cancelJob,
  getJob,
  loadWaveform,
  probeAndWaveform,
  startChopJob,
  startFrameJob,
  startMuteJob,
  startTranscribeJob,
  startZipJob,
  saveEditedTranscript,
  thumbnailAt,
} from "./jobs.server";
import {
  clipDir,
  createSession,
  deleteSession,
  loadSession,
  sourcePath,
  startCleanupLoop,
  writeChunk,
} from "./storage.server";
import { transcriptionStatus } from "@/lib/transcription/provider.server";

startCleanupLoop();

const MAX_CHUNK = 6 * 1024 * 1024;

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

function errorResponse(message: string, status = 400): Response {
  return json({ ok: false, error: message }, status);
}

async function readJson<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}

export async function handleMediaApi(
  request: Request,
  splat: string,
  method: string,
): Promise<Response> {
  const parts = splat.split("/").filter(Boolean);
  try {
    if (parts[0] === "health" && method === "GET") {
      return json({ ok: true, ffmpeg: true, transcription: transcriptionStatus() });
    }

    if (parts[0] === "media" && parts[1] === "init" && method === "POST") {
      const body = await readJson<{
        filename: string;
        size: number;
        mimeType: string;
      }>(request);
      if (!body?.filename || !body.size || body.size < 1) {
        return errorResponse("A file name and size are required.");
      }
      if (body.size > 40 * 1024 * 1024 * 1024) {
        return errorResponse("Files larger than 40 GB are not supported.");
      }
      const session = await createSession({
        originalName: body.filename,
        mimeType: body.mimeType || "application/octet-stream",
        sizeBytes: body.size,
      });
      return json({ ok: true, sessionId: session.id, chunkSize: 4 * 1024 * 1024 });
    }

    if (parts[0] === "media" && parts[2] === "chunk" && method === "PUT") {
      const session = await loadSession(parts[1] ?? "");
      if (!session) return errorResponse("Unknown upload session.", 404);
      const url = new URL(request.url);
      const offset = Number(url.searchParams.get("offset") ?? "0");
      const buf = Buffer.from(await request.arrayBuffer());
      if (buf.length > MAX_CHUNK) return errorResponse("Chunk is too large.");
      await writeChunk(session, offset, buf);
      return json({ ok: true, received: buf.length, offset });
    }

    if (parts[0] === "media" && parts[2] === "complete" && method === "POST") {
      const session = await loadSession(parts[1] ?? "");
      if (!session) return errorResponse("Unknown upload session.", 404);
      const updated = await probeAndWaveform(session);
      return json({
        ok: true,
        asset: updated.asset,
        transcription: transcriptionStatus(),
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
        transcripts: session.transcripts,
      });
    }

    if (parts[0] === "media" && parts.length === 2 && method === "DELETE") {
      await deleteSession(parts[1] ?? "");
      return json({ ok: true });
    }

    if (parts[0] === "media" && parts[2] === "waveform" && method === "GET") {
      const peaks = await loadWaveform(parts[1] ?? "");
      if (!peaks) return errorResponse("Waveform is not ready.", 404);
      return new Response(Uint8Array.from(peaks), {
        headers: {
          "Content-Type": "application/octet-stream",
          "Cache-Control": "no-store",
        },
      });
    }

    if (parts[0] === "media" && parts[2] === "thumbnail" && method === "GET") {
      const url = new URL(request.url);
      const t = Number(url.searchParams.get("t") ?? "0");
      const buf = await thumbnailAt(parts[1] ?? "", t);
      return new Response(Uint8Array.from(buf), {
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" },
      });
    }

    if (parts[0] === "jobs" && parts[1] === "chop" && method === "POST") {
      const body = await readJson<{
        sessionId: string;
        durationMs: number;
        mode: SplitMode;
        autoDurationMs: AutoDurationMs;
        markers: SplitMarker[];
        cutMode?: "accurate" | "fast-copy";
        clips?: ClipDefinition[];
      }>(request);
      const session = await loadSession(body.sessionId);
      if (!session?.asset) return errorResponse("Upload and probe the media first.", 404);
      if (!AUTO_DURATIONS_MS.includes(body.autoDurationMs) && body.mode === "auto") {
        return errorResponse("Automatic duration must be 5–10 seconds.");
      }
      const layout = buildLayout({
        durationMs: session.asset.metadata.durationMs,
        mode: body.mode,
        autoDurationMs: body.autoDurationMs,
        markers: body.markers ?? [],
      });
      let clips: ClipDefinition[];
      try {
        clips = layoutToProcessingPlan(layout);
      } catch (err) {
        return errorResponse(err instanceof Error ? err.message : "Timeline is invalid.");
      }
      const job = startChopJob({
        sessionId: session.id,
        clips,
        cutMode: body.cutMode ?? "accurate",
      });
      return json({ ok: true, job });
    }

    if (parts[0] === "jobs" && parts[1] === "frames" && method === "POST") {
      const body = await readJson<{ sessionId: string; clipIds: string[] }>(request);
      const job = startFrameJob(body);
      return json({ ok: true, job });
    }

    if (parts[0] === "jobs" && parts[1] === "mute" && method === "POST") {
      const body = await readJson<{ sessionId: string; clipIds: string[] }>(request);
      const job = startMuteJob(body);
      return json({ ok: true, job });
    }

    if (parts[0] === "jobs" && parts[1] === "transcribe" && method === "POST") {
      const body = await readJson<{ sessionId: string; clipIds: string[] }>(request);
      const job = startTranscribeJob(body);
      return json({ ok: true, job });
    }

    if (parts[0] === "media" && parts[2] === "transcript" && method === "PATCH") {
      const body = await readJson<{ clipId?: string; text?: string }>(request);
      if (!body.clipId || typeof body.text !== "string") {
        return errorResponse("clipId and text are required.");
      }
      const transcript = await saveEditedTranscript(parts[1] ?? "", body.clipId, body.text);
      return json({ ok: true, transcript });
    }

    if (parts[0] === "jobs" && parts[1] === "zip" && method === "POST") {
      const body = await readJson<{ sessionId: string; filenames: string[] }>(request);
      if (!body.filenames?.length) return errorResponse("Select at least one file to zip.");
      const job = startZipJob(body);
      return json({ ok: true, job });
    }

    if (parts[0] === "jobs" && parts[2] === "cancel" && method === "POST") {
      const job = cancelJob(parts[1] ?? "");
      if (!job) return errorResponse("Job not found.", 404);
      return json({ ok: true, job });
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
        transcripts: session?.transcripts ?? [],
      });
    }

    if (parts[0] === "files" && parts.length === 3 && method === "GET") {
      const sessionId = parts[1] ?? "";
      const filename = path.basename(parts[2] ?? "");
      const session = await loadSession(sessionId);
      if (!session) return errorResponse("Unknown session.", 404);
      const filePath =
        filename.startsWith("source")
          ? sourcePath(session)
          : path.join(clipDir(sessionId), filename);
      try {
        const s = await stat(filePath);
        const data = await readFile(filePath);
        const mime = guessDownloadMime(filename);
        const url = new URL(request.url);
        const asDownload = url.searchParams.get("download") === "1";
        return new Response(Uint8Array.from(data), {
          headers: {
            "Content-Type": mime,
            "Content-Length": String(s.size),
            "Content-Disposition": `${asDownload ? "attachment" : "inline"}; filename="${filename}"`,
          },
        });
      } catch {
        return errorResponse("File not found.", 404);
      }
    }

    return errorResponse("Not found.", 404);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error.";
    return errorResponse(message, 500);
  }
}

function guessDownloadMime(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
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
    ".txt": "text/plain; charset=utf-8",
  };
  return map[ext] ?? "application/octet-stream";
}
