export type BetaLessonTimer = {
  visible: boolean;
  durationMs: number;
  remainingMs: number;
  endsAt: number | null;
};

export type BetaRoulette = {
  sequence: string[];
  winner: string;
  startsAt: number;
  endsAt: number;
};

export type BetaQuickTool =
  | { tool: 'spin'; participants: string[] }
  | { tool: 'show_timer' | 'hide_timer' | 'start_timer' | 'stop_timer' }
  | { tool: 'adjust_timer'; deltaMs: -15000 | 15000 };

export function remainingTimerMs(timer: BetaLessonTimer, now: number) {
  return timer.endsAt === null ? timer.remainingMs : Math.max(0, timer.endsAt - now);
}

// Increasing intervals produce a quick start and an unambiguous final stop.
// Both roles derive their highlight from the same server timestamp.
const stops = [0, 100, 210, 340, 490, 660, 850, 1060, 1290, 1540, 1810, 2100];

export function rouletteFrame(roll: BetaRoulette, now: number) {
  if (!roll.sequence.length || now < roll.startsAt || now >= roll.endsAt + 1800) return null;
  if (now >= roll.endsAt) return { userId: roll.winner, step: stops.length, done: true };
  const step = stops.findLastIndex((ms) => now - roll.startsAt >= ms);
  const winnerIndex = roll.sequence.indexOf(roll.winner);
  const count = roll.sequence.length;
  const index = ((winnerIndex - stops.length + step) % count + count) % count;
  return { userId: roll.sequence[index], step, done: false };
}
