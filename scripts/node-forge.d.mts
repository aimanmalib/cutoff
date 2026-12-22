export function fits(version: string, range: string): boolean;
export function pickNode(range: string, current: string, installed: string[]): string | null;
export function forgeNodeBin(folder: string, opts?: { current?: string; execPath?: string; nvm?: string }): string;
