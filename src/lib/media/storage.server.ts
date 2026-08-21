import { createWriteStream } from "node:fs";
import {
  mkdir,
  open,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import type {
  GeneratedClip,
  GeneratedImage,
  MediaAsset,
  Transcript,
} from "@/lib/splitter/types";

const ROOT = path.join(os.tmpdir(), "splitmark");
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export interface SessionRecord {
  id: string;
  createdAt: number;
  updatedAt: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sourceExt: string;
  uploadComplete: boolean;
  bytesReceived: number;
  asset?: MediaAsset;
  clips: GeneratedClip[];
  images: GeneratedImage[];
  transcripts: Transcript[];
}

function sessionDir(id: string): string {
  return path.join(ROOT, sanitizeId(id));
}

export function sanitizeId(id: string): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    throw new Error("Invalid session id.");
  }
  return id;
}

export function safeJoin(dir: string, filename: string): string {
  const base = path.basename(filename);
  const resolved = path.resolve(dir, base);
  if (!resolved.startsWith(path.resolve(dir))) {
    throw new Error("Invalid path.");
  }
  return resolved;
}

export async function ensureRoot(): Promise<void> {
  await mkdir(ROOT, { recursive: true });
}

export function sourcePath(session: SessionRecord): string {
  return path.join(sessionDir(session.id), `source${session.sourceExt}`);
}

export function clipDir(id: string): string {
  return path.join(sessionDir(id), "clips");
}

export function thumbDir(id: string): string {
  return path.join(sessionDir(id), "thumbs");
}

export function waveformPath(id: string): string {
  return path.join(sessionDir(id), "waveform.bin");
}

export async function createSession(input: {
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<SessionRecord> {
  await ensureRoot();
  const id = crypto.randomUUID().replace(/-/g, "");
  const ext = extFromName(input.originalName, input.mimeType);
  const record: SessionRecord = {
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
    transcripts: [],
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

export async function saveSession(record: SessionRecord): Promise<void> {
  record.updatedAt = Date.now();
  const file = path.join(sessionDir(record.id), "meta.json");
  await writeFile(file, JSON.stringify(record), "utf8");
}

export async function loadSession(id: string): Promise<SessionRecord | null> {
  try {
    const raw = await readFile(path.join(sessionDir(id), "meta.json"), "utf8");
    return JSON.parse(raw) as SessionRecord;
  } catch {
    return null;
  }
}

export async function writeChunk(
  session: SessionRecord,
  offset: number,
  data: Buffer,
): Promise<SessionRecord> {
  if (offset < 0 || offset + data.length > session.sizeBytes) {
    throw new Error("Chunk is outside the declared file size.");
  }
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

export async function streamToFile(
  readable: ReadableStream<Uint8Array> | Readable,
  filePath: string,
): Promise<number> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const nodeReadable =
    readable instanceof Readable ? readable : Readable.fromWeb(readable as never);
  const out = createWriteStream(filePath);
  await pipeline(nodeReadable, out);
  const s = await stat(filePath);
  return s.size;
}

export async function deleteSession(id: string): Promise<void> {
  await rm(sessionDir(id), { recursive: true, force: true });
}

export async function cleanupExpired(now = Date.now()): Promise<number> {
  await ensureRoot();
  let removed = 0;
  const entries = await readdir(ROOT, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const metaPath = path.join(ROOT, entry.name, "meta.json");
    try {
      const raw = await readFile(metaPath, "utf8");
      const record = JSON.parse(raw) as SessionRecord;
      if (now - record.updatedAt > SESSION_TTL_MS) {
        await rm(path.join(ROOT, entry.name), { recursive: true, force: true });
        removed += 1;
      }
    } catch {
      const dir = path.join(ROOT, entry.name);
      try {
        const s = await stat(dir);
        if (now - s.mtimeMs > SESSION_TTL_MS) {
          await rm(dir, { recursive: true, force: true });
          removed += 1;
        }
      } catch {
        /* ignore */
      }
    }
  }
  return removed;
}

export function extFromName(name: string, mime: string): string {
  const ext = path.extname(name).toLowerCase();
  if (ext && ext.length <= 8) return ext;
  if (mime.includes("mp4")) return ".mp4";
  if (mime.includes("webm")) return ".webm";
  if (mime.includes("mpeg")) return ".mp3";
  if (mime.includes("wav")) return ".wav";
  return ".bin";
}

export function outputExtForSource(session: SessionRecord, kind: "video" | "audio"): string {
  if (kind === "video") return ".mp4";
  const ext = session.sourceExt.toLowerCase();
  if ([".mp3", ".wav", ".m4a", ".flac", ".ogg", ".opus", ".aac"].includes(ext)) return ext;
  return ".mp3";
}

let cleanupTimer: ReturnType<typeof setInterval> | null = null;
export function startCleanupLoop() {
  if (cleanupTimer) return;
  cleanupTimer = setInterval(() => {
    cleanupExpired().catch(() => undefined);
  }, 15 * 60_000);
  cleanupTimer.unref?.();
}
