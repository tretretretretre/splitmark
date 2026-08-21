import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  ImageIcon,
  Pause,
  Play,
  Subtitles,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { fileUrl, saveTranscript } from "@/lib/media/client";
import { formatDurationSeconds, formatTimecode } from "@/lib/splitter/time";
import type { GeneratedClip, GeneratedImage, Transcript } from "@/lib/splitter/types";
import { cn } from "@/lib/utils";

export function ResultsStage({
  sessionId,
  clips,
  images,
  transcripts,
  selectedIds,
  playingId,
  transcriptionAvailable,
  onToggle,
  onSelectAll,
  onClear,
  onPlay,
  onFrames,
  onMute,
  onTranscribe,
  onZip,
  onDownloadOne,
  onTranscriptSaved,
}: {
  sessionId: string;
  clips: GeneratedClip[];
  images: GeneratedImage[];
  transcripts: Transcript[];
  selectedIds: string[];
  playingId: string | null;
  transcriptionAvailable: boolean;
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClear: () => void;
  onPlay: (id: string | null) => void;
  onFrames: () => void;
  onMute: () => void;
  onTranscribe: () => void;
  onZip: () => void;
  onDownloadOne: (filename: string) => void;
  onTranscriptSaved: (transcript: Transcript) => void;
}) {
  const selected = useMemo(
    () => clips.filter((c) => selectedIds.includes(c.id)),
    [clips, selectedIds],
  );
  const hasVideo = clips.some((c) => c.hasVideo);
  const playing = clips.find((c) => c.id === playingId) ?? null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-border bg-muted/60 text-muted-foreground border-b px-3 py-2 text-sm">
        Nothing is saved on your computer until you download it.{" "}
        <span className="text-foreground font-medium">ZIP selected</span> puts a file named{" "}
        <span className="font-mono text-xs">splitmark-clips.zip</span> in your Downloads folder.
      </div>
      <div className="border-border bg-card flex flex-col gap-2 border-b px-3 py-2 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={onSelectAll}>
            Select all
          </Button>
          <Button size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
          <span className="text-muted-foreground font-mono text-xs tabular-nums">
            {selected.length} of {clips.length} selected
          </span>
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Button size="sm" onClick={onZip} disabled={selected.length === 0}>
            <Download className="size-3.5" />
            Save ZIP to Downloads
          </Button>
          {hasVideo ? (
            <>
              <Button size="sm" variant="secondary" onClick={onFrames} disabled={selected.length === 0}>
                <ImageIcon className="size-3.5" />
                Start frames
              </Button>
              <Button size="sm" variant="secondary" onClick={onMute} disabled={selected.length === 0}>
                <VolumeX className="size-3.5" />
                Remove audio
              </Button>
            </>
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            onClick={onTranscribe}
            disabled={selected.length === 0 || !transcriptionAvailable}
            title={
              transcriptionAvailable
                ? "Transcribe selected clips"
                : "Transcription is not available in this environment"
            }
          >
            <Subtitles className="size-3.5" />
            Transcribe
          </Button>
        </div>
      </div>
      {playing ? (
        <div className="border-border border-b p-3">
          {playing.hasVideo ? (
            <div className="bg-well shadow-well mx-auto w-full max-w-3xl overflow-hidden rounded-xl p-2">
              <video
                key={playing.filename}
                className="max-h-72 w-full rounded-md"
                src={fileUrl(sessionId, playing.filename)}
                controls
                autoPlay
              />
            </div>
          ) : (
            <audio
              key={playing.filename}
              className="mx-auto block w-full max-w-3xl"
              src={fileUrl(sessionId, playing.filename)}
              controls
              autoPlay
            />
          )}
        </div>
      ) : null}
      <ScrollArea className="min-h-0 flex-1">
        <ul className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
          {clips.map((clip) => {
            const image = images.find((i) => i.clipId === clip.id);
            const transcript = transcripts.find((t) => t.clipId === clip.id);
            const checked = selectedIds.includes(clip.id);
            return (
              <li
                key={clip.id}
                className={cn(
                  "border-border bg-card overflow-hidden rounded-xl border shadow-panel",
                  checked && "ring-marker/40 ring-2",
                )}
              >
                <div className="flex gap-3 p-3">
                  <Checkbox
                    checked={checked}
                    onCheckedChange={() => onToggle(clip.id)}
                    aria-label={`Select clip ${clip.index + 1}`}
                    className="mt-1"
                  />
                  <div className="bg-muted size-20 shrink-0 overflow-hidden rounded-md">
                    {image ? (
                      <img
                        src={fileUrl(sessionId, image.filename)}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : clip.hasVideo ? (
                      <video
                        src={`${fileUrl(sessionId, clip.filename)}#t=0.05`}
                        className="size-full object-cover"
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <div className="text-muted-foreground flex size-full items-center justify-center font-mono text-xs">
                        {String(clip.index + 1).padStart(3, "0")}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-2xl leading-none font-medium tracking-tight tabular-nums">
                      {formatDurationSeconds(clip.durationMs)}
                    </p>
                    <p className="mt-1.5 text-sm font-medium">
                      Clip {String(clip.index + 1).padStart(2, "0")}
                    </p>
                    <p className="text-muted-foreground mt-0.5 font-mono text-[11px] tabular-nums">
                      {formatTimecode(clip.startMs)} → {formatTimecode(clip.endMs)}
                    </p>
                    <p className="text-muted-foreground mt-0.5 truncate font-mono text-[11px]">
                      {clip.filename} · {formatBytes(clip.sizeBytes)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={playingId === clip.id ? "Hide player" : "Play clip"}
                      onClick={() => onPlay(playingId === clip.id ? null : clip.id)}
                    >
                      {playingId === clip.id ? <Pause /> : <Play />}
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Save clip to Downloads"
                      onClick={() => onDownloadOne(clip.filename)}
                    >
                      <Download />
                    </Button>
                  </div>
                </div>
                {transcript ? (
                  <div className="border-border border-t px-3 pb-3">
                    <TranscriptEditor
                      sessionId={sessionId}
                      transcript={transcript}
                      onSaved={onTranscriptSaved}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </div>
  );
}

function TranscriptEditor({
  sessionId,
  transcript,
  onSaved,
}: {
  sessionId: string;
  transcript: Transcript;
  onSaved: (transcript: Transcript) => void;
}) {
  const [text, setText] = useState(transcript.text);
  const [status, setStatus] = useState<"saved" | "editing" | "saving" | "error">("saved");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef(transcript.text);
  const saveGen = useRef(0);

  useEffect(() => {
    setText(transcript.text);
    pending.current = transcript.text;
    setStatus("saved");
  }, [transcript.id]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function queueSave(next: string) {
    pending.current = next;
    setStatus("editing");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void persist(next);
    }, 450);
  }

  async function persist(next: string) {
    if (next === transcript.text) {
      setStatus("saved");
      return;
    }
    const gen = (saveGen.current += 1);
    setStatus("saving");
    try {
      const saved = await saveTranscript(sessionId, transcript.clipId, next);
      if (gen !== saveGen.current) return;
      pending.current = saved.text;
      onSaved(saved);
      setStatus("saved");
    } catch (err) {
      if (gen !== saveGen.current) return;
      setStatus("error");
      toast.error(err instanceof Error ? err.message : "Could not save transcript.");
    }
  }

  return (
    <div className="mt-2">
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
          Transcript
        </p>
        <span className="text-muted-foreground font-mono text-[10px] tabular-nums">
          {status === "saving"
            ? "Saving…"
            : status === "editing"
              ? "Unsaved"
              : status === "error"
                ? "Save failed — edit to retry"
                : "Saved"}
        </span>
      </div>
      <textarea
        value={text}
        rows={Math.min(12, Math.max(4, text.split("\n").length + 1))}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          queueSave(next);
        }}
        onBlur={() => {
          if (timer.current) clearTimeout(timer.current);
          void persist(pending.current);
        }}
        spellCheck
        className="border-border bg-muted text-foreground placeholder:text-muted-foreground focus-visible:ring-ring min-h-24 w-full resize-y rounded-md border px-2.5 py-2 text-sm leading-relaxed outline-none focus-visible:ring-2"
        aria-label={`Transcript for clip ${transcript.clipIndex + 1}`}
      />
    </div>
  );
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
