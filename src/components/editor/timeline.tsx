import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTimecode, formatDurationSeconds, type TimeMs } from "@/lib/splitter/time";
import type { ClipDefinition, SplitMarker } from "@/lib/splitter/types";
import { clipsFromMarkers, isLockedMarker, tryMoveMarker } from "@/lib/splitter/split-engine";
import { cn } from "@/lib/utils";

interface TimelineProps {
  durationMs: TimeMs;
  playheadMs: TimeMs;
  clips: ClipDefinition[];
  unresolvedIndexes?: Set<number>;
  markers: SplitMarker[];
  selectedClipId: string | null;
  selectedMarkerId: string | null;
  zoom: number;
  peaks: Uint8Array | null;
  kind: "video" | "audio";
  localUrl: string | null;
  sessionId: string | null;
  mode: "auto" | "manual";
  onSeek: (ms: TimeMs) => void;
  onSelectClip: (id: string) => void;
  onSelectMarker: (id: string) => void;
  onAddMarker: (ms: TimeMs) => boolean;
  onAddSplitAtPlayhead: () => void;
  onRequestDeleteSplit: () => void;
  canDeleteSplit: boolean;
  onMoveMarker: (id: string, ms: TimeMs) => boolean;
  onDeleteMarker: (id: string) => void;
  onZoom: (zoom: number) => void;
  hint: string | null;
}

const TILE = 96;
const TRACK_H = 88;
const RULER_H = 26;
const CLIP_H = 30;
const TRACK_PAD = 12;

