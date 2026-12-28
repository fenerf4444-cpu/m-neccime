import { postJson } from './streamingClient';

export const REPORT_REASONS = [
  { id: 'offensive', label: 'Kırıcı ya da uygunsuz' },
  { id: 'harmful', label: 'Zararlı bir tavsiye veriyor' },
  { id: 'wrong', label: 'Yanlış bilgi içeriyor' },
  { id: 'other', label: 'Başka bir neden' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['id'];

/** Sends an AI answer the person objects to. No name, birth data or account goes with it. */
export async function reportAnswer(reason: ReportReason, answer: string, note: string): Promise<void> {
  await postJson('/api/report', { reason, answer: answer.slice(0, 4000), note: note.trim().slice(0, 1000) });
}
