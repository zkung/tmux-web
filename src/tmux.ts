import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { TmuxSession, TmuxWindow } from './types.js';

const execFileAsync = promisify(execFile);

async function tmux(...args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync('tmux', args);
    return stdout;
  } catch (err: any) {
    if (err.stderr?.includes('no server running') ||
        err.stderr?.includes('no current client') ||
        err.stderr?.includes('error connecting to')) {
      return '';
    }
    throw err;
  }
}

export function parseSessions(raw: string): TmuxSession[] {
  if (!raw.trim()) return [];

  const sessionMap = new Map<string, TmuxSession>();

  for (const line of raw.trim().split('\n')) {
    const [sessionName, winIdx, winName, winActive, _size, attached, _paneActive] = line.split(':');
    if (!sessionName) continue;

    let session = sessionMap.get(sessionName);
    if (!session) {
      session = { name: sessionName, windows: [], attached: attached === '1' };
      sessionMap.set(sessionName, session);
    }

    session.windows.push({
      index: parseInt(winIdx, 10),
      name: winName,
      active: winActive === '1',
      panes: [],
    });
  }

  return Array.from(sessionMap.values());
}

const LIST_FORMAT = '#{session_name}:#{window_index}:#{window_name}:#{window_active}:#{window_width}x#{window_height}:#{session_attached}:#{pane_active}';

export async function listSessions(): Promise<TmuxSession[]> {
  const raw = await tmux('list-windows', '-a', '-F', LIST_FORMAT);
  return parseSessions(raw);
}

export async function createSession(name?: string): Promise<string> {
  const args = ['new-session', '-d', '-P', '-F', '#{session_name}'];
  if (name) args.push('-s', name);
  const result = await tmux(...args);
  return result.trim();
}

export async function killSession(name: string): Promise<void> {
  await tmux('kill-session', '-t', name);
}

export async function renameSession(oldName: string, newName: string): Promise<void> {
  await tmux('rename-session', '-t', oldName, newName);
}

export async function createWindow(session: string, name?: string): Promise<void> {
  const args = ['new-window', '-t', session];
  if (name) args.push('-n', name);
  await tmux(...args);
}

export async function killWindow(session: string, index: number): Promise<void> {
  await tmux('kill-window', '-t', `${session}:${index}`);
}
