// One resolver call from any Cutoff Custom UI: unwraps the preview's { body } shape and turns { error } into a thrown
// Error whose message the UI shows inside its own sentence ("That did not work: …").
import { invoke } from '@forge/bridge';

export async function call<T>(key: string, payload: Record<string, unknown> = {}): Promise<T> {
  const raw = await invoke<unknown>(key, payload);
  const reply = raw && typeof raw === 'object' && 'body' in raw ? (raw as { body: unknown }).body : raw;
  if (reply && typeof reply === 'object' && 'error' in reply && typeof (reply as { error: unknown }).error === 'string') {
    throw new Error((reply as { error: string }).error);
  }
  return reply as T;
}

export const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
