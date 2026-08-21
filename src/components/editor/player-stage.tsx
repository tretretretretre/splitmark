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
      <div className="bg-background relative flex min-h-0 flex-1 items-center justify-center p-3 md:p-5">
        {kind === "video" ? (
          <video
            ref={(n) => {
              mediaRef.current = n;
            }}
            src={src}
            className="max-h-[min(52vh,560px)] w-full rounded-lg object-contain"
            playsInline
            onTimeUpdate={onTime}
            onPlay={() => onPlaying(true)}
            onPause={() => onPlaying(false)}
            onEnded={() => onPlaying(false)}
          />
        ) : (
          <div className="bg-card border-border flex h-[min(42vh,380px)] w-full max-w-3xl flex-col items-center justify-center rounded-xl border">
            <div className="relative flex size-28 items-center justify-center">
              <span className="border-border absolute inset-0 rounded-full border" />
              <span className="border-marker/40 absolute inset-3 rounded-full border" />
              <span className="bg-marker/80 size-3 rounded-full" />
            </div>
            <p className="mt-5 text-sm font-medium">{asset.originalName}</p>
            <p className="text-muted-foreground mt-1 font-mono text-xs tabular-nums">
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
      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-t px-3 py-2">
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
          <Button size="icon" onClick={onTogglePlay} aria-label={isPlaying ? "Pause" : "Play"}>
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
        <div className="font-mono text-sm tabular-nums">
          <span>{formatTimecode(playheadMs)}</span>
          <span className="text-muted-foreground"> / {formatTimecode(asset.metadata.durationMs)}</span>
        </div>
        <p className="text-muted-foreground text-xs">
          {selected
            ? `Clip ${selected.index + 1} of ${clips.length} · ${formatTimecode(selected.startMs)}–${formatTimecode(selected.endMs)}`
            : `${clips.length} clips`}
        </p>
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
