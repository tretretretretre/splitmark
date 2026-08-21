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
  const seekingRef = useRef(false);
  const skipSeekEffect = useRef(false);
  const kind = asset.metadata.kind;

  function applySeek(ms: number) {
    const el = mediaRef.current;
    if (!el) return;
    const duration = Number.isFinite(el.duration) ? el.duration : 0;
    const target = Math.max(0, duration > 0 ? Math.min(duration - 0.04, ms / 1000) : ms / 1000);
    if (Math.abs(el.currentTime - target) < 0.05) return;
    seekingRef.current = true;
    try {
      el.currentTime = target;
    } catch {
      seekingRef.current = false;
    }
  }

  useEffect(() => {
    if (skipSeekEffect.current) {
      skipSeekEffect.current = false;
      return;
    }
    applySeek(playheadMs);
  }, [playheadMs]);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    if (isPlaying) void el.play().catch(() => onPlaying(false));
    else el.pause();
  }, [isPlaying, onPlaying]);

  function onTime() {
    const el = mediaRef.current;
    if (!el || seekingRef.current) return;
    let t = el.currentTime * 1000;
    if (looping && selected) {
      if (t >= selected.endMs - 8) {
        applySeek(selected.startMs);
        t = selected.startMs;
      } else if (t < selected.startMs - 40) {
        applySeek(selected.startMs);
        t = selected.startMs;
      }
    }
    onPlayhead(t);
  }

  const src = localUrl ?? "";

  const mediaEvents = {
    onTimeUpdate: onTime,
    onSeeked: () => {
      seekingRef.current = false;
      const el = mediaRef.current;
      if (!el) return;
      skipSeekEffect.current = true;
      onPlayhead(el.currentTime * 1000);
    },
    onLoadedMetadata: () => applySeek(playheadMs),
    onPlay: () => onPlaying(true),
    onPause: () => onPlaying(false),
    onEnded: () => onPlaying(false),
  };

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
              preload="auto"
              {...mediaEvents}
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
              preload="auto"
              {...mediaEvents}
            />
          </div>
        )}
      </div>
      <div className="border-border bg-card border-t px-3 py-2">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-2 items-center gap-2">
          <div className="font-mono flex justify-center text-sm tabular-nums tracking-tight sm:text-base">
            <span>{formatTimecode(playheadMs)}</span>
            <span className="text-muted-foreground">
              {" "}
              / {formatTimecode(asset.metadata.durationMs)}
            </span>
          </div>
          <div className="flex items-center justify-center gap-1">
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