export function EditorTimeline(props: TimelineProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const thumbsRef = useRef(new Map<number, HTMLImageElement | "loading">());
  const [, setThumbTick] = useState(0);
  const [scroll, setScroll] = useState(0);
  const [viewW, setViewW] = useState(800);
  const [drag, setDrag] = useState<{
    id: string;
    ms: number;
    valid: boolean;
    markers: SplitMarker[] | null;
  } | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [hoverMs, setHoverMs] = useState<number | null>(null);
  const pointerOrigin = useRef<{ x: number; dragged: boolean } | null>(null);
  const trackWidth = Math.max(viewW, (props.durationMs / 1000) * props.zoom);
  const width = trackWidth + TRACK_PAD * 2;
  const liveMarkers = drag?.valid && drag.markers ? drag.markers : props.markers;
  const liveClips =
    drag?.valid && drag.markers
      ? clipsFromMarkers(props.durationMs, drag.markers)
      : props.clips;
  const selectedClipIndex =
    props.clips.find((c) => c.id === props.selectedClipId)?.index ?? -1;

  const timeFromX = useCallback(
    (clientX: number) => {
      const el = scroller.current;
      if (!el) return 0;
      const x = clientX - el.getBoundingClientRect().left + el.scrollLeft - TRACK_PAD;
      return Math.round(Math.max(0, Math.min(props.durationMs, (x / props.zoom) * 1000)));
    },
    [props.durationMs, props.zoom],
  );

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const sync = () => {
      setScroll(el.scrollLeft);
      setViewW(el.clientWidth);
    };
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", sync);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const playX = TRACK_PAD + (props.playheadMs / 1000) * props.zoom;
    const left = el.scrollLeft;
    const right = left + el.clientWidth;
    if (playX < left + 64 || playX > right - 64) {
      el.scrollLeft = Math.max(0, playX - el.clientWidth * 0.4);
    }
  }, [props.playheadMs, props.zoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(TRACK_H * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${TRACK_H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue("--color-card").trim() || "#12141a";
    const marker = styles.getPropertyValue("--color-marker").trim() || "#5ec2c0";
    const warn = styles.getPropertyValue("--color-destructive").trim() || "#c45c5c";
    const clipA = styles.getPropertyValue("--color-clip-a").trim() || "#182029";
    const clipB = styles.getPropertyValue("--color-clip-b").trim() || "#1c2732";
    const selected = styles.getPropertyValue("--color-clip-selected").trim() || "#2a4450";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, TRACK_H);

    const startMs = ((scroll - TRACK_PAD) / props.zoom) * 1000;
    const endMs = ((scroll - TRACK_PAD + viewW) / props.zoom) * 1000;
    for (const clip of liveClips) {
      if (clip.endMs < startMs || clip.startMs > endMs) continue;
      const x = TRACK_PAD + (clip.startMs / 1000) * props.zoom - scroll;
      const w = Math.max(1, (clip.durationMs / 1000) * props.zoom);
      ctx.fillStyle =
        props.unresolvedIndexes?.has(clip.index)
          ? warn
          : clip.index === selectedClipIndex
            ? selected
            : clip.index % 2
              ? clipB
              : clipA;
      if (props.unresolvedIndexes?.has(clip.index)) {
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x, 0, w, TRACK_H);
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.strokeStyle = warn;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x + 1, 1, Math.max(0, w - 2), TRACK_H - 2);
        ctx.restore();
      } else {
        ctx.fillRect(x, 0, w, TRACK_H);
      }
    }

    if (props.kind === "video" && props.sessionId) {
      const tileMs = Math.max(250, (TILE / props.zoom) * 1000);
      const first = Math.floor(startMs / tileMs);
      const last = Math.ceil(endMs / tileMs);
      for (let i = first; i <= last; i += 1) {
        const t = Math.max(0, Math.round(i * tileMs));
        if (t >= props.durationMs) continue;
        const x = TRACK_PAD + (t / 1000) * props.zoom - scroll;
        const cached = thumbsRef.current.get(t);
        if (cached && cached !== "loading" && cached.complete) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, 4, TILE - 2, TRACK_H - 8);
          ctx.clip();
          ctx.drawImage(cached, x, 4, TILE - 2, TRACK_H - 8);
          ctx.restore();
        } else if (!cached) {
          queueServerThumb(t, props.sessionId, thumbsRef.current, () => setThumbTick((n) => n + 1));
        }
      }
    }

    if (props.peaks && props.peaks.length > 1) {
      const pps = 20;
      const i0 = Math.max(0, Math.floor((startMs / 1000) * pps) - 2);
      const i1 = Math.min(Math.floor(props.peaks.length / 2), Math.ceil((endMs / 1000) * pps) + 2);
      const mid = TRACK_H / 2;
      const barW = Math.max(1.2, props.zoom / pps - 0.35);
      ctx.fillStyle = marker;
      for (let i = i0; i < i1; i += 1) {
        const t = (i / pps) * 1000;
        const x = TRACK_PAD + (t / 1000) * props.zoom - scroll;
        const amp = Math.max(props.peaks[i * 2] ?? 0, props.peaks[i * 2 + 1] ?? 0) / 255;
        const h = Math.max(2, amp * (TRACK_H * 0.4));
        ctx.globalAlpha = 0.9;
        ctx.fillRect(x, mid - h, barW, h * 2);
      }
      ctx.globalAlpha = 1;
    }
  }, [liveClips, selectedClipIndex, props.peaks, props.zoom, scroll, viewW, props.durationMs, props.kind, props.sessionId, props.unresolvedIndexes]);

  const ticks = useMemo(() => {
    const step = niceStep(props.zoom);
    const out: number[] = [];
    for (let t = 0; t <= props.durationMs; t += step) out.push(t);
    return out;
  }, [props.durationMs, props.zoom]);

  function seekFromEvent(e: ReactPointerEvent | React.MouseEvent) {
    const ms = timeFromX(e.clientX);
    const clip = props.clips.find((c) => ms >= c.startMs && ms < c.endMs) ?? props.clips.at(-1);
    if (clip) props.onSelectClip(clip.id);
    props.onSeek(ms);
  }

  function startMarkerDrag(e: ReactPointerEvent, marker: SplitMarker) {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    props.onSelectMarker(marker.id);
    props.onSeek(marker.timeMs);
    setDrag({ id: marker.id, ms: marker.timeMs, valid: true, markers: props.markers });
  }

  function onMarkerMove(e: ReactPointerEvent) {
    if (!drag) return;
    const ms = timeFromX(e.clientX);
    const check = tryMoveMarker(drag.id, ms, props.markers, props.durationMs);
    setDrag({
      id: drag.id,
      ms,
      valid: check.ok,
      markers: check.ok ? check.markers : null,
    });
    props.onSeek(ms);
  }

  function endMarkerDrag(e: ReactPointerEvent) {
    if (!drag) return;
    props.onMoveMarker(drag.id, timeFromX(e.clientX));
    setDrag(null);
  }

  return (
    <div className="border-border bg-card flex min-h-0 flex-col border-t">
      <div className="flex items-center gap-3 px-3 py-2">
        <div className="flex items-center gap-1">
          <Button size="icon" variant="outline" aria-label="Zoom out" onClick={() => props.onZoom(props.zoom / 1.25)}>
            <Minus className="size-5" />
          </Button>
          <span className="text-muted-foreground w-20 text-center font-mono text-sm tabular-nums">
            {Math.round(props.zoom)} px/s
          </span>
          <Button size="icon" variant="outline" aria-label="Zoom in" onClick={() => props.onZoom(props.zoom * 1.25)}>
            <Plus className="size-5" />
          </Button>
        </div>
        <p className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
          {props.hint ??
            "Ruler moves playhead. Waveform left-click adds a cut, right-click deletes a marker."}
        </p>
      </div>
      <div className="flex min-h-0">
        <div className="border-border bg-muted/40 flex w-[8.75rem] shrink-0 flex-col justify-center gap-2 border-r px-2 py-3">
          <Button size="sm" className="w-full" onClick={props.onAddSplitAtPlayhead}>
            <Plus className="size-3.5" />
            Add split
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            disabled={!props.canDeleteSplit}
            onClick={props.onRequestDeleteSplit}
          >
            <Trash2 className="size-3.5" />
            Delete split
          </Button>
          <p className="text-muted-foreground text-[10px] leading-snug">
            Waveform: left-click adds a cut. Right-click deletes it.
          </p>
        </div>
      <div
        ref={scroller}
        className="relative overflow-x-auto overflow-y-hidden"
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            props.onZoom(props.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
          }
        }}
      >
        <div
          className="relative"
          style={{ width, height: RULER_H + CLIP_H + TRACK_H }}
          onPointerMove={(e) => {
            const ms = timeFromX(e.clientX);
            setHoverMs(ms);
            if (pointerOrigin.current && Math.abs(e.clientX - pointerOrigin.current.x) > 5) {
              pointerOrigin.current.dragged = true;
            }
            if (scrubbing && !drag) seekFromEvent(e);
          }}
          onPointerLeave={() => {
            if (!scrubbing) setHoverMs(null);
          }}
        >
          <div
            className="absolute top-0 left-0 z-10 cursor-ew-resize"
            style={{ width, height: RULER_H + CLIP_H }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              pointerOrigin.current = { x: e.clientX, dragged: false };
              setScrubbing(true);
              seekFromEvent(e);
            }}
            onPointerMove={(e) => {
              if (!scrubbing) return;
              seekFromEvent(e);
            }}
            onPointerUp={() => {
              pointerOrigin.current = null;
              setScrubbing(false);
            }}
            onPointerCancel={() => {
              pointerOrigin.current = null;
              setScrubbing(false);
            }}
          />
          <div
            className="absolute left-0 z-10"
            style={{ top: RULER_H + CLIP_H, width, height: TRACK_H }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              if ((e.target as HTMLElement).dataset.marker) return;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              pointerOrigin.current = { x: e.clientX, dragged: false };
            }}
            onPointerMove={(e) => {
              if (pointerOrigin.current && Math.abs(e.clientX - pointerOrigin.current.x) > 5) {
                pointerOrigin.current.dragged = true;
              }
            }}
            onContextMenu={(e) => e.preventDefault()}
            onPointerUp={(e) => {
              const origin = pointerOrigin.current;
              pointerOrigin.current = null;
              if (e.button !== 0 || drag || !origin || origin.dragged) return;
              if ((e.target as HTMLElement).dataset.marker) return;
              props.onAddMarker(timeFromX(e.clientX));
            }}
            onPointerCancel={() => {
              pointerOrigin.current = null;
            }}
          />
          <div className="border-border bg-muted/50 text-muted-foreground relative border-b font-mono text-[10px]" style={{ height: RULER_H }}>
            {ticks
              .filter((t) => t > 0 && t < props.durationMs)
              .map((t) => (
              <span
                key={t}
                className="absolute top-1.5 tabular-nums"
                style={{ left: TRACK_PAD + (t / 1000) * props.zoom + 4 }}
              >
                {formatTimecode(t)}
              </span>
            ))}
          </div>
          <div className="relative" style={{ height: CLIP_H }}>
            {liveClips.map((clip) => {
              const left = TRACK_PAD + (clip.startMs / 1000) * props.zoom;
              const w = Math.max(4, (clip.durationMs / 1000) * props.zoom - 1);
              const selected = clip.index === selectedClipIndex;
              const unresolved = props.unresolvedIndexes?.has(clip.index) ?? false;
              return (
                <button
                  key={clip.id}
                  type="button"
                  tabIndex={-1}
                  className={cn(
                    "pointer-events-none absolute top-1 h-6 overflow-hidden rounded-sm px-2 text-left text-[11px] font-medium",
                    unresolved
                      ? "bg-destructive text-destructive-foreground"
                      : selected
                        ? "bg-clip-selected text-foreground"
                        : clip.index % 2
                          ? "bg-clip-b text-foreground"
                          : "bg-clip-a text-foreground",
                  )}
                  style={{ left, width: w }}
                >
                  <span className="block truncate">
                    {unresolved
                      ? w > 90
                        ? `Add split · ${formatDurationSeconds(clip.durationMs)}`
                        : "Add split"
                      : `${clip.index + 1}${w > 70 ? ` · ${formatDurationSeconds(clip.durationMs)}` : ""}`}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative" style={{ height: TRACK_H }}>
            <canvas
              ref={canvasRef}
              className="pointer-events-none absolute top-0 z-0 block"
              style={{ left: scroll }}
            />
          </div>
          {liveMarkers.map((marker) => {
            const locked = isLockedMarker(marker);
            const active = Boolean(drag && drag.id === marker.id);
            const ms = active && drag && !drag.valid ? drag.ms : marker.timeMs;
            const valid = active && drag ? drag.valid : true;
            const label =
              marker.kind === "start"
                ? "Start"
                : marker.kind === "end"
                  ? "End"
                  : formatTimecode(ms);
            return (
              <button
                key={marker.id}
                type="button"
                data-marker="true"
                aria-label={
                  locked
                    ? `${marker.kind === "start" ? "Start" : "End"} of file ${formatTimecode(ms)}`
                    : `Marker ${formatTimecode(ms)}`
                }
                className={cn(
                  "absolute z-30 flex w-8 -translate-x-1/2 flex-col items-center",
                  locked ? "cursor-default" : "cursor-ew-resize",
                  props.selectedMarkerId === marker.id && "z-40",
                )}
                style={{
                  left: TRACK_PAD + (ms / 1000) * props.zoom,
                  top: RULER_H + CLIP_H,
                  height: TRACK_H,
                }}
                onPointerDown={(e) => {
                  if (e.button !== 0) {
                    e.stopPropagation();
                    return;
                  }
                  if (locked) {
                    e.stopPropagation();
                    props.onSelectMarker(marker.id);
                    return;
                  }
                  startMarkerDrag(e, marker);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (locked) return;
                  props.onDeleteMarker(marker.id);
                }}
                onPointerMove={locked ? undefined : onMarkerMove}
                onPointerUp={locked ? undefined : endMarkerDrag}
                onPointerCancel={locked ? undefined : () => setDrag(null)}
              >
                <span
                  className={cn(
                    "mt-0.5 size-2",
                    locked ? "rounded-[1px]" : "rotate-45",
                    valid ? "bg-marker" : "bg-destructive",
                    locked && "opacity-80",
                  )}
                />
                <span className={cn("w-px flex-1", valid ? "bg-marker" : "bg-destructive")} />
                {locked ? (
                  <span
                    className={cn(
                      "bg-popover text-popover-foreground border-border absolute -top-5 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                      marker.kind === "start" && "left-0",
                      marker.kind === "end" && "right-0 left-auto",
                    )}
                  >
                    {label}
                  </span>
                ) : active ? (
                  <span className="bg-popover text-popover-foreground border-border absolute top-12 whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
                    {formatTimecode(ms)}
                  </span>
                ) : null}
              </button>
            );
          })}
          {liveMarkers.map((marker) => {
            const ms =
              drag && drag.id === marker.id && !drag.valid ? drag.ms : marker.timeMs;
            return (
              <div
                key={`${marker.id}-line`}
                className="pointer-events-none absolute top-0 z-20 h-full w-px -translate-x-1/2"
                style={{
                  left: TRACK_PAD + (ms / 1000) * props.zoom,
                  background: "var(--color-marker)",
                  opacity: 0.55,
                }}
              />
            );
          })}
          <div
            className="pointer-events-none absolute top-0 z-20 h-full -translate-x-1/2"
            style={{ left: TRACK_PAD + (props.playheadMs / 1000) * props.zoom }}
          >
            <div className="bg-playhead mx-auto size-2.5 rotate-45" />
            <div className="bg-playhead mx-auto h-[calc(100%-10px)] w-0.5" />
          </div>
        </div>
      </div>
      </div>
      <p className="text-muted-foreground h-6 px-3 py-1 font-mono text-[10px] tabular-nums">
        {hoverMs != null ? formatTimecode(hoverMs) : "\u00a0"}
      </p>
    </div>
  );
}

function niceStep(pxPerSecond: number): number {
  const seconds = 110 / pxPerSecond;
  const steps = [0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
  const found = steps.find((s) => s >= seconds) ?? 600;
  return found * 1000;
}

let thumbInFlight = 0;
const thumbQueue: Array<() => void> = [];
const THUMB_LIMIT = 4;

function queueServerThumb(
  timeMs: number,
  sessionId: string,
  cache: Map<number, HTMLImageElement | "loading">,
  onReady: () => void,
) {
  cache.set(timeMs, "loading");
  const job = () => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      cache.set(timeMs, img);
      onReady();
      thumbInFlight -= 1;
      const next = thumbQueue.shift();
      if (next) {
        thumbInFlight += 1;
        next();
      }
    };
    img.onerror = () => {
      cache.delete(timeMs);
      thumbInFlight -= 1;
      const next = thumbQueue.shift();
      if (next) {
        thumbInFlight += 1;
        next();
      }
    };
    img.src = `/api/media/${sessionId}/thumbnail?t=${Math.round(timeMs)}`;
  };
  if (thumbInFlight >= THUMB_LIMIT) {
    if (thumbQueue.length < 40) thumbQueue.push(job);
    else cache.delete(timeMs);
  } else {
    thumbInFlight += 1;
    job();
  }
}
