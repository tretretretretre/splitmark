import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  HelpCircle,
  Scissors,
  X,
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
  const [confirmDelete, setConfirmDelete] = useState(false);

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
    const sessionId = useEditorStore.getState().sessionId;
    store.setPhase("processing");
    const tick = async (): Promise<void> => {
      if (useEditorStore.getState().sessionId !== sessionId) return;
      const data = await pollJob(jobId);
      if (useEditorStore.getState().sessionId !== sessionId) return;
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

  function addSplitAtPlayhead() {
    store.setPlaying(false);
    const ok = store.addMarkerAt(store.playheadMs);
    if (!ok) {
      toast.error(
        useEditorStore.getState().markerHint ??
          "Could not add a split here. Move off Start, End, or an existing cut.",
      );
    }
  }

  async function createClips() {
    if (!store.sessionId || !store.asset) return;
    if (!layout.valid) {
      const long = unresolvedClips(layout);
      const issue = layout.issues.find(
        (i) => i.code === "too-long" || i.code === "unresolved" || i.code === "too-short",
      ) ?? layout.issues[0];
      toast.error(
        issue?.message ??
          "Fix the timeline before creating clips.",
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
          downloadUrl(
            fileUrl(store.sessionId, done.resultIds[0]),
            done.resultIds[0],
            "Saved to your Downloads folder.",
          );
        } else if (kind === "frames") {
          toast.success(
            "Start frames are on the clip cards. Use ZIP selected to save them to your Downloads folder.",
          );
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
        addSplitAtPlayhead();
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

  const jobStageMatch = store.job?.stage.match(/(\d+)\s+of\s+(\d+)/i);
  const jobCurrent = jobStageMatch ? Number(jobStageMatch[1]) : store.job?.current ?? 0;
  const jobTotal = jobStageMatch ? Number(jobStageMatch[2]) : store.job?.total ?? 0;
  const jobPct =
    jobTotal > 0
      ? Math.round((jobCurrent / jobTotal) * 100)
      : store.job?.status === "completed"
        ? 100
        : 8;

  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col">
      <header className="border-border bg-card/70 flex h-14 shrink-0 items-center gap-3 border-b px-3 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark />
          <span className="text-sm font-semibold tracking-tight">Splitmark</span>
          {store.asset ? (
            <p className="text-muted-foreground hidden min-w-0 truncate font-mono text-xs md:block">
              {store.asset.originalName}
            </p>
          ) : null}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {store.phase === "editing" || store.phase === "results" ? (
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(true)}>
              <X className="size-3.5" />
              Remove file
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
          <div className="border-border bg-card flex flex-col gap-2 border-b px-3 py-2 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <div className="border-border flex rounded-md border p-0.5">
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
                        "h-9 min-w-9 rounded-md px-2.5 font-mono text-xs tabular-nums",
                        store.autoDurationMs === ms
                          ? "bg-foreground text-background"
                          : "bg-secondary text-secondary-foreground hover:bg-accent",
                      )}
                    >
                      {ms / 1000}s
                    </button>
                  ))}
                </div>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>
                  Clear markers
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <Badge variant={layout.valid ? "marker" : "outline"}>
                {layout.valid
                  ? `${layout.clips.length} clip${layout.clips.length === 1 ? "" : "s"} · ready`
                  : layout.issues[0]?.message ?? "Invalid layout"}
              </Badge>
              <Button
                size="sm"
                className="min-h-9"
                variant={layout.valid ? "default" : "outline"}
                onClick={() => void createClips()}
              >
                <Scissors className="size-3.5" />
                Create clips
              </Button>
            </div>
          </div>
          {!layout.valid ? (
            <div className="border-border bg-destructive/10 text-destructive flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs">
              <p className="min-w-0 flex-1">
                {layout.issues[0]?.message ?? "Fix the timeline before creating clips."}
              </p>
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
              store.setPlaying(false);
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
            onAddSplitAtPlayhead={addSplitAtPlayhead}
            canDeleteSplit={
              Boolean(
                (store.selectedMarkerId &&
                  !store.markers.some(
                    (m) => m.id === store.selectedMarkerId && isLockedMarker(m),
                  )) ||
                  store.selectedClipId,
              )
            }
            onRequestDeleteSplit={() => setConfirmDelete(true)}
            onAddMarker={(ms) => {
              store.setPlaying(false);
              store.setPlayhead(ms);
              const ok = store.addMarkerAt(ms);
              if (!ok) {
                toast.error(
                  useEditorStore.getState().markerHint ??
                    "Could not add a split here. Move off Start, End, or an existing cut.",
                );
              }
              return ok;
            }}
            onMoveMarker={(id, ms) => {
              store.setPlaying(false);
              store.setPlayhead(ms);
              return store.moveMarker(id, ms);
            }}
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
            downloadUrl(fileUrl(store.sessionId!, name), name, `Saved ${name} to your Downloads folder.`)
          }
          onTranscriptSaved={store.patchTranscript}
        />
      ) : null}

      {store.phase === "processing" && store.job ? (
        <div className="bg-foreground/20 fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="bg-popover border-border w-full max-w-md rounded-xl border p-6 shadow-panel">
            <p className="text-sm font-medium">{store.job.stage}</p>
            <p className="text-muted-foreground mt-1 text-sm">{store.job.message}</p>
            <Progress className="mt-4" value={jobPct} />
            <p className="text-muted-foreground mt-2 font-mono text-xs tabular-nums">
              {jobTotal > 0 ? `${jobCurrent} / ${jobTotal}` : store.job.message}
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

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this split?</AlertDialogTitle>
            <AlertDialogDescription>
              The two clips on either side will join into one region. Your original file is not
              changed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep split</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const ok = store.deleteSelectedSplit();
                if (!ok) {
                  toast.error(
                    useEditorStore.getState().markerHint ?? "Select a teal split marker first.",
                  );
                }
              }}
            >
              Delete split
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear all markers?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes every split boundary. Start and end stay in place. Your original file
              is not changed.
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
            <AlertDialogTitle>Remove this file from the bench?</AlertDialogTitle>
            <AlertDialogDescription>
              This only leaves the editor. The original file on your computer is not deleted.
              Generated clips are not saved unless you already downloaded them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep working</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (store.job) void cancelJob(store.job.id);
                store.reset();
              }}
            >
              Remove file
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={help} onOpenChange={setHelp}>
        <AlertDialogContent className="w-[min(92vw,480px)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Shortcuts</AlertDialogTitle>
            <AlertDialogDescription>
              Keyboard controls for the timeline.
            </AlertDialogDescription>
            <ul className="mt-4 space-y-2 text-sm">
              <Shortcut keys="Space" label="Play or pause" />
              <Shortcut keys="L" label="Loop selected clip" />
              <Shortcut keys="M" label="Add split at playhead" />
              <Shortcut keys="Delete" label="Remove selected split" />
              <li className="text-muted-foreground pt-1 text-xs">
                Click the ruler to move playhead. Click the waveform to add a cut. Right-click a
                teal marker to delete it.
              </li>
              <Shortcut keys="[ ]" label="Previous or next clip" />
              <Shortcut keys="← →" label="Nudge 10ms · Shift 100ms · Alt 1ms" />
              <Shortcut keys="Home End" label="Clip start or end" />
              <Shortcut keys="+ −" label="Zoom timeline" />
            </ul>
            <p className="text-muted-foreground mt-3 text-xs leading-relaxed">
              Start and End stay locked. Cuts can be any length.
            </p>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction className="bg-secondary text-secondary-foreground hover:bg-accent">
              Close
            </AlertDialogAction>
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
        active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function BrandMark() {
  return (
    <span className="bg-well relative flex size-7 items-center justify-center overflow-hidden rounded-md" aria-hidden>
      <span className="bg-background absolute top-1.5 left-1 size-1 rounded-full" />
      <span className="bg-background absolute bottom-1.5 left-1 size-1 rounded-full" />
      <span className="bg-playhead absolute inset-y-1 w-0.5 rounded-full" />
    </span>
  );
}

function Shortcut({ keys, label }: { keys: string; label: string }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="flex shrink-0 gap-1">
        {keys.split(" ").map((key) => (
          <kbd key={key}>{key}</kbd>
        ))}
      </span>
    </li>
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

function downloadUrl(url: string, name: string, message?: string) {
  const a = document.createElement("a");
  const joiner = url.includes("?") ? "&" : "?";
  a.href = `${url}${joiner}download=1`;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast.success(message ?? `Saved ${name} to your Downloads folder.`);
}

