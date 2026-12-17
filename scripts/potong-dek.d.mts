export interface Cut { dari: string; ke: string; x: number; y: number; w: number; h: number }
export interface Png { width: number; height: number; data: Uint8Array | Uint16Array; depth: number; channels: number }
export function crop(png: Png, c: Pick<Cut, 'x' | 'y' | 'w' | 'h'>): Png;
export function cuts(): Cut[];
export function cutOne(c: Cut): Png;
