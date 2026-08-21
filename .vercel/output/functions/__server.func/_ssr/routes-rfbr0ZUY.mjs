import { i as __toESM } from "../_runtime.mjs";
import { a as formatTimecode, c as markersFromClips, f as tryAddMarker, i as formatDurationSeconds, l as nudgeMarker, m as tryMoveMarker, n as buildLayout, o as isValidMarkerTime, p as tryDeleteMarker, r as clipAtTime, t as AUTO_DURATIONS_MS } from "./split-engine-BHWan3Cs.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { _ as Slot, a as Overlay2, c as Title2, i as Description2, n as Cancel, o as Portal2, r as Content2, s as Root2, t as Action, x as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as ArrowLeft, _ as CircleHelp, a as SkipForward, b as Check, c as Repeat, d as Pause, f as Minus, g as Download, h as FileAudio, l as Plus, m as FileVideo, n as Upload, o as SkipBack, p as Image$1, r as Undo2, s as Scissors, t as VolumeX, u as Play, v as ChevronRight, x as Captions, y as ChevronLeft } from "../_libs/lucide-react.mjs";
import { n as CheckboxIndicator, t as Checkbox$1 } from "../_libs/@radix-ui/react-checkbox+[...].mjs";
import { t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { a as cn, i as TooltipTrigger, n as Tooltip, r as TooltipContent } from "./router-DxUKC4LC.mjs";
import { n as Root, t as Indicator } from "../_libs/radix-ui__react-progress.mjs";
import { t as create } from "../_libs/zustand.mjs";
import { a as Viewport, i as ScrollAreaThumb, n as Root$1, r as ScrollAreaScrollbar, t as Corner } from "../_libs/radix-ui__react-scroll-area.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-rfbr0ZUY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var buttonVariants = cva("inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,background-color,opacity,transform] duration-150 ease-out disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 active:scale-[0.98]", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground hover:opacity-90",
			secondary: "bg-secondary text-secondary-foreground hover:bg-accent",
			outline: "border border-border bg-transparent hover:bg-accent",
			ghost: "hover:bg-accent hover:text-accent-foreground",
			destructive: "bg-destructive text-destructive-foreground hover:opacity-90"
		},
		size: {
			default: "h-10 px-4",
			sm: "h-8 rounded-md px-3 text-xs",
			lg: "h-11 rounded-md px-5",
			icon: "size-10",
			"icon-sm": "size-8"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = import_react.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		className: cn(buttonVariants({
			variant,
			size,
			className
		})),
		ref,
		...props
	});
});
Button.displayName = "Button";
var Progress = import_react.forwardRef(({ className, value, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Root, {
	ref,
	className: cn("bg-muted relative h-1.5 w-full overflow-hidden rounded-full", className),
	...props,
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Indicator, {
		className: "bg-primary h-full w-full flex-1 transition-transform duration-200",
		style: { transform: `translateX(-${100 - (value ?? 0)}%)` }
	})
}));
Progress.displayName = Root.displayName;
var AlertDialog = Root2;
var AlertDialogPortal = Portal2;
var AlertDialogOverlay = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Overlay2, {
	className: cn("data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-background/70", className),
	...props,
	ref
}));
AlertDialogOverlay.displayName = Overlay2.displayName;
var AlertDialogContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogOverlay, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Content2, {
	ref,
	className: cn("bg-card text-card-foreground border-border fixed top-1/2 left-1/2 z-50 w-[min(92vw,420px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-panel", className),
	...props
})] }));
AlertDialogContent.displayName = Content2.displayName;
var AlertDialogHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col gap-2", className),
	...props
});
var AlertDialogFooter = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("mt-5 flex justify-end gap-2", className),
	...props
});
var AlertDialogTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Title2, {
	ref,
	className: cn("text-base font-semibold", className),
	...props
}));
AlertDialogTitle.displayName = Title2.displayName;
var AlertDialogDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Description2, {
	ref,
	className: cn("text-muted-foreground text-sm leading-relaxed", className),
	...props
}));
AlertDialogDescription.displayName = Description2.displayName;
var AlertDialogAction = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Action, {
	ref,
	className: cn(buttonVariants(), className),
	...props
}));
AlertDialogAction.displayName = Action.displayName;
var AlertDialogCancel = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cancel, {
	ref,
	className: cn(buttonVariants({ variant: "outline" }), className),
	...props
}));
AlertDialogCancel.displayName = Cancel.displayName;
var badgeVariants = cva("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide", {
	variants: { variant: {
		default: "border-transparent bg-secondary text-secondary-foreground",
		outline: "border-border text-muted-foreground",
		marker: "border-transparent bg-marker/15 text-marker"
	} },
	defaultVariants: { variant: "default" }
});
function Badge({ className, variant, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn(badgeVariants({ variant }), className),
		...props
	});
}
var TILE = 96;
var TRACK_H = 88;
var RULER_H = 26;
var CLIP_H = 30;
function EditorTimeline(props) {
	const scroller = (0, import_react.useRef)(null);
	const canvasRef = (0, import_react.useRef)(null);
	const thumbsRef = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const [, setThumbTick] = (0, import_react.useState)(0);
	const [scroll, setScroll] = (0, import_react.useState)(0);
	const [viewW, setViewW] = (0, import_react.useState)(800);
	const [drag, setDrag] = (0, import_react.useState)(null);
	const [hoverMs, setHoverMs] = (0, import_react.useState)(null);
	const width = Math.max(viewW, props.durationMs / 1e3 * props.zoom);
	const timeFromX = (0, import_react.useCallback)((clientX) => {
		const el = scroller.current;
		if (!el) return 0;
		const x = clientX - el.getBoundingClientRect().left + el.scrollLeft;
		return Math.round(Math.max(0, Math.min(props.durationMs, x / props.zoom * 1e3)));
	}, [props.durationMs, props.zoom]);
	(0, import_react.useEffect)(() => {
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
	(0, import_react.useEffect)(() => {
		const el = scroller.current;
		if (!el) return;
		const playX = props.playheadMs / 1e3 * props.zoom;
		const left = el.scrollLeft;
		const right = left + el.clientWidth;
		if (playX < left + 64 || playX > right - 64) el.scrollLeft = Math.max(0, playX - el.clientWidth * .4);
	}, [props.playheadMs, props.zoom]);
	(0, import_react.useEffect)(() => {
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
		const clipA = styles.getPropertyValue("--color-clip-a").trim() || "#182029";
		const clipB = styles.getPropertyValue("--color-clip-b").trim() || "#1c2732";
		const selected = styles.getPropertyValue("--color-clip-selected").trim() || "#2a4450";
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, viewW, TRACK_H);
		const startMs = scroll / props.zoom * 1e3;
		const endMs = (scroll + viewW) / props.zoom * 1e3;
		for (const clip of props.clips) {
			if (clip.endMs < startMs || clip.startMs > endMs) continue;
			const x = clip.startMs / 1e3 * props.zoom - scroll;
			const w = Math.max(1, clip.durationMs / 1e3 * props.zoom);
			ctx.fillStyle = clip.id === props.selectedClipId ? selected : clip.index % 2 ? clipB : clipA;
			ctx.fillRect(x, 0, w, TRACK_H);
		}
		if (props.kind === "video" && props.localUrl) {
			const tileMs = Math.max(200, TILE / props.zoom * 1e3);
			const first = Math.floor(startMs / tileMs);
			const last = Math.ceil(endMs / tileMs);
			for (let i = first; i <= last; i += 1) {
				const t = Math.max(0, Math.round(i * tileMs));
				if (t >= props.durationMs) continue;
				const x = t / 1e3 * props.zoom - scroll;
				const cached = thumbsRef.current.get(t);
				if (cached && cached !== "loading" && cached.complete) {
					ctx.save();
					ctx.beginPath();
					ctx.rect(x, 4, 94, 80);
					ctx.clip();
					ctx.drawImage(cached, x, 4, 94, 80);
					ctx.restore();
				} else if (!cached) queueClientThumb(t, props.localUrl, thumbsRef.current, () => setThumbTick((n) => n + 1));
			}
		}
		if (props.peaks && props.peaks.length > 1) {
			const pps = 20;
			const i0 = Math.max(0, Math.floor(startMs / 1e3 * pps) - 2);
			const i1 = Math.min(Math.floor(props.peaks.length / 2), Math.ceil(endMs / 1e3 * pps) + 2);
			const mid = TRACK_H / 2;
			const barW = Math.max(1.2, props.zoom / pps - .35);
			ctx.fillStyle = marker;
			for (let i = i0; i < i1; i += 1) {
				const x = i / pps * 1e3 / 1e3 * props.zoom - scroll;
				const amp = Math.max(props.peaks[i * 2] ?? 0, props.peaks[i * 2 + 1] ?? 0) / 255;
				const h = Math.max(2, amp * (TRACK_H * .4));
				ctx.globalAlpha = .9;
				ctx.fillRect(x, mid - h, barW, h * 2);
			}
			ctx.globalAlpha = 1;
		}
	}, [
		props.clips,
		props.peaks,
		props.selectedClipId,
		props.zoom,
		scroll,
		viewW,
		props.durationMs,
		props.kind,
		props.localUrl
	]);
	const ticks = (0, import_react.useMemo)(() => {
		const step = niceStep(props.zoom);
		const out = [];
		for (let t = 0; t <= props.durationMs; t += step) out.push(t);
		return out;
	}, [props.durationMs, props.zoom]);
	function seekFromEvent(e) {
		const ms = timeFromX(e.clientX);
		const clip = props.clips.find((c) => ms >= c.startMs && ms < c.endMs) ?? props.clips.at(-1);
		if (clip) props.onSelectClip(clip.id);
		props.onSeek(ms);
	}
	function startMarkerDrag(e, marker) {
		e.stopPropagation();
		e.preventDefault();
		e.currentTarget.setPointerCapture(e.pointerId);
		props.onSelectMarker(marker.id);
		setDrag({
			id: marker.id,
			ms: marker.timeMs,
			valid: true
		});
	}
	function onMarkerMove(e) {
		if (!drag) return;
		const ms = timeFromX(e.clientX);
		const check = isValidMarkerTime(ms, props.markers, props.durationMs, drag.id);
		setDrag({
			id: drag.id,
			ms,
			valid: check.ok
		});
	}
	function endMarkerDrag(e) {
		if (!drag) return;
		props.onMoveMarker(drag.id, timeFromX(e.clientX));
		setDrag(null);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "border-border bg-card flex min-h-0 flex-col border-t",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 px-3 py-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground min-w-0 truncate text-xs",
					children: props.hint ?? (props.mode === "auto" ? "Automatic boundaries. Switch to Manual to drag markers." : "Double-click the timeline to add a marker. Drag a marker to refine.")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "icon-sm",
							variant: "ghost",
							"aria-label": "Zoom out",
							onClick: () => props.onZoom(props.zoom / 1.25),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, {})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted-foreground w-16 text-center font-mono text-[11px] tabular-nums",
							children: [Math.round(props.zoom), " px/s"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "icon-sm",
							variant: "ghost",
							"aria-label": "Zoom in",
							onClick: () => props.onZoom(props.zoom * 1.25),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				ref: scroller,
				className: "relative overflow-x-auto overflow-y-hidden",
				onWheel: (e) => {
					if (e.ctrlKey || e.metaKey) {
						e.preventDefault();
						props.onZoom(props.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
					}
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					style: {
						width,
						height: 144
					},
					onPointerDown: (e) => {
						if (e.target.dataset.marker) return;
						seekFromEvent(e);
					},
					onDoubleClick: (e) => props.onAddMarker(timeFromX(e.clientX)),
					onPointerMove: (e) => setHoverMs(timeFromX(e.clientX)),
					onPointerLeave: () => setHoverMs(null),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "border-border text-muted-foreground relative border-b font-mono text-[10px]",
							style: { height: RULER_H },
							children: ticks.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute top-1.5 tabular-nums",
								style: { left: t / 1e3 * props.zoom + 4 },
								children: formatTimecode(t)
							}, t))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative",
							style: { height: CLIP_H },
							children: props.clips.map((clip) => {
								const left = clip.startMs / 1e3 * props.zoom;
								const w = Math.max(4, clip.durationMs / 1e3 * props.zoom - 1);
								const selected = clip.id === props.selectedClipId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: (e) => {
										e.stopPropagation();
										props.onSelectClip(clip.id);
										props.onSeek(clip.startMs);
									},
									className: cn("absolute top-1 h-6 overflow-hidden rounded-sm px-2 text-left text-[11px] font-medium", selected ? "bg-clip-selected text-foreground" : clip.index % 2 ? "bg-clip-b" : "bg-clip-a"),
									style: {
										left,
										width: w
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "block truncate",
										children: [clip.index + 1, w > 70 ? ` · ${formatDurationSeconds(clip.durationMs)}` : ""]
									})
								}, clip.id);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative",
							style: { height: TRACK_H },
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
								ref: canvasRef,
								className: "pointer-events-none absolute top-0 z-0 block",
								style: { left: scroll }
							})
						}),
						props.markers.map((marker) => {
							const active = drag?.id === marker.id;
							const ms = active ? drag.ms : marker.timeMs;
							const valid = active ? drag.valid : true;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-marker": "true",
								"aria-label": `Marker ${formatTimecode(ms)}`,
								className: "absolute top-6 z-20 flex h-[calc(100%-24px)] w-4 -translate-x-1/2 cursor-ew-resize flex-col items-center",
								style: { left: ms / 1e3 * props.zoom },
								onPointerDown: (e) => startMarkerDrag(e, marker),
								onPointerMove: onMarkerMove,
								onPointerUp: endMarkerDrag,
								onPointerCancel: () => setDrag(null),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("mt-0.5 size-2 rotate-45", valid ? "bg-marker" : "bg-destructive") }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: cn("w-px flex-1", valid ? "bg-marker" : "bg-destructive") }),
									active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "bg-popover text-popover-foreground border-border absolute top-12 rounded-md border px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
										children: formatTimecode(ms)
									}) : null
								]
							}, marker.id);
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pointer-events-none absolute top-0 z-40 h-full -translate-x-1/2",
							style: { left: props.playheadMs / 1e3 * props.zoom },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bg-playhead mx-auto size-2 rotate-45" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bg-playhead mx-auto h-[calc(100%-8px)] w-px" })]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted-foreground h-6 px-3 py-1 font-mono text-[10px] tabular-nums",
				children: hoverMs != null ? formatTimecode(hoverMs) : "\xA0"
			})
		]
	});
}
function niceStep(pxPerSecond) {
	const seconds = 110 / pxPerSecond;
	return ([
		.2,
		.5,
		1,
		2,
		5,
		10,
		15,
		30,
		60,
		120,
		300,
		600
	].find((s) => s >= seconds) ?? 600) * 1e3;
}
var captureVideo = null;
var captureBusy = false;
var captureQueue = [];
function getCaptureVideo() {
	if (!captureVideo) {
		captureVideo = document.createElement("video");
		captureVideo.muted = true;
		captureVideo.playsInline = true;
		captureVideo.preload = "auto";
	}
	return captureVideo;
}
function queueClientThumb(timeMs, src, cache, onReady) {
	cache.set(timeMs, "loading");
	const job = () => {
		const video = getCaptureVideo();
		if (video.src !== src) video.src = src;
		const onSeeked = () => {
			video.removeEventListener("seeked", onSeeked);
			try {
				const c = document.createElement("canvas");
				c.width = 192;
				c.height = 108;
				const ctx = c.getContext("2d");
				if (ctx) {
					ctx.drawImage(video, 0, 0, 192, 108);
					const img = new Image();
					img.src = c.toDataURL("image/jpeg", .62);
					img.onload = () => {
						cache.set(timeMs, img);
						onReady();
					};
				}
			} catch {
				cache.delete(timeMs);
			}
			captureBusy = false;
			const next = captureQueue.shift();
			if (next) {
				captureBusy = true;
				next();
			}
		};
		video.addEventListener("seeked", onSeeked);
		const t = Math.min((video.duration || timeMs / 1e3) - .04, timeMs / 1e3);
		try {
			video.currentTime = Math.max(0, t);
		} catch {
			video.removeEventListener("seeked", onSeeked);
			cache.delete(timeMs);
			captureBusy = false;
		}
	};
	if (captureBusy) {
		if (captureQueue.length < 24) captureQueue.push(job);
		else cache.delete(timeMs);
	} else {
		captureBusy = true;
		job();
	}
}
function PlayerStage({ asset, localUrl, playheadMs, isPlaying, looping, selected, clips, onPlayhead, onPlaying, onTogglePlay, onLoop, onPrev, onNext, onJumpStart, onJumpEnd }) {
	const mediaRef = (0, import_react.useRef)(null);
	const fromMedia = (0, import_react.useRef)(false);
	const kind = asset.metadata.kind;
	(0, import_react.useEffect)(() => {
		const el = mediaRef.current;
		if (!el) return;
		if (fromMedia.current) {
			fromMedia.current = false;
			return;
		}
		const target = playheadMs / 1e3;
		if (Math.abs(el.currentTime - target) > .05) try {
			el.currentTime = target;
		} catch {}
	}, [playheadMs]);
	(0, import_react.useEffect)(() => {
		const el = mediaRef.current;
		if (!el) return;
		if (isPlaying) el.play().catch(() => onPlaying(false));
		else el.pause();
	}, [isPlaying, onPlaying]);
	function onTime() {
		const el = mediaRef.current;
		if (!el) return;
		let t = el.currentTime * 1e3;
		if (looping && selected) {
			if (t >= selected.endMs - 8) {
				el.currentTime = selected.startMs / 1e3;
				t = selected.startMs;
			} else if (t < selected.startMs - 40) {
				el.currentTime = selected.startMs / 1e3;
				t = selected.startMs;
			}
		}
		onPlayhead(t);
		fromMedia.current = true;
	}
	const src = localUrl ?? "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 flex-1 flex-col",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "bg-background relative flex min-h-0 flex-1 items-center justify-center p-3 md:p-5",
			children: kind === "video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
				ref: (n) => {
					mediaRef.current = n;
				},
				src,
				className: "max-h-[min(52vh,560px)] w-full rounded-lg object-contain",
				playsInline: true,
				onTimeUpdate: onTime,
				onPlay: () => onPlaying(true),
				onPause: () => onPlaying(false),
				onEnded: () => onPlaying(false)
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-card border-border flex h-[min(42vh,380px)] w-full max-w-3xl flex-col items-center justify-center rounded-xl border",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex size-28 items-center justify-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "border-border absolute inset-0 rounded-full border" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "border-marker/40 absolute inset-3 rounded-full border" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "bg-marker/80 size-3 rounded-full" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-5 text-sm font-medium",
						children: asset.originalName
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-muted-foreground mt-1 font-mono text-xs tabular-nums",
						children: [formatTimecode(asset.metadata.durationMs), " · audio"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("audio", {
						ref: (n) => {
							mediaRef.current = n;
						},
						src,
						className: "sr-only",
						onTimeUpdate: onTime,
						onPlay: () => onPlaying(true),
						onPause: () => onPlaying(false),
						onEnded: () => onPlaying(false)
					})
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "border-border flex flex-wrap items-center justify-between gap-3 border-t px-3 py-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconTip, {
							label: "Previous clip",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "icon-sm",
								variant: "ghost",
								onClick: onPrev,
								"aria-label": "Previous clip",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconTip, {
							label: "Jump to clip start",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "icon-sm",
								variant: "ghost",
								onClick: onJumpStart,
								"aria-label": "Jump to start",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipBack, {})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "icon",
							onClick: onTogglePlay,
							"aria-label": isPlaying ? "Pause" : "Play",
							children: isPlaying ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconTip, {
							label: "Jump to clip end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "icon-sm",
								variant: "ghost",
								onClick: onJumpEnd,
								"aria-label": "Jump to end",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipForward, {})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconTip, {
							label: "Next clip",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "icon-sm",
								variant: "ghost",
								onClick: onNext,
								"aria-label": "Next clip",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconTip, {
							label: "Loop selected clip",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "icon-sm",
								variant: looping ? "secondary" : "ghost",
								onClick: onLoop,
								"aria-pressed": looping,
								"aria-label": "Loop selected clip",
								className: cn(looping && "text-marker"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Repeat, {})
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "font-mono text-sm tabular-nums",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTimecode(playheadMs) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted-foreground",
						children: [" / ", formatTimecode(asset.metadata.durationMs)]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground text-xs",
					children: selected ? `Clip ${selected.index + 1} of ${clips.length} · ${formatTimecode(selected.startMs)}–${formatTimecode(selected.endMs)}` : `${clips.length} clips`
				})
			]
		})]
	});
}
function IconTip({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Tooltip, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipTrigger, {
		asChild: true,
		children
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TooltipContent, { children: label })] });
}
var objectUrl = null;
function setHeldFile(file) {
	if (objectUrl) {
		URL.revokeObjectURL(objectUrl);
		objectUrl = null;
	}
	if (file) objectUrl = URL.createObjectURL(file);
	return objectUrl;
}
var initial = {
	phase: "idle",
	sessionId: null,
	asset: null,
	localUrl: null,
	mode: "auto",
	autoDurationMs: 5e3,
	markers: [],
	selectedClipId: null,
	selectedMarkerId: null,
	playheadMs: 0,
	looping: false,
	isPlaying: false,
	zoom: 48,
	cutMode: "accurate",
	uploadProgress: 0,
	uploadMessage: "",
	job: null,
	clipsOut: [],
	images: [],
	transcripts: [],
	selectedResultIds: [],
	markerHint: null,
	transcriptionAvailable: false,
	peaks: null,
	error: null,
	playingResultId: null
};
var useEditorStore = create((set, get) => ({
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
			uploadProgress: 0
		});
	},
	setUploadProgress: (ratio, message) => set({
		uploadProgress: ratio,
		uploadMessage: message
	}),
	finishImport: ({ sessionId, asset, transcriptionAvailable, peaks }) => {
		const auto = get().autoDurationMs;
		const layout = buildLayout({
			durationMs: asset.metadata.durationMs,
			mode: "auto",
			autoDurationMs: auto,
			markers: []
		});
		set({
			phase: "editing",
			sessionId,
			asset,
			transcriptionAvailable,
			peaks,
			markers: markersFromClips(layout.clips),
			playheadMs: 0,
			selectedClipId: layout.clips[0]?.id ?? null,
			error: null,
			uploadProgress: 1,
			uploadMessage: "Ready."
		});
	},
	fail: (message) => set({
		error: message,
		phase: get().asset ? "editing" : "idle"
	}),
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
				markers: []
			});
			set({
				mode,
				markers: markersFromClips(layout.clips),
				selectedMarkerId: null,
				markerHint: null
			});
		} else set({
			mode,
			markerHint: null,
			markers
		});
	},
	setAutoDuration: (ms) => {
		const { asset, mode } = get();
		if (asset && mode === "auto") {
			const layout = buildLayout({
				durationMs: asset.metadata.durationMs,
				mode: "auto",
				autoDurationMs: ms,
				markers: []
			});
			set({
				autoDurationMs: ms,
				markers: markersFromClips(layout.clips),
				selectedClipId: layout.clips[0]?.id ?? null
			});
		} else set({ autoDurationMs: ms });
	},
	setPlayhead: (ms) => {
		const duration = get().asset?.metadata.durationMs ?? 0;
		set({ playheadMs: Math.max(0, Math.min(duration, Math.round(ms))) });
	},
	setPlaying: (isPlaying) => set({ isPlaying }),
	setLooping: (looping) => set({ looping }),
	setZoom: (zoom) => set({ zoom: Math.max(8, Math.min(240, zoom)) }),
	setCutMode: (cutMode) => set({ cutMode }),
	selectClip: (id) => set({
		selectedClipId: id,
		selectedMarkerId: null
	}),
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
			markers: result.markers
		});
		const clip = clipAtTime(layout.clips, ms);
		set({
			markers: result.markers,
			markerHint: null,
			mode: "manual",
			selectedClipId: clip?.id ?? current.selectedClipId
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
			markers: result.markers
		});
		const clip = clipAtTime(layout.clips, playheadMs) ?? layout.clips[0] ?? null;
		set({
			markers: result.markers,
			markerHint: null,
			mode: "manual",
			selectedClipId: clip?.id ?? null,
			isPlaying: false
		});
		return true;
	},
	deleteMarker: (id) => {
		const { markers, asset, autoDurationMs, playheadMs } = get();
		if (!asset) return false;
		const result = tryDeleteMarker(id, markers, asset.metadata.durationMs);
		if (!result.ok) {
			set({ markerHint: result.reason ?? "Cannot delete marker." });
			return false;
		}
		const layout = buildLayout({
			durationMs: asset.metadata.durationMs,
			mode: "manual",
			autoDurationMs,
			markers: result.markers
		});
		set({
			markers: result.markers,
			selectedMarkerId: null,
			markerHint: null,
			selectedClipId: clipAtTime(layout.clips, playheadMs)?.id ?? layout.clips[0]?.id ?? null
		});
		return true;
	},
	clearMarkers: () => {
		set({
			markers: [],
			selectedMarkerId: null,
			mode: "manual",
			markerHint: "Place markers so every clip is 2.00–10.00 seconds."
		});
	},
	setMarkerHint: (markerHint) => set({ markerHint }),
	setJob: (job) => set({ job }),
	setResults: ({ clips, images, transcripts }) => set({
		clipsOut: clips,
		images,
		transcripts,
		selectedResultIds: clips.map((c) => c.id)
	}),
	toggleResult: (id) => {
		const current = get().selectedResultIds;
		set({ selectedResultIds: current.includes(id) ? current.filter((x) => x !== id) : [...current, id] });
	},
	selectAllResults: () => set({ selectedResultIds: get().clipsOut.map((c) => c.id) }),
	clearResultSelection: () => set({ selectedResultIds: [] }),
	setPlayingResult: (playingResultId) => set({ playingResultId })
}));
var ACCEPT = ".mp4,.mov,.mkv,.webm,.avi,.m4v,.mpeg,.mpg,.mp3,.wav,.m4a,.aac,.flac,.ogg,.opus,.wma,video/*,audio/*";
function UploadStage({ onPick }) {
	const phase = useEditorStore((s) => s.phase);
	const progress = useEditorStore((s) => s.uploadProgress);
	const message = useEditorStore((s) => s.uploadMessage);
	const error = useEditorStore((s) => s.error);
	const inputRef = (0, import_react.useRef)(null);
	const [over, setOver] = (0, import_react.useState)(false);
	function take(file) {
		if (file) onPick(file);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-10 md:py-16",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-marker font-mono text-[11px] tracking-[0.22em] uppercase",
				children: "Precision splitter"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "mt-3 text-center text-4xl font-semibold tracking-tight text-balance md:text-5xl",
				children: "Splitmark"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-muted-foreground mt-3 max-w-lg text-center text-pretty leading-relaxed",
				children: "Import a video or audio file, mark exact 2–10 second clips on a real timeline, then export numbered files, start frames, and transcripts."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onDragOver: (e) => {
					e.preventDefault();
					setOver(true);
				},
				onDragLeave: () => setOver(false),
				onDrop: (e) => {
					e.preventDefault();
					setOver(false);
					take(e.dataTransfer.files[0]);
				},
				className: cn("border-border bg-card mt-10 w-full rounded-xl border p-8 shadow-panel md:p-12", over && "border-ring bg-accent"),
				children: [phase === "uploading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium",
								children: "Importing media"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono text-xs tabular-nums",
								children: [Math.round(progress * 100), "%"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, { value: progress * 100 }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-muted-foreground text-sm",
							children: message
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-center text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-lg",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-base font-medium",
							children: "Drop a file to begin"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-muted-foreground mt-1 text-sm",
							children: "MP4, MOV, MKV, WebM, AVI, MP3, WAV, FLAC, and other common formats. Large files stream in chunks — the original is never rewritten."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-6 flex flex-wrap items-center justify-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: () => inputRef.current?.click(),
									children: "Choose file"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									onClick: () => void loadSample("video", onPick),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileVideo, { className: "size-4" }), "Sample video"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									onClick: () => void loadSample("audio", onPick),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileAudio, { className: "size-4" }), "Sample audio"]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: inputRef,
							type: "file",
							accept: ACCEPT,
							className: "sr-only",
							onChange: (e) => {
								take(e.target.files?.[0]);
								e.currentTarget.value = "";
							}
						})
					]
				}), error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-destructive mt-4 text-center text-sm",
					role: "alert",
					children: error
				}) : null]
			})
		]
	});
}
async function loadSample(kind, onPick) {
	const path = kind === "video" ? "/samples/sample-video.mp4" : "/samples/sample-audio.mp3";
	const name = kind === "video" ? "sample-video.mp4" : "sample-audio.mp3";
	const type = kind === "video" ? "video/mp4" : "audio/mpeg";
	const res = await fetch(path);
	if (!res.ok) throw new Error("Sample media is missing.");
	const blob = await res.blob();
	onPick(new File([blob], name, { type }));
}
var Checkbox = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox$1, {
	ref,
	className: cn("border-border data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary peer size-4 shrink-0 rounded-sm border shadow-sm focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40", className),
	...props,
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckboxIndicator, {
		className: "flex items-center justify-center text-current",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
			className: "size-3",
			strokeWidth: 3
		})
	})
}));
Checkbox.displayName = Checkbox$1.displayName;
var ScrollArea = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Root$1, {
	ref,
	className: cn("relative overflow-hidden", className),
	...props,
	children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Viewport, {
			className: "h-full w-full rounded-[inherit]",
			children
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollBar, {}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Corner, {})
	]
}));
ScrollArea.displayName = Root$1.displayName;
var ScrollBar = import_react.forwardRef(({ className, orientation = "vertical", ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollAreaScrollbar, {
	ref,
	orientation,
	className: cn("flex touch-none select-none p-px", orientation === "vertical" && "h-full w-2.5 border-l border-l-transparent", orientation === "horizontal" && "h-2.5 flex-col border-t border-t-transparent", className),
	...props,
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollAreaThumb, { className: "bg-border relative flex-1 rounded-full" })
}));
ScrollBar.displayName = ScrollAreaScrollbar.displayName;
var CHUNK = 4194304;
async function parseJson(res) {
	const data = await res.json();
	if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
	return data;
}
async function initUpload(file) {
	return await parseJson(await fetch("/api/media/init", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			filename: file.name,
			size: file.size,
			mimeType: file.type || "application/octet-stream"
		})
	}));
}
async function uploadFile(file, sessionId, onProgress, signal) {
	let offset = 0;
	while (offset < file.size) {
		if (signal?.aborted) throw new Error("Upload cancelled.");
		const end = Math.min(offset + CHUNK, file.size);
		const blob = file.slice(offset, end);
		let attempt = 0;
		while (true) try {
			const res = await fetch(`/api/media/${sessionId}/chunk?offset=${offset}`, {
				method: "PUT",
				body: blob,
				signal
			});
			if (!res.ok) {
				const err = await res.json().catch(() => ({}));
				throw new Error(err.error || `Chunk upload failed (${res.status})`);
			}
			break;
		} catch (error) {
			attempt += 1;
			if (attempt >= 3 || signal?.aborted) throw error;
			await new Promise((r) => setTimeout(r, 400 * attempt));
		}
		offset = end;
		onProgress(offset / file.size);
	}
}
async function completeUpload(sessionId) {
	return parseJson(await fetch(`/api/media/${sessionId}/complete`, { method: "POST" }));
}
async function fetchWaveform(sessionId) {
	const res = await fetch(`/api/media/${sessionId}/waveform`);
	if (!res.ok) return null;
	const buf = await res.arrayBuffer();
	return new Uint8Array(buf);
}
async function startChop(body) {
	return (await parseJson(await fetch("/api/jobs/chop", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body)
	}))).job;
}
async function pollJob(jobId) {
	return parseJson(await fetch(`/api/jobs/${jobId}`));
}
async function cancelJob(jobId) {
	await fetch(`/api/jobs/${jobId}/cancel`, { method: "POST" });
}
async function startNamedJob(kind, body) {
	return (await parseJson(await fetch(`/api/jobs/${kind}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body)
	}))).job;
}
function fileUrl(sessionId, filename) {
	return `/api/files/${sessionId}/${encodeURIComponent(filename)}`;
}
function ResultsStage({ sessionId, clips, images, transcripts, selectedIds, playingId, transcriptionAvailable, onToggle, onSelectAll, onClear, onPlay, onFrames, onMute, onTranscribe, onZip, onDownloadOne }) {
	const selected = (0, import_react.useMemo)(() => clips.filter((c) => selectedIds.includes(c.id)), [clips, selectedIds]);
	const hasVideo = clips.some((c) => c.hasVideo);
	const [openText, setOpenText] = (0, import_react.useState)(null);
	const playing = clips.find((c) => c.id === playingId) ?? null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-h-0 flex-1 flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-border flex flex-wrap items-center gap-2 border-b px-3 py-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "outline",
						onClick: onSelectAll,
						children: "Select all"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						onClick: onClear,
						children: "Clear"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted-foreground font-mono text-xs tabular-nums",
						children: [selected.length, " selected"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ml-auto flex flex-wrap gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								onClick: onZip,
								disabled: selected.length === 0,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-3.5" }), "ZIP selected"]
							}),
							hasVideo ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "secondary",
								onClick: onFrames,
								disabled: selected.length === 0,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image$1, { className: "size-3.5" }), "Start frames"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "secondary",
								onClick: onMute,
								disabled: selected.length === 0,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "size-3.5" }), "Remove audio"]
							})] }) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "secondary",
								onClick: onTranscribe,
								disabled: selected.length === 0 || !transcriptionAvailable,
								title: transcriptionAvailable ? "Transcribe selected clips" : "Transcription is not available in this environment",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Captions, { className: "size-3.5" }), "Transcribe"]
							})
						]
					})
				]
			}),
			playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-background border-border border-b p-3",
				children: playing.hasVideo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
					className: "mx-auto max-h-72 w-full max-w-3xl rounded-lg",
					src: fileUrl(sessionId, playing.filename),
					controls: true,
					autoPlay: true
				}, playing.filename) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("audio", {
					className: "mx-auto block w-full max-w-3xl",
					src: fileUrl(sessionId, playing.filename),
					controls: true,
					autoPlay: true
				}, playing.filename)
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScrollArea, {
				className: "min-h-0 flex-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "divide-border divide-y",
					children: clips.map((clip) => {
						const image = images.find((i) => i.clipId === clip.id);
						const transcript = transcripts.find((t) => t.clipId === clip.id);
						const checked = selectedIds.includes(clip.id);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: cn("flex gap-3 px-3 py-3", checked ? "bg-accent/40" : void 0),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
									checked,
									onCheckedChange: () => onToggle(clip.id),
									"aria-label": `Select clip ${clip.index + 1}`,
									className: "mt-2"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "bg-muted size-16 shrink-0 overflow-hidden rounded-md",
									children: image ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: fileUrl(sessionId, image.filename),
										alt: "",
										className: "size-full object-cover"
									}) : clip.hasVideo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
										src: `${fileUrl(sessionId, clip.filename)}#t=0.05`,
										className: "size-full object-cover",
										muted: true,
										playsInline: true,
										preload: "metadata"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-muted-foreground flex size-full items-center justify-center font-mono text-xs",
										children: String(clip.index + 1).padStart(3, "0")
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-baseline gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-sm font-medium",
												children: ["Clip ", clip.index + 1]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-muted-foreground font-mono text-xs tabular-nums",
												children: clip.filename
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted-foreground mt-1 font-mono text-xs tabular-nums",
											children: [
												formatTimecode(clip.startMs),
												" → ",
												formatTimecode(clip.endMs),
												" ·",
												" ",
												formatDurationSeconds(clip.durationMs),
												" · ",
												formatBytes(clip.sizeBytes)
											]
										}),
										transcript ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											className: "mt-2 line-clamp-2 text-left text-sm leading-relaxed",
											onClick: () => setOpenText(openText === transcript.id ? null : transcript.id),
											children: transcript.text
										}) : null,
										openText === transcript?.id && transcript ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
											className: "bg-muted mt-2 max-h-40 overflow-auto rounded-md p-2 text-xs leading-relaxed whitespace-pre-wrap",
											children: transcript.text
										}) : null
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex shrink-0 flex-col gap-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "icon-sm",
										variant: "ghost",
										"aria-label": playingId === clip.id ? "Hide player" : "Play clip",
										onClick: () => onPlay(playingId === clip.id ? null : clip.id),
										children: playingId === clip.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, {}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "icon-sm",
										variant: "ghost",
										"aria-label": "Download clip",
										onClick: () => onDownloadOne(clip.filename),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {})
									})]
								})
							]
						}, clip.id);
					})
				})
			})
		]
	});
}
function formatBytes(n) {
	if (n < 1024) return `${n} B`;
	if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
	if (n < 1073741824) return `${(n / 1024 / 1024).toFixed(1)} MB`;
	return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
function SplitApp() {
	const store = useEditorStore();
	const [help, setHelp] = (0, import_react.useState)(false);
	const [confirmClear, setConfirmClear] = (0, import_react.useState)(false);
	const [confirmReset, setConfirmReset] = (0, import_react.useState)(false);
	const layout = (0, import_react.useMemo)(() => buildLayout({
		durationMs: store.asset?.metadata.durationMs ?? 0,
		mode: store.mode,
		autoDurationMs: store.autoDurationMs,
		markers: store.markers
	}), [
		store.asset,
		store.mode,
		store.autoDurationMs,
		store.markers
	]);
	const selectedClip = layout.clips.find((c) => c.id === store.selectedClipId) ?? layout.clips[0] ?? null;
	const importFile = (0, import_react.useCallback)(async (file) => {
		store.beginImport(file);
		try {
			store.setUploadProgress(.02, "Starting chunked upload…");
			const { sessionId } = await initUpload(file);
			await uploadFile(file, sessionId, (ratio) => {
				store.setUploadProgress(.05 + ratio * .7, "Uploading media…");
			});
			store.setUploadProgress(.8, "Probing media and building waveform…");
			const { asset, transcription } = await completeUpload(sessionId);
			store.setUploadProgress(.92, "Loading waveform…");
			const peaks = await fetchWaveform(sessionId);
			store.finishImport({
				sessionId,
				asset,
				transcriptionAvailable: transcription.available,
				peaks
			});
		} catch (err) {
			store.fail(err instanceof Error ? err.message : "Import failed.");
			toast.error(err instanceof Error ? err.message : "Import failed.");
		}
	}, [store]);
	const watchJob = (0, import_react.useCallback)(async (jobId, onDone) => {
		store.setPhase("processing");
		const tick = async () => {
			const data = await pollJob(jobId);
			store.setJob(data.job);
			store.setResults({
				clips: data.clips,
				images: data.images,
				transcripts: data.transcripts
			});
			if (data.job.status === "completed") {
				onDone?.(data.job);
				return;
			}
			if (data.job.status === "failed" || data.job.status === "cancelled") {
				if (data.job.status === "failed") toast.error(data.job.error || data.job.message);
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
			toast.error(layout.issues[0]?.message ?? "Fix the timeline before chopping.");
			return;
		}
		try {
			const job = await startChop({
				sessionId: store.sessionId,
				durationMs: store.asset.metadata.durationMs,
				mode: store.mode,
				autoDurationMs: store.autoDurationMs,
				markers: store.markers,
				cutMode: store.cutMode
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
	async function runBulk(kind) {
		if (!store.sessionId) return;
		const selected = store.clipsOut.filter((c) => store.selectedResultIds.includes(c.id));
		if (selected.length === 0) {
			toast.error("Select at least one clip.");
			return;
		}
		try {
			const job = await startNamedJob(kind, kind === "zip" ? {
				sessionId: store.sessionId,
				filenames: collectFilenames(selected, store.images, store.transcripts)
			} : {
				sessionId: store.sessionId,
				clipIds: selected.map((c) => c.id)
			});
			store.setJob(job);
			await watchJob(job.id, (done) => {
				store.setPhase("results");
				if (kind === "zip" && done?.resultIds?.[0] && store.sessionId) downloadUrl(fileUrl(store.sessionId, done.resultIds[0]), done.resultIds[0]);
				else toast.success(done?.message || "Done.");
			});
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Operation failed.");
			store.setPhase("results");
		}
	}
	(0, import_react.useEffect)(() => {
		function onKey(e) {
			const target = e.target;
			if (target && [
				"INPUT",
				"TEXTAREA",
				"SELECT"
			].includes(target.tagName)) return;
			if (store.phase !== "editing" || !store.asset) return;
			const duration = store.asset.metadata.durationMs;
			if (e.key === " " || e.code === "Space") {
				e.preventDefault();
				store.setPlaying(!store.isPlaying);
			} else if (e.key === "l" || e.key === "L") {
				store.setLooping(!store.looping);
				if (selectedClip) store.setPlayhead(selectedClip.startMs);
			} else if (e.key === "m" || e.key === "M") store.addMarkerAt(store.playheadMs);
			else if (e.key === "Delete" || e.key === "Backspace") {
				if (store.selectedMarkerId) store.deleteMarker(store.selectedMarkerId);
			} else if (e.key === "[") stepClip(-1);
			else if (e.key === "]") stepClip(1);
			else if (e.key === "Home") {
				e.preventDefault();
				store.setPlayhead(selectedClip?.startMs ?? 0);
			} else if (e.key === "End") {
				e.preventDefault();
				store.setPlayhead(selectedClip ? selectedClip.endMs - 40 : duration);
			} else if (e.key === "=" || e.key === "+") store.setZoom(store.zoom * 1.2);
			else if (e.key === "-" || e.key === "_") store.setZoom(store.zoom / 1.2);
			else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
				e.preventDefault();
				const dir = e.key === "ArrowLeft" ? -1 : 1;
				const step = e.altKey ? 1 : e.shiftKey ? 100 : 10;
				if (store.selectedMarkerId) {
					const result = nudgeMarker(store.selectedMarkerId, dir * step, store.markers, duration);
					if (result.ok) {
						const marker = result.markers.find((m) => m.id === store.selectedMarkerId);
						if (marker) store.moveMarker(marker.id, marker.timeMs);
					} else store.setMarkerHint(result.reason ?? "Invalid nudge.");
				} else store.setPlayhead(store.playheadMs + dir * step);
			} else if (e.key === "?") setHelp(true);
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});
	function stepClip(delta) {
		if (!selectedClip) return;
		const next = layout.clips.find((c) => c.index === selectedClip.index + delta);
		if (!next) return;
		store.selectClip(next.id);
		store.setPlayhead(next.startMs);
	}
	const jobPct = store.job && store.job.total > 0 ? Math.round(store.job.current / store.job.total * 100) : store.job?.status === "completed" ? 100 : 8;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-background text-foreground flex min-h-dvh flex-col",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "border-border flex h-14 shrink-0 items-center gap-3 border-b px-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "bg-playhead block h-4 w-px" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold tracking-tight",
							children: "Splitmark"
						})]
					}),
					store.asset ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted-foreground hidden min-w-0 truncate text-sm md:block",
						children: store.asset.originalName
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "ml-auto flex items-center gap-2",
						children: [
							store.phase === "editing" || store.phase === "results" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "ghost",
								onClick: () => setConfirmReset(true),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "size-3.5" }), "New file"]
							}) : null,
							store.phase === "results" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								onClick: () => store.setPhase("editing"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), "Timeline"]
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "icon-sm",
								variant: "ghost",
								"aria-label": "Keyboard shortcuts",
								onClick: () => setHelp(true),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleHelp, {})
							})
						]
					})
				]
			}),
			store.phase === "idle" || store.phase === "uploading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UploadStage, { onPick: (file) => void importFile(file) }) : null,
			store.phase === "editing" && store.asset ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-border flex flex-wrap items-center gap-2 border-b px-3 py-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex rounded-md border border-border p-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModeBtn, {
								active: store.mode === "auto",
								onClick: () => store.setMode("auto"),
								children: "Auto"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModeBtn, {
								active: store.mode === "manual",
								onClick: () => store.setMode("manual"),
								children: "Manual"
							})]
						}),
						store.mode === "auto" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1",
							children: AUTO_DURATIONS_MS.map((ms) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => store.setAutoDuration(ms),
								className: cn("h-8 rounded-md px-2.5 font-mono text-xs tabular-nums", store.autoDurationMs === ms ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"),
								children: [ms / 1e3, "s"]
							}, ms))
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							onClick: () => setConfirmClear(true),
							children: "Clear markers"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "text-muted-foreground ml-auto flex items-center gap-2 text-xs",
							children: ["Cut", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								className: "bg-secondary border-border h-8 rounded-md border px-2 text-foreground",
								value: store.cutMode,
								onChange: (e) => store.setCutMode(e.target.value),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "accurate",
									children: "Accurate (re-encode)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "fast-copy",
									children: "Fast stream copy"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							variant: layout.valid ? "marker" : "outline",
							children: layout.valid ? `${layout.clips.length} clips · ready` : layout.issues[0]?.message ?? "Invalid layout"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							disabled: !layout.valid,
							onClick: () => void createClips(),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scissors, { className: "size-3.5" }), "Create clips"]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlayerStage, {
					asset: store.asset,
					localUrl: store.localUrl,
					playheadMs: store.playheadMs,
					isPlaying: store.isPlaying,
					looping: store.looping,
					selected: selectedClip,
					clips: layout.clips,
					onPlayhead: (ms) => store.setPlayhead(ms),
					onPlaying: (p) => store.setPlaying(p),
					onTogglePlay: () => store.setPlaying(!store.isPlaying),
					onLoop: () => {
						const next = !store.looping;
						store.setLooping(next);
						if (next && selectedClip) store.setPlayhead(selectedClip.startMs);
					},
					onPrev: () => stepClip(-1),
					onNext: () => stepClip(1),
					onJumpStart: () => store.setPlayhead(selectedClip?.startMs ?? 0),
					onJumpEnd: () => store.setPlayhead(selectedClip ? Math.max(selectedClip.startMs, selectedClip.endMs - 40) : 0)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditorTimeline, {
					durationMs: store.asset.metadata.durationMs,
					playheadMs: store.playheadMs,
					clips: layout.clips,
					markers: store.mode === "auto" ? layout.clips.slice(0, -1).map((c, i) => ({
						id: store.markers[i]?.id ?? `auto_${c.endMs}`,
						timeMs: c.endMs
					})) : store.markers,
					selectedClipId: selectedClip?.id ?? null,
					selectedMarkerId: store.selectedMarkerId,
					zoom: store.zoom,
					peaks: store.peaks,
					kind: store.asset.metadata.kind,
					localUrl: store.localUrl,
					sessionId: store.sessionId,
					mode: store.mode,
					hint: store.markerHint,
					onSeek: (ms) => {
						store.setPlayhead(ms);
						const clip = clipAtTime(layout.clips, ms);
						if (clip) store.selectClip(clip.id);
					},
					onSelectClip: (id) => {
						store.selectClip(id);
						const clip = layout.clips.find((c) => c.id === id);
						if (clip) store.setPlayhead(clip.startMs);
					},
					onSelectMarker: (id) => store.selectMarker(id),
					onAddMarker: (ms) => store.addMarkerAt(ms),
					onMoveMarker: (id, ms) => store.moveMarker(id, ms),
					onDeleteMarker: (id) => store.deleteMarker(id),
					onZoom: (z) => store.setZoom(z)
				})
			] }) : null,
			store.phase === "results" && store.sessionId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResultsStage, {
				sessionId: store.sessionId,
				clips: store.clipsOut,
				images: store.images,
				transcripts: store.transcripts,
				selectedIds: store.selectedResultIds,
				playingId: store.playingResultId,
				transcriptionAvailable: store.transcriptionAvailable,
				onToggle: store.toggleResult,
				onSelectAll: store.selectAllResults,
				onClear: store.clearResultSelection,
				onPlay: store.setPlayingResult,
				onFrames: () => void runBulk("frames"),
				onMute: () => void runBulk("mute"),
				onTranscribe: () => void runBulk("transcribe"),
				onZip: () => void runBulk("zip"),
				onDownloadOne: (name) => downloadUrl(fileUrl(store.sessionId, name), name)
			}) : null,
			store.phase === "processing" && store.job ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-background/80 fixed inset-0 z-50 flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "bg-card border-border w-full max-w-md rounded-xl border p-6 shadow-panel",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium",
							children: store.job.stage
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-muted-foreground mt-1 text-sm",
							children: store.job.message
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
							className: "mt-4",
							value: jobPct
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-muted-foreground mt-2 font-mono text-xs tabular-nums",
							children: [
								store.job.current,
								" / ",
								store.job.total
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "mt-5",
							variant: "outline",
							onClick: () => {
								if (store.job) cancelJob(store.job.id);
							},
							children: "Cancel"
						})
					]
				})
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialog, {
				open: confirmClear,
				onOpenChange: setConfirmClear,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTitle, { children: "Clear all markers?" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogDescription, { children: "This removes every split boundary. The source file is not affected." })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogCancel, { children: "Keep markers" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogAction, {
					onClick: () => store.clearMarkers(),
					children: "Clear markers"
				})] })] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialog, {
				open: confirmReset,
				onOpenChange: setConfirmReset,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTitle, { children: "Start over with a new file?" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogDescription, { children: "Generated clips from this session stay on the server until they expire. The original media is never overwritten." })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogCancel, { children: "Stay" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogAction, {
					onClick: () => store.reset(),
					children: "New file"
				})] })] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialog, {
				open: help,
				onOpenChange: setHelp,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogHeader, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTitle, { children: "Shortcuts" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogDescription, { children: "Keyboard controls for the timeline." }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "text-muted-foreground mt-3 space-y-1 font-mono text-xs leading-relaxed",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Space — play / pause" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "L — loop selected clip" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "M — marker at playhead" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "[ / ] — previous / next clip" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "← → — nudge 10ms (Shift 100ms, Alt 1ms)" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Home / End — clip start / end" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "+ / − — zoom" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: "Delete — remove selected marker" })
						]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogFooter, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogAction, { children: "Close" }) })] })
			})
		]
	});
}
function ModeBtn({ active, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: cn("h-8 rounded-sm px-3 text-xs font-medium", active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"),
		children
	});
}
function collectFilenames(clips, images, transcripts) {
	const names = /* @__PURE__ */ new Set();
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
function downloadUrl(url, name) {
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	a.rel = "noopener";
	document.body.appendChild(a);
	a.click();
	a.remove();
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SplitApp, {});
}
//#endregion
export { Home as component };
