export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const round1 = (n: number) => Math.round(n * 10) / 10;
