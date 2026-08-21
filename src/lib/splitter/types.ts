import type { AutoDurationMs, TimeMs } from "./time.ts";

export type MediaKind = "video" | "audio";
export type SplitMode = "auto" | "manual";
export type AccurateCutMode = "accurate" | "fast-copy";

export interface MediaStreamInfo {
  index: number;
  type: "video" | "audio" | "other";
  codec: string;
  codecLong?: string;
  width?: number;
  height?: number;
  fps?: number;
  sampleRate?: number;
  channels?: number;
  bitrate?: number;
  durationMs?: TimeMs;
}

export interface MediaMetadata {
  filename: string;
  sizeBytes: number;
  mimeType: string;
  formatName: string;
  kind: MediaKind;
  durationMs: TimeMs;
  hasVideo: boolean;
  hasAudio: boolean;
  width?: number;
  height?: number;
  fps?: number;
  videoCodec?: string;
  audioCodec?: string;
  bitrate?: number;
  streams: MediaStreamInfo[];
  browserPlayable: boolean;
}

export interface MediaAsset {
  id: string;
  originalName: string;
  storedName: string;
  sizeBytes: number;
  createdAt: number;
  metadata: MediaMetadata;
}

export type SplitMarkerKind = "start" | "end" | "split";

export interface SplitMarker {
  id: string;
  timeMs: TimeMs;
  kind?: SplitMarkerKind;
}

export interface ClipDefinition {
  id: string;
  index: number;
  startMs: TimeMs;
  endMs: TimeMs;
  durationMs: TimeMs;
}

export interface LayoutIssue {
  code:
    | "empty"
    | "gap"
    | "overlap"
    | "too-short"
    | "too-long"
    | "duplicate"
    | "out-of-range"
    | "unordered"
    | "unresolved"
    | "incomplete-coverage";
  message: string;
  startMs?: TimeMs;
  endMs?: TimeMs;
  clipIndex?: number;
  markerIndex?: number;
}

export interface LayoutAnalysis {
  clips: ClipDefinition[];
  issues: LayoutIssue[];
  valid: boolean;
  coverageStartMs: TimeMs;
  coverageEndMs: TimeMs;
  sourceDurationMs: TimeMs;
}

export interface TimelineState {
  mediaId: string | null;
  durationMs: TimeMs;
  mode: SplitMode;
  autoDurationMs: AutoDurationMs;
  markers: SplitMarker[];
  selectedClipId: string | null;
  selectedMarkerId: string | null;
  playheadMs: TimeMs;
  looping: boolean;
  cutMode: AccurateCutMode;
}

export interface ProcessingOptions {
  cutMode: AccurateCutMode;
  outputContainer: "mp4" | "original";
}

export interface ProcessingJob {
  id: string;
  sessionId: string;
  type: "chop" | "frames" | "mute" | "transcribe" | "zip";
  status: "queued" | "running" | "cancelling" | "completed" | "failed" | "cancelled";
  stage: string;
  current: number;
  total: number;
  message: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
  resultIds?: string[];
}

export interface GeneratedClip {
  id: string;
  sessionId: string;
  clipId: string;
  index: number;
  filename: string;
  startMs: TimeMs;
  endMs: TimeMs;
  durationMs: TimeMs;
  sizeBytes: number;
  mimeType: string;
  kind: MediaKind;
  hasAudio: boolean;
  hasVideo: boolean;
  startFrameFilename?: string;
  silentFilename?: string;
}

export interface GeneratedImage {
  id: string;
  sessionId: string;
  clipId: string;
  filename: string;
  timeMs: TimeMs;
  sizeBytes: number;
  mimeType: string;
}

export interface Transcript {
  id: string;
  sessionId: string;
  clipId: string;
  clipIndex: number;
  startMs: TimeMs;
  endMs: TimeMs;
  text: string;
  language?: string;
  words?: Array<{ text: string; start: number; end: number }>;
  provider: string;
  filename?: string;
}

export interface MarkerPlacementResult {
  ok: boolean;
  reason?: string;
  markers: SplitMarker[];
  cascaded?: boolean;
}
