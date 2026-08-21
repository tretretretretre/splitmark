import { create } from "zustand";
import type {
  AccurateCutMode,
  GeneratedClip,
  GeneratedImage,
  MediaAsset,
  ProcessingJob,
  SplitMarker,
  SplitMode,
  Transcript,
} from "@/lib/splitter/types";
import type { AutoDurationMs } from "@/lib/splitter/time";
import {
  buildLayout,
  clipAtTime,
  ensureTerminalMarkers,
  isLockedMarker,
  markersFromClips,
  tryAddMarker,
  tryDeleteMarker,
  tryMoveMarker,
  unresolvedClips,
} from "@/lib/splitter/split-engine";

export type Phase = "idle" | "uploading" | "editing" | "processing" | "results";

let heldFile: File | null = null;
let objectUrl: string | null = null;

export function getHeldFile() {
  return heldFile;
}

export function setHeldFile(file: File | null) {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }
  heldFile = file;
  if (file) objectUrl = URL.createObjectURL(file);
  return objectUrl;
}

export function getObjectUrl() {
  return objectUrl;
}

interface EditorStore {
  phase: Phase;
  sessionId: string | null;
  asset: MediaAsset | null;
  localUrl: string | null;
  mode: SplitMode;
  autoDurationMs: AutoDurationMs;
  markers: SplitMarker[];
  selectedClipId: string | null;
  selectedMarkerId: string | null;
  playheadMs: number;
  looping: boolean;
  isPlaying: boolean;
  zoom: number;
  cutMode: AccurateCutMode;
  uploadProgress: number;
  uploadMessage: string;
  job: ProcessingJob | null;
  clipsOut: GeneratedClip[];
  images: GeneratedImage[];
  transcripts: Transcript[];
  selectedResultIds: string[];
  markerHint: string | null;
  transcriptionAvailable: boolean;
  peaks: Uint8Array | null;
  error: string | null;
  playingResultId: string | null;

  reset: () => void;
  setPhase: (phase: Phase) => void;
  beginImport: (file: File) => void;
  setUploadProgress: (ratio: number, message: string) => void;
  finishImport: (args: {
    sessionId: string;
    asset: MediaAsset;
    transcriptionAvailable: boolean;
    peaks: Uint8Array | null;
  }) => void;
  fail: (message: string) => void;
  setMode: (mode: SplitMode) => void;
  setAutoDuration: (ms: AutoDurationMs) => void;
  setPlayhead: (ms: number) => void;
  setPlaying: (playing: boolean) => void;
  setLooping: (looping: boolean) => void;
  setZoom: (zoom: number) => void;
  setCutMode: (mode: AccurateCutMode) => void;
  selectClip: (id: string | null) => void;
  selectMarker: (id: string | null) => void;
  addMarkerAt: (ms: number) => boolean;
  moveMarker: (id: string, ms: number) => boolean;
  deleteMarker: (id: string) => boolean;
  deleteSelectedSplit: () => boolean;
  clearMarkers: () => void;
  setMarkerHint: (hint: string | null) => void;
  setJob: (job: ProcessingJob | null) => void;
  setResults: (args: {
    clips: GeneratedClip[];
    images: GeneratedImage[];
    transcripts: Transcript[];
  }) => void;
  patchTranscript: (transcript: Transcript) => void;
  toggleResult: (id: string) => void;
  selectAllResults: () => void;
  clearResultSelection: () => void;
  setPlayingResult: (id: string | null) => void;
}

const initial = {
  phase: "idle" as Phase,
  sessionId: null as string | null,
  asset: null as MediaAsset | null,
  localUrl: null as string | null,
  mode: "auto" as SplitMode,
  autoDurationMs: 5_000 as AutoDurationMs,
  markers: [] as SplitMarker[],
  selectedClipId: null as string | null,
  selectedMarkerId: null as string | null,
  playheadMs: 0,
  looping: false,
  isPlaying: false,
  zoom: 48,
  cutMode: "accurate" as AccurateCutMode,
  uploadProgress: 0,
  uploadMessage: "",
  job: null as ProcessingJob | null,
  clipsOut: [] as GeneratedClip[],
  images: [] as GeneratedImage[],
  transcripts: [] as Transcript[],
  selectedResultIds: [] as string[],
  markerHint: null as string | null,
  transcriptionAvailable: false,
  peaks: null as Uint8Array | null,
  error: null as string | null,
  playingResultId: null as string | null,
};

