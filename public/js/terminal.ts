import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';

export interface TerminalConnection {
  terminal: Terminal;
  fitAddon: FitAddon;
  element: HTMLDivElement;
  destroy(): void;
  focus(): void;
  fit(): void;
}

export function createTerminal(session: string): TerminalConnection {
  const terminal = new Terminal({
    cursorBlink: true,
    fontSize: 14,
    theme: {
      background: '#1e1e1e',
    },
  });

  const fitAddon = new FitAddon();
  terminal.loadAddon(fitAddon);

  const element = document.createElement('div');
  element.className = 'terminal-wrapper';
  terminal.open(element);

  // --- WebSocket ---
  let ws: WebSocket | null = null;
  let reconnectDelay = 1000;
  let shouldReconnect = true;

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${location.host}/ws/terminal?session=${encodeURIComponent(session)}`;
    ws = new WebSocket(url);

    ws.onopen = () => {
      reconnectDelay = 1000;
      ws!.send(JSON.stringify({ type: 'resize', cols: terminal.cols, rows: terminal.rows }));
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'output') {
          terminal.write(msg.data);
        } else if (msg.type === 'exit') {
          terminal.writeln('\r\n[session ended]');
        }
      } catch { /* ignore */ }
    };

    ws.onclose = () => {
      if (shouldReconnect) {
        setTimeout(() => {
          reconnectDelay = Math.min(reconnectDelay * 2, 30000);
          connect();
        }, reconnectDelay);
      }
    };

    ws.onerror = () => {
      ws?.close();
    };
  }

  connect();

  // Terminal input -> WebSocket
  terminal.onData((data) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'input', data }));
    }
  });

  // Resize -> WebSocket
  terminal.onResize(({ cols, rows }) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'resize', cols, rows }));
    }
  });

  return {
    terminal,
    fitAddon,
    element,
    focus() {
      terminal.focus();
      fitAddon.fit();
    },
    fit() {
      fitAddon.fit();
    },
    destroy() {
      shouldReconnect = false;
      ws?.close();
      terminal.dispose();
      element.remove();
    },
  };
}
