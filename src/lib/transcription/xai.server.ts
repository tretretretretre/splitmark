import { readFile } from "node:fs/promises";
import type { TranscriptionProvider, TranscriptionResult } from "./provider";

const STT_URL = "https://api.x.ai/v1/stt";

export class XaiTranscriptionProvider implements TranscriptionProvider {
  name = "xai-grok-stt";

  isAvailable(): boolean {
    return Boolean(process.env.XAI_API_KEY);
  }

  async transcribe(input: {
    filePath: string;
    filename: string;
    mimeType: string;
    signal?: AbortSignal;
  }): Promise<TranscriptionResult> {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      throw new Error("Transcription is not available in this environment.");
    }
    const bytes = await readFile(input.filePath);
    const form = new FormData();
    form.append("language", "en");
    form.append("file", new Blob([new Uint8Array(bytes)], { type: input.mimeType }), input.filename);

    const res = await fetch(STT_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: input.signal,
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(
        `Transcription failed (${res.status}). ${detail.slice(0, 280) || "The speech-to-text service rejected this clip."}`,
      );
    }
    const body = (await res.json()) as {
      text?: string;
      language?: string;
      words?: Array<{ text: string; start: number; end: number }>;
    };
    const text = (body.text ?? "").trim();
    if (!text) {
      throw new Error("The transcription service returned empty text for this clip.");
    }
    return {
      text,
      language: body.language,
      words: body.words,
    };
  }
}
