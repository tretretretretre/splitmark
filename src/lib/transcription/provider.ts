export interface TranscriptWord {
  text: string;
  start: number;
  end: number;
}

export interface TranscriptionResult {
  text: string;
  language?: string;
  words?: TranscriptWord[];
}

export interface TranscriptionInput {
  filePath: string;
  filename: string;
  mimeType: string;
  signal?: AbortSignal;
}

export interface TranscriptionProvider {
  name: string;
  isAvailable(): boolean;
  transcribe(input: TranscriptionInput): Promise<TranscriptionResult>;
}
