export interface Row { status: 'LULUS' | 'GAGAL' | 'TUNGGU' | 'LANGKAU'; jenis: string; sasaran: string; butir: string }
export interface Repo { nama: string; folder: string }
export interface Config {
  entri: string; hantar: string; buktiVideo: string; repos: Repo[]; submission: string; kit: string; previewToken: string;
  forge: { env: string; sites: string[]; kelayakan: string; masaMaksS: number; serentak: number };
  http: { masaMaksS: number; lompatMaks: number; serentak: number };
  gh: { masaMaksS: number };
}
export interface ForgeList { code: number; out: string; sebab?: string }
export interface Deps {
  read(p: string): string | null;
  fetchUrl(url: string, preview: { token: string; param: string } | null): Promise<{ status: number; granted: boolean }>;
  forgeList(folder: string): ForgeList | Promise<ForgeList>;
  ghPrivate(ownerRepo: string): boolean | null | Promise<boolean | null>;
  now: Date;
}
export function tilde(p: string): string;
export function urlsIn(text: string): string[];
export function youtubeId(url: string): string | null;
export function githubRepo(url: string): string | null;
export function videoProof(id: string, content: string | null): { status: 'LULUS' | 'GAGAL'; butir: string };
export function installStatus(out: string, env: string, sites: string[]): { site: string; status: 'LULUS' | 'GAGAL'; butir: string }[];
export function reposInHantar(hantar: unknown, repos: Repo[]): Repo[];
export function mapLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]>;
export function semak(cfg: Config, deps: Deps, opts?: { sebelumAwam?: boolean }): Promise<{ rows: Row[]; rc: 0 | 1 }>;
export function ghPrivate(ownerRepo: string, gh: Config['gh'], cmd?: string): Promise<boolean | null>;
export function formatRow(r: Row): string;
