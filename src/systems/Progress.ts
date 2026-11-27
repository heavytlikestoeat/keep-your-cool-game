import { SCORE } from '../config/tuning';

/**
 * Local progress (best scores). Browser storage can be unavailable (private mode, embeds),
 * so every read and write is wrapped and the game keeps working without it.
 * Server saves and leaderboards come later (see design doc: Supabase).
 */
const KEY = 'kyc.progress.v1';

interface Progress {
  best: Record<string, number>;
  initials?: string;
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Progress;
  } catch {
    /* storage unavailable */
  }
  return { best: {} };
}

function save(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

export function saveBest(levelKey: string, score: number): { best: number; isNewBest: boolean } {
  const p = load();
  const prev = p.best[levelKey] ?? 0;
  const isNewBest = score > prev;
  if (isNewBest) {
    p.best[levelKey] = score;
    save(p);
  }
  return { best: Math.max(prev, score), isNewBest };
}

export function tierFor(score: number): string {
  return SCORE.tiers.find((t) => score >= t.min)?.name ?? 'Skip';
}
