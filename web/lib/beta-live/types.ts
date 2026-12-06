export type BetaLiveSession = {
  id: string; teacher_id: string; invitation: string; title: string;
  status: 'active' | 'ended'; activity_id: string | null; screen_index: number;
  revision: number; expires_at: string; student_count?: number;
};
export type BetaLiveResponse = { user_id: string; revision: number; answer: string };
