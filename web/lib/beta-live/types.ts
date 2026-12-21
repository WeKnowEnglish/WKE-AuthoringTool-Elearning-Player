import type { BetaLessonTimer, BetaRoulette } from './quick-tools';

export type BetaLiveSession = {
  id: string; teacher_id: string; invitation: string; title: string;
  status: 'active' | 'ended'; activity_id: string | null; screen_index: number;
  revision: number; expires_at: string; student_count?: number;
  tools_revision?: number; lesson_timer?: BetaLessonTimer | null; roulette?: BetaRoulette | null;
};
export type BetaLiveResponse = { user_id: string; revision: number; answer: string };
