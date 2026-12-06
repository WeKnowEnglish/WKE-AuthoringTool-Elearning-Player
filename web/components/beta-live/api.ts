'use client';
export async function betaLiveRequest<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/beta-live', { method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || 'Classroom unavailable'), { status: response.status });
  return result as T;
}
