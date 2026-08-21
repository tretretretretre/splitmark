import type {
  GeneratedClip,
  GeneratedImage,
  MediaAsset,
  ProcessingJob,
  SplitMarker,
  SplitMode,
  Transcript,
} from "@/lib/splitter/types";
import type { AutoDurationMs } from "@/lib/splitter/time";

const CHUNK = 4 * 1024 * 1024;

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string; ok?: boolean };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function initUpload(file: File): Promise<{ sessionId: string }> {
  const res = await fetch("/api/media/init", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      filename: file.name,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
    }),
  });
  const data = await parseJson<{ sessionId: string }>(res);
  return data;
}

export async function uploadFile(
  file: File,
  sessionId: string,
  onProgress: (ratio: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  let offset = 0;
  while (offset < file.size) {
    if (signal?.aborted) throw new Error("Upload cancelled.");
    const end = Math.min(offset + CHUNK, file.size);
    const blob = file.slice(offset, end);
    let attempt = 0;
    while (true) {
      try {
        const res = await fetch(`/api/media/${sessionId}/chunk?offset=${offset}`, {
          method: "PUT",
          body: blob,
          signal,
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || `Chunk upload failed (${res.status})`);
        }
        break;
      } catch (error) {
        attempt += 1;
        if (attempt >= 3 || signal?.aborted) throw error;
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
    offset = end;
    onProgress(offset / file.size);
  }
}

export async function completeUpload(sessionId: string): Promise<{
  asset: MediaAsset;
  transcription: { available: boolean; provider: string };
}> {
  const res = await fetch(`/api/media/${sessionId}/complete`, { method: "POST" });
  return parseJson(res);
}

export async function fetchWaveform(sessionId: string): Promise<Uint8Array | null> {
  const res = await fetch(`/api/media/${sessionId}/waveform`);
  if (!res.ok) return null;
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export async function startChop(body: {
  sessionId: string;
  durationMs: number;
  mode: SplitMode;
  autoDurationMs: AutoDurationMs;
  markers: SplitMarker[];
  cutMode: "accurate" | "fast-copy";
}): Promise<ProcessingJob> {
  const res = await fetch("/api/jobs/chop", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson<{ job: ProcessingJob }>(res);
  return data.job;
}

export async function pollJob(jobId: string): Promise<{
  job: ProcessingJob;
  clips: GeneratedClip[];
  images: GeneratedImage[];
  transcripts: Transcript[];
}> {
  const res = await fetch(`/api/jobs/${jobId}`);
  return parseJson(res);
}

export async function cancelJob(jobId: string): Promise<void> {
  await fetch(`/api/jobs/${jobId}/cancel`, { method: "POST" });
}

export async function startNamedJob(
  kind: "frames" | "mute" | "transcribe" | "zip",
  body: Record<string, unknown>,
): Promise<ProcessingJob> {
  const res = await fetch(`/api/jobs/${kind}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson<{ job: ProcessingJob }>(res);
  return data.job;
}

export function fileUrl(sessionId: string, filename: string): string {
  return `/api/files/${sessionId}/${encodeURIComponent(filename)}`;
}

export async function saveTranscript(
  sessionId: string,
  clipId: string,
  text: string,
): Promise<Transcript> {
  const res = await fetch(`/api/media/${sessionId}/transcript`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clipId, text }),
  });
  const data = await parseJson<{ transcript: Transcript }>(res);
  return data.transcript;
}
