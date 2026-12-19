import { authHeaders } from '@/lib/authHeaders';

export async function loadChildPhoto(caseId: string): Promise<string | null> {
  const response = await fetch(`/api/child/photo?caseId=${caseId}`, { headers: await authHeaders() });
  if (!response.ok) return null;
  return (await response.json()).url ?? null;
}