export const useEditorStore = create<EditorStore>((set, get) => ({
  ...initial,
  reset: () => {
    setHeldFile(null);
    set({ ...initial });
  },
  setPhase: (phase) => set({ phase }),
  beginImport: (file) => {
    const url = setHeldFile(file);
    set({
      ...initial,
      phase: "uploading",
      localUrl: url,
      uploadMessage: "Preparing upload…",
      uploadProgress: 0,
    });
  },
  setUploadProgress: (ratio, message) =>
    set({ uploadProgress: ratio, uploadMessage: message }),
  finishImport: ({ sessionId, asset, transcriptionAvailable, peaks }) => {
    const auto = get().autoDurationMs;
    const layout = buildLayout({
      durationMs: asset.metadata.durationMs,
      mode: "auto",
      autoDurationMs: auto,
      markers: [],
    });
    set({
      phase: "editing",
      sessionId,
      asset,
      transcriptionAvailable,
      peaks,
      markers: ensureTerminalMarkers(markersFromClips(layout.clips), asset.metadata.durationMs),
      playheadMs: 0,
      selectedClipId: layout.clips[0]?.id ?? null,
      error: null,
      uploadProgress: 1,
      uploadMessage: "Ready.",
    });
  },
  fail: (message) => set({ error: message, phase: get().asset ? "editing" : "idle" }),
  setMode: (mode) => {
    const { asset, autoDurationMs, markers } = get();
    if (!asset) {
      set({ mode });
      return;
    }
    if (mode === "auto") {
      const layout = buildLayout({
        durationMs: asset.metadata.durationMs,
        mode: "auto",
        autoDurationMs,
        markers: [],
      });
      set({
        mode,
        markers: ensureTerminalMarkers(markersFromClips(layout.clips), asset.metadata.durationMs),
        selectedMarkerId: null,
        markerHint: null,
      });
    } else {
      set({ mode, markerHint: null, markers });
    }
  },
  setAutoDuration: (ms) => {
    const { asset, mode } = get();
    if (asset && mode === "auto") {
      const layout = buildLayout({
        durationMs: asset.metadata.durationMs,
        mode: "auto",
        autoDurationMs: ms,
        markers: [],
      });
      set({
        autoDurationMs: ms,
        markers: ensureTerminalMarkers(markersFromClips(layout.clips), asset.metadata.durationMs),
        selectedClipId: layout.clips[0]?.id ?? null,
      });
    } else {
      set({ autoDurationMs: ms });
    }
  },
  setPlayhead: (ms) => {
    const duration = get().asset?.metadata.durationMs ?? 0;
    const clamped = Math.max(0, Math.min(duration, Math.round(ms)));
    set({ playheadMs: clamped });
  },
  setPlaying: (isPlaying) => set({ isPlaying }),
  setLooping: (looping) => set({ looping }),
  setZoom: (zoom) => set({ zoom: Math.max(8, Math.min(240, zoom)) }),
  setCutMode: (cutMode) => set({ cutMode }),
  selectClip: (id) => set({ selectedClipId: id, selectedMarkerId: null }),
  selectMarker: (id) => set({ selectedMarkerId: id }),
  addMarkerAt: (ms) => {
    const { markers, asset, mode } = get();
    if (!asset) return false;
    if (mode === "auto") get().setMode("manual");
    const current = get();
    const result = tryAddMarker(ms, current.markers, asset.metadata.durationMs);
    if (!result.ok) {
      set({ markerHint: result.reason ?? "Invalid marker." });
      return false;
    }
    const layout = buildLayout({
      durationMs: asset.metadata.durationMs,
      mode: "manual",
      autoDurationMs: current.autoDurationMs,
      markers: result.markers,
    });
    const clip = clipAtTime(layout.clips, ms);
    const added = result.markers.find(
      (m) => !current.markers.some((old) => old.id === m.id),
    );
    const unresolved = unresolvedClips(layout);
    const hint =
      unresolved.length > 0
        ? unresolved.length === 1
          ? `Clip ${unresolved[0]!.index + 1} is ${(unresolved[0]!.durationMs / 1000).toFixed(2)}s — add a split in the highlighted region.`
          : `${unresolved.length} regions are longer than 10s — add splits in the highlighted sections.`
        : null;
    set({
      markers: result.markers,
      markerHint: hint,
      mode: "manual",
      selectedClipId: clip?.id ?? current.selectedClipId,
      selectedMarkerId: added?.id ?? current.selectedMarkerId,
    });
    return true;
  },
  moveMarker: (id, ms) => {
    const { markers, asset, playheadMs, autoDurationMs } = get();
    if (!asset) return false;
    const result = tryMoveMarker(id, ms, markers, asset.metadata.durationMs);
    if (!result.ok) {
      set({ markerHint: result.reason ?? "Invalid marker." });
      return false;
    }
    const layout = buildLayout({
      durationMs: asset.metadata.durationMs,
      mode: "manual",
      autoDurationMs,
      markers: result.markers,
    });
    const clip = clipAtTime(layout.clips, playheadMs) ?? layout.clips[0] ?? null;
    set({
      markers: result.markers,
      markerHint: result.cascaded
        ? "Following splits kept their lengths. Extra cuts spawn 10s back from the end."
        : null,
      mode: "manual",
      selectedClipId: clip?.id ?? null,
      isPlaying: false,
    });
    return true;
  },
  deleteMarker: (id) => {
    const { markers, asset, autoDurationMs, playheadMs } = get();
    if (!asset) return false;
    const target = markers.find((m) => m.id === id);
    if (target && isLockedMarker(target)) {
      set({ markerHint: "Start and end markers are permanent." });
      return false;
    }
    const result = tryDeleteMarker(id, markers, asset.metadata.durationMs);
    if (!result.ok) {
      set({ markerHint: result.reason ?? "Cannot delete marker." });
      return false;
    }
    const layout = buildLayout({
      durationMs: asset.metadata.durationMs,
      mode: "manual",
      autoDurationMs,
      markers: result.markers,
    });
    const unresolved = unresolvedClips(layout);
    const hint =
      unresolved.length > 0
        ? `${unresolved.length} region${unresolved.length === 1 ? "" : "s"} longer than 10s — add a split in each highlighted section.`
        : null;
    set({
      markers: result.markers,
      selectedMarkerId: null,
      markerHint: hint,
      selectedClipId: clipAtTime(layout.clips, playheadMs)?.id ?? layout.clips[0]?.id ?? null,
    });
    return true;
  },
  deleteSelectedSplit: () => {
    const { selectedMarkerId, selectedClipId, markers, asset, autoDurationMs } = get();
    if (selectedMarkerId) return get().deleteMarker(selectedMarkerId);
    if (!asset) return false;
    const layout = buildLayout({
      durationMs: asset.metadata.durationMs,
      mode: "manual",
      autoDurationMs,
      markers,
    });
    const clip = layout.clips.find((c) => c.id === selectedClipId);
    if (!clip) {
      set({ markerHint: "Select a split marker to delete." });
      return false;
    }
    const end = markers.find((m) => m.timeMs === clip.endMs && !isLockedMarker(m));
    const start = markers.find((m) => m.timeMs === clip.startMs && !isLockedMarker(m));
    const target = end ?? start;
    if (!target) {
      set({ markerHint: "This region has no removable split. Add one first." });
      return false;
    }
    return get().deleteMarker(target.id);
  },
  clearMarkers: () => {
    const duration = get().asset?.metadata.durationMs ?? 0;
    set({
      markers: duration > 0 ? ensureTerminalMarkers([], duration) : [],
      selectedMarkerId: null,
      mode: "manual",
      markerHint: "Add splits until every highlighted region is 10.00s or less. Start and end stay locked.",
    });
  },
  setMarkerHint: (markerHint) => set({ markerHint }),
  setJob: (job) => set({ job }),
  setResults: ({ clips, images, transcripts }) =>
    set({
      clipsOut: clips,
      images,
      transcripts,
      selectedResultIds: clips.map((c) => c.id),
    }),
  patchTranscript: (transcript) =>
    set({
      transcripts: get().transcripts.map((t) =>
        t.clipId === transcript.clipId ? transcript : t,
      ),
    }),
  toggleResult: (id) => {
    const current = get().selectedResultIds;
    set({
      selectedResultIds: current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id],
    });
  },
  selectAllResults: () => set({ selectedResultIds: get().clipsOut.map((c) => c.id) }),
  clearResultSelection: () => set({ selectedResultIds: [] }),
  setPlayingResult: (playingResultId) => set({ playingResultId }),
}));

export function selectLayout() {
  const { asset, mode, autoDurationMs, markers } = useEditorStore.getState();
  if (!asset) {
    return buildLayout({
      durationMs: 0,
      mode,
      autoDurationMs,
      markers,
    });
  }
  return buildLayout({
    durationMs: asset.metadata.durationMs,
    mode,
    autoDurationMs,
    markers,
  });
}
