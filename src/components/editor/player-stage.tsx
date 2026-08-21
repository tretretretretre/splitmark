import { useEffect, useRef, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatTimecode } from "@/lib/splitter/time";
import type { ClipDefinition } from "@/lib/splitter/types";
import type { MediaAsset } from "@/lib/splitter/types";
import { cn } from "@/lib/utils";

export function PlayerStage({
  asset,
  localUrl,
  playheadMs,
  isPlaying,
  looping,
  selected,
  clips,
  onPlayhead,
  onPlaying,
  onTogglePlay,
  onLoop,
  onPrev,
  onNext,
  onJumpStart,
  onJumpEnd,
}: {
  asset: MediaAsset;
  localUrl: string | null;
  playheadMs: number;
  isPlaying: boolean;
  looping: boolean;
  selected: ClipDefinition | null;
  clips: ClipDefinition[];
  onPlayhead: (ms: number) => void;
  onPlaying: (playing: boolean) => void;
  onTogglePlay: () => void;
  onLoop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onJumpStart: () => void;
  onJumpEnd: () => void;
}) {
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const fromMedia = useRef(false);
  const kind = asset.metadata.kind;

  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    if (fromMedia.current) {
      fromMedia.current = false;
      return;
    }
    const target = playheadMs / 1000;
    if (Math.abs(el.currentTime - target) > 0.05) {
      try {
        el.currentTime = target;
      } catch {
        /* ignore seek races */
      }
    }
  }, [playheadMs]);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    if (isPlaying) void el.play().catch(() => onPlaying(false));
    else el.pause();
  }, [isPlaying, onPlaying]);

  function onTime() {
    const el = mediaRef.current;
    if (!el) return;
    let t = el.currentTime * 1000;
    if (looping && selected) {
      if (t >= selected.endMs - 8) {
        el.currentTime = selected.startMs / 1000;
        t = selected.startMs;
      } else if (t < selected.startMs - 40) {
        el.currentTime = selected.startMs / 1000;
        t = selected.startMs;
      }
    }
    onPlayhead(t);
    fromMedia.current = true;
  }

  const src = localUrl ?? "";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-3 md:p-5">
        {kind === "video" ? (
          <div className="bg-well shadow-well w-full max-w-5xl overflow-hidden rounded-xl p-2">
            <video
              ref={(n) => {
                mediaRef.current = n;
              }}
              src={src}
              className="max-h-[min(48vh,520px)] w-full rounded-md object-contain"
              playsInline
              onTimeUpdate={onTime}
              onPlay={() => onPlaying(true)}
              onPause={() => onPlaying(false)}
              onEnded={() => onPlaying(false)}
            />
          </div>
        ) : (
          <div className="bg-well text-well-foreground shadow-well flex h-[min(38vh,340px)] w-full max-w-3xl flex-col items-center justify-center rounded-xl px-6">
            <div className="relative flex size-28 items-center justify-center">
              <span className="border-well-foreground/20 absolute inset-0 rounded-full border" />
              <span className="border-marker/50 absolute inset-3 rounded-full border" />
              <span className="bg-playhead size-3 rounded-full" />
            </div>
            <p className="mt-5 text-sm font-medium">{asset.originalName}</p>
            <p className="text-well-foreground/60 mt-1 font-mono text-xs tabular-nums">
              {formatTimecode(asset.metadata.durationMs)} · audio
            </p>
            <audio
              ref={(n) => {
                mediaRef.current = n;
              }}
              src={src}
              className="sr-only"
              onTimeUpdate={onTime}
              onPlay={() => onPlaying(true)}
              onPause={() => onPlaying(false)}
              onEnded={() => onPlaying(false)}
            />
          </div>
        )}
      </div>
      <div className="border-border bg-card flex flex-col gap-2 border-t px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1">
          <IconTip label="Previous clip">
            <Button size="icon-sm" variant="ghost" onClick={onPrev} aria-label="Previous clip">
              <ChevronLeft />
            </Button>
          </IconTip>
          <IconTip label="Jump to clip start">
            <Button size="icon-sm" variant="ghost" onClick={onJumpStart} aria-label="Jump to start">
              <SkipBack />
            </Button>
          </IconTip>
          <Button
            size="icon"
            className="bg-foreground text-background hover:opacity-90"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause /> : <Play />}
          </Button>
          <IconTip label="Jump to clip end">
            <Button size="icon-sm" variant="ghost" onClick={onJumpEnd} aria-label="Jump to end">
              <SkipForward />
            </Button>
          </IconTip>
          <IconTip label="Next clip">
            <Button size="icon-sm" variant="ghost" onClick={onNext} aria-label="Next clip">
              <ChevronRight />
            </Button>
          </IconTip>
          <IconTip label="Loop selected clip">
            <Button
              size="icon-sm"
              variant={looping ? "secondary" : "ghost"}
              onClick={onLoop}
              aria-pressed={looping}
              aria-label="Loop selected clip"
              className={cn(looping && "text-marker")}
            >
              <Repeat />
            </Button>
          </IconTip>
        </div>
        <div className="font-mono text-base tabular-nums tracking-tight sm:text-lg">
          <span>{formatTimecode(playheadMs)}</span>
          <span className="text-muted-foreground">
            {" "}
            / {formatTimecode(asset.metadata.durationMs)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="bg-muted rounded-md px-2 py-1 font-mono text-xs tabular-nums">
            {selected
              ? `Clip ${selected.index + 1} of ${clips.length} · ${formatTimecode(selected.startMs)}–${formatTimecode(selected.endMs)}`
              : `${clips.length} clips`}
          </p>
          <p className="text-muted-foreground hidden items-center gap-1.5 text-xs lg:flex">
            <kbd>Space</kbd>
            <kbd>M</kbd>
            <kbd>L</kbd>
          </p>
        </div>
      </div>
    </div>
  );
}

function IconTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
