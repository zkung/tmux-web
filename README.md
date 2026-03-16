# tmux-web

Web-based tmux management tool. Browse sessions, attach to terminals, manage windows — all from the browser.

## Quick Start

```bash
npm install
npm run build
node dist/server.js
```

Open `http://localhost:3000`.

## Features

- Session management (create / delete / rename)
- Window management (create / close)
- Interactive terminal via xterm.js
- Multi-tab interface — switch between sessions
- Auto-reconnect on disconnect (exponential backoff)
- Dark theme

## Configuration

Set port via environment variable:

```bash
PORT=8080 node dist/server.js
```

Default: `3000`

## Development

```bash
npm run build:server   # compile backend TypeScript
npm run build:client   # bundle frontend TypeScript
npm run build          # both
npm test               # run tests
```

## Tech Stack

- **Backend:** Node.js, Express, ws, node-pty
- **Frontend:** Vanilla TypeScript, xterm.js
- **Build:** tsc (server), esbuild (client)

## Requirements

- Node.js >= 18
- tmux installed on the host
