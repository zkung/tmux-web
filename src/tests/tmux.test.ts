import { describe, it, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import { parseSessions } from '../tmux.js';

describe('parseSessions', () => {
  it('parses tmux list output into structured data', () => {
    const raw =
      'main:0:bash:1:80x24:0:1\n' +
      'main:1:vim:0:80x24:0:0\n' +
      'dev:0:zsh:1:120x40:1:1\n';

    const sessions = parseSessions(raw);

    assert.equal(sessions.length, 2);
    assert.equal(sessions[0].name, 'main');
    assert.equal(sessions[0].windows.length, 2);
    assert.equal(sessions[0].windows[0].name, 'bash');
    assert.equal(sessions[0].windows[0].active, true);
    assert.equal(sessions[1].name, 'dev');
    assert.equal(sessions[1].attached, true);
  });

  it('returns empty array for empty input', () => {
    assert.deepEqual(parseSessions(''), []);
  });
});
