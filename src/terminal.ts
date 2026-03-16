import * as pty from 'node-pty';

export interface PtyHandle {
  write(data: string): void;
  resize(cols: number, rows: number): void;
  kill(): void;
  onData(cb: (data: string) => void): void;
  onExit(cb: (code: number) => void): void;
}

export function spawnTmuxAttach(
  session: string,
  windowIndex?: number,
  paneIndex?: number,
  cols = 80,
  rows = 24,
): PtyHandle {
  let target = session;
  if (windowIndex !== undefined) {
    target += `:${windowIndex}`;
    if (paneIndex !== undefined) {
      target += `.${paneIndex}`;
    }
  }

  const proc = pty.spawn('tmux', ['attach', '-t', target], {
    name: 'xterm-256color',
    cols,
    rows,
    env: process.env as Record<string, string>,
  });

  return {
    write: (data) => proc.write(data),
    resize: (c, r) => proc.resize(c, r),
    kill: () => proc.kill(),
    onData: (cb) => { proc.onData(cb); },
    onExit: (cb) => { proc.onExit(({ exitCode }) => cb(exitCode)); },
  };
}
