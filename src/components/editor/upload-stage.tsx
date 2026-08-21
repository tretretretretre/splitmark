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
        Cutting bench
      </p>
      <h1 className="mt-3 text-center text-5xl font-semibold tracking-[-0.04em] text-balance md:text-6xl">
        Splitmark
      </h1>
      <p className="text-muted-foreground mt-4 max-w-md text-center text-pretty leading-relaxed">
        Drop a file onto the bench, cut it wherever you want, and export numbered
        files, start frames, and transcripts.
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
          "mt-10 w-full overflow-hidden rounded-xl shadow-well transition-[transform,box-shadow] duration-200",
          over && "scale-[1.01]",
        )}
      >
        <div className="bg-well flex">
          <div className="sprocket-rail w-5 shrink-0 md:w-6" aria-hidden />
          <div
            className={cn(
              "bg-card min-w-0 flex-1 p-7 md:p-10",
              over && "bg-accent",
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
                <p className="mt-4 text-lg font-medium tracking-tight">
                  Drop a file to begin
                </p>
                <p className="text-muted-foreground mt-1 max-w-md text-sm leading-relaxed">
                  MP4, MOV, MKV, WebM, AVI, MP3, WAV, FLAC, and other common
                  formats. Large files stream in chunks — the original is never
                  rewritten.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <Button onClick={() => inputRef.current?.click()}>
                    Choose file
                  </Button>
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
          <div className="sprocket-rail w-5 shrink-0 md:w-6" aria-hidden />
        </div>
      </div>

      <ol className="text-muted-foreground mt-8 grid w-full grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <Step n="1" title="Import">
          Video or audio, any common format.
        </Step>
        <Step n="2" title="Mark">
          Auto equal cuts, or place splits by hand.
        </Step>
        <Step n="3" title="Export">
          Numbered clips, frames, and transcripts.
        </Step>
      </ol>
    </div>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: string;
}) {
  return (
    <li className="bg-card border-border rounded-lg border px-4 py-3">
      <p className="font-mono text-[11px] tabular-nums tracking-wider uppercase">
        <span className="text-playhead">{n}</span>
        <span className="text-foreground ml-2 font-sans text-sm font-medium tracking-tight normal-case">
          {title}
        </span>
      </p>
      <p className="mt-1 leading-relaxed">{children}</p>
    </li>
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
