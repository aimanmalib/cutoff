export interface Cut { dari: string; ke: string; x: number; y: number; w: number; h: number }
export interface Png { width: number; height: number; data: Uint8Array | Uint16Array; depth: number; channels: number }
export function crop(png: Png, c: Pick<Cut, 'x' | 'y' | 'w' | 'h'>): Png;
/** `potong` = deck slides (video/assets/), `readme` = README pictures (docs/readme/), `laman` = site home page answers (site/public/product/), `galeri` = Devpost gallery (docs/galeri/). */
export const outDirs: { potong: string; readme: string; laman: string; galeri: string };
export function cuts(list?: 'potong' | 'readme' | 'laman' | 'galeri'): Cut[];
export function cutOne(c: Cut): Png;
