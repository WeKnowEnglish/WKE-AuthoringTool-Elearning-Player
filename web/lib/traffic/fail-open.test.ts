import { beforeEach, afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ service: vi.fn(), upsert: vi.fn(), insert: vi.fn(), attr: vi.fn() }));
vi.mock('@/lib/supabase/service-role-client', () => ({ createServiceRoleSupabase: state.service }));
vi.mock('./read-attribution', () => ({ readTrafficAttribution: state.attr }));
vi.mock('next/headers', () => ({ headers: async () => new Headers({ host: 'preview.weknowenglish.online' }) }));
import { recordConversion, conversionContext } from './record-conversion';
import { recordResourceDownloadEvent } from '@/lib/lesson-plans/record-download-event';
const context = { visitor_id: '10000000-0000-4000-8000-000000000001', environment: 'qa' as const, landing_group: '/', source_group: 'direct', device_group: 'mobile' as const };
beforeEach(() => {
  vi.clearAllMocks(); vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'error').mockImplementation(() => {});
  state.attr.mockResolvedValue(null);
  state.service.mockReturnValue({ from: () => ({ upsert: state.upsert, insert: state.insert }) });
  state.upsert.mockImplementation(() => ({ abortSignal: async () => ({ error: { code: 'PGRST205', message: 'Table not found' } }) }));
});
afterEach(() => vi.restoreAllMocks());
it('missing conversion table never rejects a signup milestone', async () => {
  await expect(recordConversion('signup_submitted', context)).resolves.toBeUndefined();
  expect(state.upsert).toHaveBeenCalledWith(expect.objectContaining({ event: 'signup_submitted', environment: 'qa' }), expect.anything());
});
it('analytics network errors and absent service config remain fail-open', async () => {
  state.service.mockImplementationOnce(() => { throw new Error('network unavailable'); });
  await expect(recordConversion('signup_response', context)).resolves.toBeUndefined();
  state.service.mockReturnValueOnce(null);
  await expect(recordConversion('signup_response', context)).resolves.toBeUndefined();
});
it('uses actual preview host and isolates explicit QA attribution', async () => {
  state.attr.mockResolvedValue({ visitorId: context.visitor_id, landingPath: '/', utmSource: null });
  expect((await conversionContext())?.environment).toBe('preview');
  state.attr.mockResolvedValue({ visitorId: context.visitor_id, landingPath: '/', utmSource: 'funnel_qa' });
  expect((await conversionContext())?.environment).toBe('qa');
});
it('missing download classification column preserves the existing delivery fallback without throwing', async () => {
  state.insert.mockReturnValueOnce({ abortSignal: async () => ({ error: { code: 'PGRST204', message: "environment column missing in schema cache" } }) })
    .mockReturnValueOnce({ abortSignal: async () => ({ error: null }) });
  await expect(recordResourceDownloadEvent({ email: null, resourceId: 'seasonal:example', filename: 'example.pdf', byteSize: 12, status: 'success', userAgent: null, attribution: null }, new Request('https://preview.weknowenglish.online/api/resources/seasonal/example?utm_source=funnel_qa'))).resolves.toBeUndefined();
  expect(state.insert).toHaveBeenCalledTimes(2);
  expect(state.insert.mock.calls[0][0].environment).toBe('qa');
  expect(state.insert.mock.calls[1][0]).not.toHaveProperty('environment');
});
it('download persistence failure never prevents the prepared file from being returned', async () => {
  state.insert.mockImplementation(() => { throw new Error('database unavailable'); });
  await expect(recordResourceDownloadEvent({ email: null, resourceId: 'seasonal:example', filename: 'example.pdf', byteSize: 12, status: 'success', userAgent: null, attribution: null }, new Request('https://preview.weknowenglish.online/api/resources/seasonal/example'))).resolves.toBeUndefined();
});
