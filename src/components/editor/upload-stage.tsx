import { useRef, useState } from "react";
import { FileAudio, FileVideo, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useEditorStore } from "@/stores/editor-store";
import { cn } from "@/lib/utils";

const ACCEPT =
  ".mp4,.mov,.mkv,.webm,.avi,.m4v,.mpeg,.mpg,.mp3,.wav,.m4a,.aac,.flac,.ogg,.opus,.wma,video/*,audio/*";

export function UploadStage({
  onPick,
}: {
  onPick: (file: File) => void;
}) {
  const phase = useEditorStore((s) => s.phase);
  const progress = useEditorStore((s) => s.uploadProgress);
  const message = useEditorStore((s) => s.uploadMessage);
  const error = useEditorStore((s) => s.error);
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function take(file?: File | null) {
    if (file) onPick(file);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-10 md:py-16">
      <p className="text-marker font-mono text-[11px] tracking-[0.22em] uppercase">
        Precision splitter
      </p>
      <h1 className="mt-3 text-center text-4xl font-semibold tracking-tight text-balance md:text-5xl">
        Splitmark
      </h1>
      <p className="text-muted-foreground mt-3 max-w-lg text-center text-pretty leading-relaxed">
        Import a video or audio file, mark exact 2–10 second clips on a real
        timeline, then export numbered files, start frames, and transcripts.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
        className={cn(
          "border-border bg-card mt-10 w-full rounded-xl border p-8 shadow-panel md:p-12",
          over && "border-ring bg-accent",
        )}
      >
        {phase === "uploading" ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-medium">Importing media</p>
              <p className="font-mono text-xs tabular-nums">
                {Math.round(progress * 100)}%
              </p>
            </div>
            <Progress value={progress * 100} />
            <p className="text-muted-foreground text-sm">{message}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-lg">
              <Upload className="size-5" />
            </div>
            <p className="mt-4 text-base font-medium">Drop a file to begin</p>
            <p className="text-muted-foreground mt-1 text-sm">
              MP4, MOV, MKV, WebM, AVI, MP3, WAV, FLAC, and other common formats.
              Large files stream in chunks — the original is never rewritten.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <Button onClick={() => inputRef.current?.click()}>Choose file</Button>
              <Button
                variant="outline"
                onClick={() => void loadSample("video", onPick)}
              >
                <FileVideo className="size-4" />
                Sample video
              </Button>
              <Button
                variant="outline"
                onClick={() => void loadSample("audio", onPick)}
              >
                <FileAudio className="size-4" />
                Sample audio
              </Button>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              onChange={(e) => {
                take(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
          </div>
        )}
        {error ? (
          <p className="text-destructive mt-4 text-center text-sm" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

async function loadSample(kind: "video" | "audio", onPick: (file: File) => void) {
  const path =
    kind === "video" ? "/samples/sample-video.mp4" : "/samples/sample-audio.mp3";
  const name = kind === "video" ? "sample-video.mp4" : "sample-audio.mp3";
  const type = kind === "video" ? "video/mp4" : "audio/mpeg";
  const res = await fetch(path);
  if (!res.ok) throw new Error("Sample media is missing.");
  const blob = await res.blob();
  onPick(new File([blob], name, { type }));
}
