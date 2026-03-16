export interface TmuxSession {
  name: string;
  windows: { index: number; name: string; active: boolean }[];
  attached: boolean;
}

export async function fetchSessions(): Promise<TmuxSession[]> {
  const res = await fetch('/api/sessions');
  if (!res.ok) throw new Error(`Failed to fetch sessions: ${res.statusText}`);
  return res.json();
}

export async function createSession(name?: string): Promise<{ name: string }> {
  const res = await fetch('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(`Failed to create session: ${res.statusText}`);
  return res.json();
}

export async function killSession(name: string): Promise<void> {
  const res = await fetch(`/api/sessions/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(`Failed to kill session: ${res.statusText}`);
}
