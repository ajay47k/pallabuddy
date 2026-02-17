export type PredictionResult = {
  topLabel: string;
  topConfidence: number;
  topK: { label: string; prob: number }[];
  modelVersion: string;
  latencyMs: number;
};
