export interface ShotWords {
  text?: string;
  key?: string;
  with?: Record<string, string>;
}
export interface ShotList {
  site: string;
  size: { width: number; height: number };
  length: { min: number; max: number };
  scenes: { id: string; seconds: number; shows: string }[];
  shots: { file: string; scene: string; zoom: number; open: string; shipment?: string; decision?: string; steps: string[]; visible: ShotWords[] }[];
}
export function wordsOf(item: ShotWords, strings: unknown): string;
export function shotsDoc(list: ShotList, strings: unknown): string;
export function problemsIn(folder: string, list: ShotList): string[];
export function draftsIn(folder: string, drafts: Record<string, string>): string[];
