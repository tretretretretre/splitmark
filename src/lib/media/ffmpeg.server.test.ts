import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import {
  cutClip,
  extractStartFrame,
  generateWaveformPeaks,
  probeFile,
  stripAudio,
} from "./ffmpeg.server.ts";
import { autoSplit } from "../splitter/split-engine.ts";

const tmp = await mkdtemp(path.join(os.tmpdir(), "splitmark-test-"));
after(async () => {
  await rm(tmp, { recursive: true, force: true });
});

function run(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args]);
    let err = "";
    child.stderr.on("data", (c: Buffer) => {
      err += c.toString();
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(err || `ffmpeg ${code}`));
    });
  });
}

describe("media processing integration", () => {
  it("probes video with audio and splits on exact 5s boundaries", async () => {
    const input = path.join(tmp, "with-audio.mp4");
    await run([
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=320x240:rate=30:duration=12.5",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=440:duration=12.5",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-y",
      input,
    ]);
    const meta = await probeFile(input);
    assert.equal(meta.hasVideo, true);
    assert.equal(meta.hasAudio, true);
    assert.equal(meta.kind, "video");
    assert.ok(meta.durationMs >= 12_400 && meta.durationMs <= 12_600);
    const clips = autoSplit(meta.durationMs, 5_000);
    assert.equal(clips.length, 3);
    assert.equal(clips[0]!.durationMs, 5_000);
    assert.equal(clips[1]!.durationMs, 5_000);
    assert.ok(clips[2]!.durationMs < 5_000);
    for (const clip of clips) {
      const out = path.join(tmp, `va_${clip.index}.mp4`);
      await cutClip({
        inputPath: input,
        outputPath: out,
        startMs: clip.startMs,
        durationMs: clip.durationMs,
        kind: "video",
        mode: "accurate",
        hasVideo: true,
        hasAudio: true,
      });
      const cut = await probeFile(out);
      assert.ok(
        Math.abs(cut.durationMs - clip.durationMs) < 250,
        `clip ${clip.index} duration ${cut.durationMs} vs ${clip.durationMs}`,
      );
    }
    const frame = path.join(tmp, "start.jpg");
    await extractStartFrame({ inputPath: input, outputPath: frame, timeMs: 5_000 });
    const frameStat = await stat(frame);
    assert.ok(frameStat.size > 500);
    const silent = path.join(tmp, "silent.mp4");
    await stripAudio({ inputPath: path.join(tmp, "va_0.mp4"), outputPath: silent });
    const silentMeta = await probeFile(silent);
    assert.equal(silentMeta.hasAudio, false);
    assert.equal(silentMeta.hasVideo, true);
  });

  it("probes video without audio", async () => {
    const input = path.join(tmp, "no-audio.mp4");
    await run([
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=320x240:rate=25:duration=6",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-y",
      input,
    ]);
    const meta = await probeFile(input);
    assert.equal(meta.hasAudio, false);
    assert.equal(meta.hasVideo, true);
    const out = path.join(tmp, "no-audio-clip.mp4");
    await cutClip({
      inputPath: input,
      outputPath: out,
      startMs: 0,
      durationMs: 5_000,
      kind: "video",
      mode: "accurate",
      hasVideo: true,
      hasAudio: false,
    });
    const cut = await probeFile(out);
    assert.equal(cut.hasAudio, false);
  });

  it("cuts audio-only sources and builds a waveform", async () => {
    const input = path.join(tmp, "tone.mp3");
    await run([
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=220:duration=11",
      "-c:a",
      "libmp3lame",
      "-y",
      input,
    ]);
    const meta = await probeFile(input);
    assert.equal(meta.kind, "audio");
    assert.ok(meta.durationMs >= 10_800);
    const clips = autoSplit(meta.durationMs, 5_000);
    assert.equal(clips.length, 3);
    const out = path.join(tmp, "tone_001.mp3");
    await cutClip({
      inputPath: input,
      outputPath: out,
      startMs: 0,
      durationMs: 5_000,
      kind: "audio",
      mode: "accurate",
      hasVideo: false,
      hasAudio: true,
    });
    const cut = await probeFile(out);
    assert.ok(Math.abs(cut.durationMs - 5_000) < 250);
    const peaks = await generateWaveformPeaks(input);
    assert.ok(peaks.length > 20);
  });

  it("rejects corrupted media", async () => {
    const bad = path.join(tmp, "corrupt.mp4");
    await writeFile(bad, "this is not a media file");
    await assert.rejects(() => probeFile(bad));
  });

  it("honours cancellation", async () => {
    const input = path.join(tmp, "cancel.mp4");
    await run([
      "-f",
      "lavfi",
      "-i",
      "testsrc=size=640x360:rate=30:duration=8",
      "-f",
      "lavfi",
      "-i",
      "sine=frequency=100:duration=8",
      "-c:v",
      "libx264",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-y",
      input,
    ]);
    const controller = new AbortController();
    const out = path.join(tmp, "cancelled.mp4");
    const pending = cutClip({
      inputPath: input,
      outputPath: out,
      startMs: 0,
      durationMs: 8_000,
      kind: "video",
      mode: "accurate",
      hasVideo: true,
      hasAudio: true,
      signal: controller.signal,
    });
    controller.abort();
    await assert.rejects(() => pending);
  });
});
