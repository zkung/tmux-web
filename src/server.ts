import express from 'express';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { URL } from 'node:url';
import type { ClientMessage, ServerMessage } from './types.js';
import * as tmux from './tmux.js';
import { spawnTmuxAttach } from './terminal.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '3000', 10);

const app = express();
app.use(express.json());
app.use(express.static(join(__dirname, '..', 'public')));

// --- REST API ---

app.get('/api/sessions', async (_req, res) => {
  try {
    const sessions = await tmux.listSessions();
    res.json(sessions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sessions', async (req, res) => {
  try {
    const name = await tmux.createSession(req.body.name);
    res.json({ name });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sessions/:name', async (req, res) => {
  try {
    await tmux.killSession(req.params.name);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sessions/:name/rename', async (req, res) => {
  try {
    await tmux.renameSession(req.params.name, req.body.newName);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sessions/:name/windows', async (req, res) => {
  try {
    await tmux.createWindow(req.params.name, req.body.name);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/sessions/:name/windows/:index', async (req, res) => {
  try {
    await tmux.killWindow(req.params.name, parseInt(req.params.index, 10));
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// --- WebSocket ---

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/terminal' });

wss.on('connection', (ws: WebSocket, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const session = url.searchParams.get('session');
  const windowIndex = url.searchParams.get('window');
  const paneIndex = url.searchParams.get('pane');

  if (!session) {
    ws.close(1008, 'Missing session parameter');
    return;
  }

  const ptyHandle = spawnTmuxAttach(
    session,
    windowIndex ? parseInt(windowIndex, 10) : undefined,
    paneIndex ? parseInt(paneIndex, 10) : undefined,
  );

  ptyHandle.onData((data) => {
    if (ws.readyState === WebSocket.OPEN) {
      const msg: ServerMessage = { type: 'output', data };
      ws.send(JSON.stringify(msg));
    }
  });

  ptyHandle.onExit(() => {
    if (ws.readyState === WebSocket.OPEN) {
      const msg: ServerMessage = { type: 'exit' };
      ws.send(JSON.stringify(msg));
      ws.close();
    }
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as ClientMessage;
      if (msg.type === 'input') {
        ptyHandle.write(msg.data);
      } else if (msg.type === 'resize') {
        ptyHandle.resize(msg.cols, msg.rows);
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on('close', () => {
    ptyHandle.kill();
  });
});

server.listen(PORT, () => {
  console.log(`tmux-web running at http://localhost:${PORT}`);
});
