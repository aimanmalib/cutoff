import type { ShotWords } from './semak-syot.mjs';
export interface ClipList {
  site: string;
  size: { width: number; height: number };
  fps: { min: number; max: number };
  total: { min: number; max: number };
  clips: Clip[];
}
export interface Clip {
  file: string; scene: string; replaces: string; seconds: { min: number; max: number };
  cut?: { at: number; fps?: number; parts: { from: number; to: number; hold?: number }[] } | undefined; zoom: number; open: string; steps: string[]; visible: ShotWords[];
}
export interface Probe {
  streams?: { codec_type?: string; width?: number; height?: number; avg_frame_rate?: string; duration?: string }[];
  format?: { duration?: string };
}
export function cutLength(clip: Clip & { cut: NonNullable<Clip['cut']> }): number;
export function cutEnd(clip: Clip & { cut: NonNullable<Clip['cut']> }): number;
export function cutArgs(input: string, output: string, clip: Clip & { cut: NonNullable<Clip['cut']> }, list: ClipList): string[];
export function clipsDoc(list: ClipList, strings: unknown, scenes: { id: string; seconds: number }[]): string;
export function clipProblems(file: string, probe: Probe, clip: ClipList['clips'][number], list: ClipList): string[];
export function problemsIn(folder: string, list: ClipList, probe: (path: string) => Probe): string[];
