import type { TranscriptionProvider } from "./provider";
import { XaiTranscriptionProvider } from "./xai.server";

let cached: TranscriptionProvider | null = null;

export function getTranscriptionProvider(): TranscriptionProvider {
  cached ??= new XaiTranscriptionProvider();
  return cached;
}

export function transcriptionStatus(): { available: boolean; provider: string } {
  const provider = getTranscriptionProvider();
  return { available: provider.isAvailable(), provider: provider.name };
}
