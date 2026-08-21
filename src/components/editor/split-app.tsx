import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  HelpCircle,
  Plus,
  Scissors,
  Trash2,
  Undo2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { EditorTimeline } from "@/components/editor/timeline";
import { PlayerStage } from "@/components/editor/player-stage";
import { UploadStage } from "@/components/editor/upload-stage";
import { ResultsStage } from "@/components/results/results-stage";
import {
  cancelJob,
  completeUpload,
  fetchWaveform,
  fileUrl,
  initUpload,
  pollJob,
  startChop,
  startNamedJob,
  uploadFile,
} from "@/lib/media/client";
import {
  AUTO_DURATIONS_MS,
} from "@/lib/splitter/time";
import {
  buildLayout,
  clipAtTime,
  isLockedMarker,
  nudgeMarker,
  unresolvedClips,
} from "@/lib/splitter/split-engine";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";

export function SplitApp() {
  const store = useEditorStore();
  const [help, setHelp] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const layout = useMemo(
    () =>
      buildLayout({
        durationMs: store.asset?.metadata.durationMs ?? 0,
        mode: store.mode,
        autoDurationMs: store.autoDurationMs,
        markers: store.markers,
      }),
    [store.asset, store.mode, store.autoDurationMs, store.markers],
  );

  const selectedClip =
    layout.clips.find((c) => c.id === store.selectedClipId) ?? layout.clips[0] ?? null;
  const longClips = unresolvedClips(layout);

  const importFile = useCallback(async (file: File) => {
    store.beginImport(file);
    try {
      store.setUploadProgress(0.02, "Starting chunked upload…");
      const { sessionId } = await initUpload(file);
      await uploadFile(file, sessionId, (ratio) => {
        store.setUploadProgress(0.05 + ratio * 0.7, "Uploading media…");
      });
      store.setUploadProgress(0.8, "Probing media and building waveform…");
      const { asset, transcription } = await completeUpload(sessionId);
      store.setUploadProgress(0.92, "Loading waveform…");
      const peaks = await fetchWaveform(sessionId);
      store.finishImport({
        sessionId,
        asset,
        transcriptionAvailable: transcription.available,
        peaks,
      });
    } catch (err) {
      store.fail(err instanceof Error ? err.message : "Import failed.");
      toast.error(err instanceof Error ? err.message : "Import failed.");
    }
  }, [store]);

  const watchJob = useCallback(async (jobId: string, onDone?: (job: typeof store.job) => void) => {
    store.setPhase("processing");
    const tick = async (): Promise<void> => {
      const data = await pollJob(jobId);
      store.setJob(data.job);
      store.setResults({
        clips: data.clips,
        images: data.images,
        transcripts: data.transcripts,
      });
      if (data.job.status === "completed") {
        onDone?.(data.job);
        return;
      }
      if (data.job.status === "failed" || data.job.status === "cancelled") {
        if (data.job.status === "failed") {
          toast.error(data.job.error || data.job.message);
        }
        store.setPhase(data.clips.length ? "results" : "editing");
        return;
      }
      await new Promise((r) => setTimeout(r, 350));
      await tick();
    };
    await tick();
  }, [store]);

  async function createClips() {
    if (!store.sessionId || !store.asset) return;
    if (!layout.valid) {
      const long = unresolvedClips(layout);
      const issue = layout.issues.find(
        (i) => i.code === "too-long" || i.code === "unresolved" || i.code === "too-short",
      ) ?? layout.issues[0];
      toast.error(
        issue?.message ??
          "Every region must be 2.00–10.00s before clips can be created.",
      );
      const clip = long[0] ?? (issue?.clipIndex != null ? layout.clips[issue.clipIndex] : null);
      if (clip) {
        store.selectClip(clip.id);
        store.setPlayhead(Math.round((clip.startMs + clip.endMs) / 2));
      }
      return;
    }
    try {
      const job = await startChop({
        sessionId: store.sessionId,
        durationMs: store.asset.metadata.durationMs,
        mode: store.mode,
        autoDurationMs: store.autoDurationMs,
        markers: store.markers,
        cutMode: store.cutMode,
      });
      store.setJob(job);
      await watchJob(job.id, () => {
        store.setPhase("results");
        toast.success("Clips are ready.");
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start chopping.");
      store.setPhase("editing");
    }
  }

  async function runBulk(kind: "frames" | "mute" | "transcribe" | "zip") {
    if (!store.sessionId) return;
    const selected = store.clipsOut.filter((c) => store.selectedResultIds.includes(c.id));
    if (selected.length === 0) {
      toast.error("Select at least one clip.");
      return;
    }
    try {
      const body =
        kind === "zip"
          ? {
              sessionId: store.sessionId,
              filenames: collectFilenames(selected, store.images, store.transcripts),
            }
          : { sessionId: store.sessionId, clipIds: selected.map((c) => c.id) };
      const job = await startNamedJob(kind, body);
      store.setJob(job);
      await watchJob(job.id, (done) => {
        store.setPhase("results");
        if (kind === "zip" && done?.resultIds?.[0] && store.sessionId) {
          downloadUrl(fileUrl(store.sessionId, done.resultIds[0]), done.resultIds[0]);
        } else {
          toast.success(done?.message || "Done.");
        }
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Operation failed.");
      store.setPhase("results");
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (store.phase !== "editing" || !store.asset) return;
      const duration = store.asset.metadata.durationMs;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        store.setPlaying(!store.isPlaying);
      } else if (e.key === "l" || e.key === "L") {
        store.setLooping(!store.looping);
        if (selectedClip) store.setPlayhead(selectedClip.startMs);
      } else if (e.key === "m" || e.key === "M") {
        store.addMarkerAt(store.playheadMs);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        store.deleteSelectedSplit();
      } else if (e.key === "[") {
        stepClip(-1);
      } else if (e.key === "]") {
        stepClip(1);
      } else if (e.key === "Home") {
        e.preventDefault();
        store.setPlayhead(selectedClip?.startMs ?? 0);
      } else if (e.key === "End") {
        e.preventDefault();
        store.setPlayhead(selectedClip ? selectedClip.endMs - 40 : duration);
      } else if (e.key === "=" || e.key === "+") {
        store.setZoom(store.zoom * 1.2);
      } else if (e.key === "-" || e.key === "_") {
        store.setZoom(store.zoom / 1.2);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const dir = e.key === "ArrowLeft" ? -1 : 1;
        const step = e.altKey ? 1 : e.shiftKey ? 100 : 10;
        if (store.selectedMarkerId) {
          const result = nudgeMarker(
            store.selectedMarkerId,
            dir * step,
            store.markers,
            duration,
          );
          if (result.ok) {
            const marker = result.markers.find((m) => m.id === store.selectedMarkerId);
            if (marker) store.moveMarker(marker.id, marker.timeMs);
          } else {
            store.setMarkerHint(result.reason ?? "Invalid nudge.");
          }
        } else {
          store.setPlayhead(store.playheadMs + dir * step);
        }
      } else if (e.key === "?") {
        setHelp(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function stepClip(delta: number) {
    if (!selectedClip) return;
    const next = layout.clips.find((c) => c.index === selectedClip.index + delta);
    if (!next) return;
    store.selectClip(next.id);
    store.setPlayhead(next.startMs);
  }

  const jobPct =
    store.job && store.job.total > 0
      ? Math.round((store.job.current / store.job.total) * 100)
      : store.job?.status === "completed"
        ? 100
        : 8;

  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col">
      <header className="border-border flex h-14 shrink-0 items-center gap-3 border-b px-3">
        <div className="flex items-center gap-2">
          <span className="bg-playhead block h-4 w-px" />
          <span className="text-sm font-semibold tracking-tight">Splitmark</span>
        </div>
        {store.asset ? (
          <p className="text-muted-foreground hidden min-w-0 truncate text-sm md:block">
            {store.asset.originalName}
          </p>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          {store.phase === "editing" || store.phase === "results" ? (
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)}>
              <Undo2 className="size-3.5" />
              New file
            </Button>
          ) : null}
          {store.phase === "results" ? (
            <Button size="sm" variant="outline" onClick={() => store.setPhase("editing")}>
              <ArrowLeft className="size-3.5" />
              Timeline
            </Button>
          ) : null}
          <Button size="icon-sm" variant="ghost" aria-label="Keyboard shortcuts" onClick={() => setHelp(true)}>
            <HelpCircle />
          </Button>
        </div>
      </header>

      {store.phase === "idle" || store.phase === "uploading" ? (
        <UploadStage onPick={(file) => void importFile(file)} />
      ) : null}

      {store.phase === "editing" && store.asset ? (
        <>
          <div className="border-border flex flex-wrap items-center gap-2 border-b px-3 py-2">
            <div className="flex rounded-md border border-border p-0.5">
              <ModeBtn
                active={store.mode === "auto"}
                onClick={() => store.setMode("auto")}
              >
                Auto
              </ModeBtn>
              <ModeBtn
                active={store.mode === "manual"}
                onClick={() => store.setMode("manual")}
              >
                Manual
              </ModeBtn>
            </div>
            {store.mode === "auto" ? (
              <div className="flex flex-wrap gap-1">
                {AUTO_DURATIONS_MS.map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => store.setAutoDuration(ms)}
                    className={cn(
                      "h-8 rounded-md px-2.5 font-mono text-xs tabular-nums",
                      store.autoDurationMs === ms
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-accent",
                    )}
                  >
                    {ms / 1000}s
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => store.addMarkerAt(store.playheadMs)}
                >
                  <Plus className="size-3.5" />
                  Add split
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={
                    (!store.selectedMarkerId ||
                      store.markers.some(
                        (m) => m.id === store.selectedMarkerId && isLockedMarker(m),
                      )) &&
                    !store.selectedClipId
                  }
                  onClick={() => store.deleteSelectedSplit()}
                >
                  <Trash2 className="size-3.5" />
                  Delete split
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>
                  Clear markers
                </Button>
              </div>
            )}
            <label className="text-muted-foreground ml-auto flex items-center gap-2 text-xs">
              Cut
              <select
                className="bg-secondary border-border h-8 rounded-md border px-2 text-foreground"
                value={store.cutMode}
                onChange={(e) =>
                  store.setCutMode(e.target.value as "accurate" | "fast-copy")
                }
              >
                <option value="accurate">Accurate (re-encode)</option>
                <option value="fast-copy">Fast stream copy</option>
              </select>
            </label>
            <Badge variant={layout.valid ? "marker" : "outline"}>
              {layout.valid
                ? `${layout.clips.length} clips · ready`
                : longClips.length
                  ? `${longClips.length} region${longClips.length === 1 ? "" : "s"} over 10s`
                  : layout.issues[0]?.message ?? "Invalid layout"}
            </Badge>
            <Button
              size="sm"
              variant={layout.valid ? "default" : "outline"}
              onClick={() => void createClips()}
            >
              <Scissors className="size-3.5" />
              Create clips
            </Button>
          </div>
          {store.mode === "manual" && !layout.valid ? (
            <div className="border-border bg-destructive/10 text-destructive flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs">
              <p className="min-w-0 flex-1">
                {longClips.length > 0
                  ? `Highlighted regions are longer than 10s. Add a split in each one (double-click, press M, or Add split). Clips cannot be created until every region is 2.00–10.00s.`
                  : layout.issues[0]?.message ?? "Fix the timeline before creating clips."}
              </p>
              {longClips.length > 0 ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const clip = longClips[0]!;
                    store.selectClip(clip.id);
                    store.setPlayhead(Math.round((clip.startMs + clip.endMs) / 2));
                  }}
                >
                  Jump to region
                </Button>
              ) : null}
            </div>
          ) : null}
          <PlayerStage
            asset={store.asset}
            localUrl={store.localUrl}
            playheadMs={store.playheadMs}
            isPlaying={store.isPlaying}
            looping={store.looping}
            selected={selectedClip}
            clips={layout.clips}
            onPlayhead={(ms) => store.setPlayhead(ms)}
            onPlaying={(p) => store.setPlaying(p)}
            onTogglePlay={() => store.setPlaying(!store.isPlaying)}
            onLoop={() => {
              const next = !store.looping;
              store.setLooping(next);
              if (next && selectedClip) store.setPlayhead(selectedClip.startMs);
            }}
            onPrev={() => stepClip(-1)}
            onNext={() => stepClip(1)}
            onJumpStart={() => store.setPlayhead(selectedClip?.startMs ?? 0)}
            onJumpEnd={() =>
              store.setPlayhead(selectedClip ? Math.max(selectedClip.startMs, selectedClip.endMs - 40) : 0)
            }
          />
          <EditorTimeline
            durationMs={store.asset.metadata.durationMs}
            playheadMs={store.playheadMs}
            clips={layout.clips}
            unresolvedIndexes={new Set(longClips.map((c) => c.index))}
            markers={store.markers}
            selectedClipId={selectedClip?.id ?? null}
            selectedMarkerId={store.selectedMarkerId}
            zoom={store.zoom}
            peaks={store.peaks}
            kind={store.asset.metadata.kind}
            localUrl={store.localUrl}
            sessionId={store.sessionId}
            mode={store.mode}
            hint={store.markerHint}
            onSeek={(ms) => {
              store.setPlayhead(ms);
              const clip = clipAtTime(layout.clips, ms);
              if (clip) store.selectClip(clip.id);
            }}
            onSelectClip={(id) => {
              store.selectClip(id);
              const clip = layout.clips.find((c) => c.id === id);
              if (clip) store.setPlayhead(clip.startMs);
            }}
            onSelectMarker={(id) => store.selectMarker(id)}
            onAddMarker={(ms) => store.addMarkerAt(ms)}
            onMoveMarker={(id, ms) => store.moveMarker(id, ms)}
            onDeleteMarker={(id) => store.deleteMarker(id)}
            onZoom={(z) => store.setZoom(z)}
          />
        </>
      ) : null}

      {store.phase === "results" && store.sessionId ? (
        <ResultsStage
          sessionId={store.sessionId}
          clips={store.clipsOut}
          images={store.images}
          transcripts={store.transcripts}
          selectedIds={store.selectedResultIds}
          playingId={store.playingResultId}
          transcriptionAvailable={store.transcriptionAvailable}
          onToggle={store.toggleResult}
          onSelectAll={store.selectAllResults}
          onClear={store.clearResultSelection}
          onPlay={store.setPlayingResult}
          onFrames={() => void runBulk("frames")}
          onMute={() => void runBulk("mute")}
          onTranscribe={() => void runBulk("transcribe")}
          onZip={() => void runBulk("zip")}
          onDownloadOne={(name) =>
            downloadUrl(fileUrl(store.sessionId!, name), name)
          }
          onTranscriptSaved={store.patchTranscript}
        />
      ) : null}

      {store.phase === "processing" && store.job ? (
        <div className="bg-background/80 fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="bg-card border-border w-full max-w-md rounded-xl border p-6 shadow-panel">
            <p className="text-sm font-medium">{store.job.stage}</p>
            <p className="text-muted-foreground mt-1 text-sm">{store.job.message}</p>
            <Progress className="mt-4" value={jobPct} />
            <p className="text-muted-foreground mt-2 font-mono text-xs tabular-nums">
              {store.job.current} / {store.job.total}
            </p>
            <Button
              className="mt-5"
              variant="outline"
              onClick={() => {
                if (store.job) void cancelJob(store.job.id);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all markers?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes every split boundary. Start and end markers stay in place. The source
              file is not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep markers</AlertDialogCancel>
            <AlertDialogAction onClick={() => store.clearMarkers()}>
              Clear markers
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Start over with a new file?</AlertDialogTitle>
            <AlertDialogDescription>
              Generated clips from this session stay on the server until they expire. The
              original media is never overwritten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <AlertDialogAction onClick={() => store.reset()}>New file</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={help} onOpenChange={setHelp}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Shortcuts</AlertDialogTitle>
            <AlertDialogDescription>
              Keyboard controls for the timeline.
            </AlertDialogDescription>
            <ul className="text-muted-foreground mt-3 space-y-1 font-mono text-xs leading-relaxed">
              <li>Space — play / pause</li>
              <li>L — loop selected clip</li>
              <li>M — add split at playhead</li>
              <li>Delete — remove selected split</li>
              <li>Start / End — locked at 00:00.00 and EOF</li>
              <li>[ / ] — previous / next clip</li>
              <li>← → — nudge 10ms (Shift 100ms, Alt 1ms)</li>
              <li>Drag left past 10s — later splits keep their lengths; extras spawn 10s back from End</li>
              <li>Home / End — clip start / end</li>
              <li>+ / − — zoom</li>
            </ul>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>Close</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ModeBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "h-8 rounded-sm px-3 text-xs font-medium",
        active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function collectFilenames(
  clips: { filename: string; startFrameFilename?: string; silentFilename?: string; id: string }[],
  images: { clipId: string; filename: string }[],
  transcripts: { clipId: string; filename?: string }[],
): string[] {
  const names = new Set<string>();
  for (const clip of clips) {
    names.add(clip.filename);
    if (clip.startFrameFilename) names.add(clip.startFrameFilename);
    if (clip.silentFilename) names.add(clip.silentFilename);
    const image = images.find((i) => i.clipId === clip.id);
    if (image) names.add(image.filename);
    const transcript = transcripts.find((t) => t.clipId === clip.id);
    if (transcript?.filename) {
      names.add(transcript.filename);
      names.add(transcript.filename.replace(/\.txt$/, ".json"));
    }
  }
  return [...names];
}

function downloadUrl(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

