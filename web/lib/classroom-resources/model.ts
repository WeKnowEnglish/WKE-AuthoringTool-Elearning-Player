import { z } from 'zod';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';

export const resourceKind = z.enum(['document', 'presentation']);
export type ResourceKind = z.infer<typeof resourceKind>;
export type ResourceSummary = { id: string; title: string; kind: ResourceKind };
export type ResourceRecord = ResourceSummary & { state: string; revision: number };
export type RoomResource = { resource_id: string | null; slide_index: number; revision: number };
export const roomId = z.string().regex(/^(?:vcs_[A-Za-z0-9_-]{1,100}|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i);
export const encodedState = z.string().min(1).max(1_400_000).regex(/^[A-Za-z0-9+/]+={0,2}$/);
const color = z.string().regex(/^#[A-Fa-f0-9]{6}$/);
const geometry = { id: z.string().max(80), xPercent: z.number().min(0).max(100), yPercent: z.number().min(0).max(100), widthPercent: z.number().min(5).max(100), heightPercent: z.number().min(5).max(100), zIndex: z.number().min(-1000).max(1000) };
const element = z.discriminatedUnion('kind', [
  z.object({ ...geometry, kind: z.literal('text'), text: z.string().max(10000), textColor: color, textSizePx: z.number().min(10).max(128), showCard: z.boolean() }).strict(),
  z.object({ ...geometry, kind: z.literal('shape'), shape: z.enum(['rectangle', 'ellipse']), fillColor: color }).strict(),
]);
export const slideSchema = z.object({
  id: z.string().min(1).max(80), title: z.string().max(160), bodyText: z.string().max(20000),
  backgroundColor: color, imageFit: z.enum(['cover', 'contain']), elements: z.array(element).max(100).optional(),
}).strict();
export const slidesSchema = z.array(slideSchema).min(1).max(100);
export function blankSlide(): LearningTrackPresentationSlide {
  return { id: `${Date.now()}-${crypto.randomUUID()}`, title: 'Slide', bodyText: '', backgroundColor: '#ffffff', imageFit: 'contain', elements: [] };
}
