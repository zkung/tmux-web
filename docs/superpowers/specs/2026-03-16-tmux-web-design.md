# tmux-web Design Spec

## Overview

A personal web-based tmux management tool. Browse sessions, attach to terminals, manage windows/panes — all from the browser.

## Constraints

- Personal use, no authentication
- Single-process deployment (`node server.js`)
- Minimal dependencies

## Tech Stack

- **Backend**: Node.js + Express + node-pty + ws
- **Frontend**: Vanilla TypeScript + xterm.js
- **Build**: esbuild for frontend TS bundling

## Project Structure

```
tmux-web/
├── package.json
├── tsconfig.json
├── src/
│   ├── server.ts          # Express entry: REST + WebSocket + static files
│   ├── tmux.ts            # tmux CLI wrapper (list-sessions, new-session, etc.)
│   ├── terminal.ts        # node-pty lifecycle management
│   └── types.ts           # Shared type definitions
├── public/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── app.ts         # Main entry, UI init and event coordination
│       ├── terminal.ts    # xterm.js wrapper + WebSocket connection
│       ├── tabs.ts        # Tab switching logic
│       └── api.ts         # REST API call helpers
└── esbuild.config.js
```

### Backend Modules

- **server.ts** — Routes and WebSocket handling
- **tmux.ts** — Pure tmux command wrapper, network-agnostic
- **terminal.ts** — pty process lifecycle (create/destroy)

### Frontend Modules

- **app.ts** — Page init and event coordination
- **terminal.ts** — xterm.js instance + WebSocket connection management
- **tabs.ts** — Tab UI state
- **api.ts** — REST API calls

## REST API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/sessions` | List all sessions (with window/pane info) |
| POST | `/api/sessions` | Create new session `{name?}` |
| DELETE | `/api/sessions/:name` | Kill session |
| POST | `/api/sessions/:name/rename` | Rename session `{newName}` |
| POST | `/api/sessions/:name/windows` | Create new window `{name?}` |
| DELETE | `/api/sessions/:name/windows/:index` | Close window |

## WebSocket Protocol

Connection: `ws://host/ws/terminal?session=<name>&window=<index>&pane=<index>`

### Messages

```
// Client → Server
{type: "input", data: "ls\r"}        // Keyboard input
{type: "resize", cols: 80, rows: 24} // Terminal resize

// Server → Client
{type: "output", data: "..."}        // Terminal output
{type: "exit"}                       // pty process exited
```

### Flow

1. Client opens WebSocket → server spawns `node-pty` running `tmux attach -t session:window.pane`
2. pty stdout → WebSocket `output` messages; WebSocket `input` → pty stdin
3. On disconnect: kill pty process, but NOT the tmux session (tmux persists on its own)

## Reconnection

- Client detects WebSocket close → exponential backoff retry (1s, 2s, 4s... max 30s)
- On reconnect: re-attach to same session; tmux preserves state natively, seamless to user

## Frontend UI

```
┌──────────────────────────────────────────┐
│ Toolbar: [+ New Session]  [Refresh]      │
├──────────────────────────────────────────┤
│ Tabs: [main ×] [dev ×] [build ×]        │
├──────────────────────────────────────────┤
│                                          │
│           xterm.js terminal area         │
│         (fills remaining height)         │
│                                          │
└──────────────────────────────────────────┘
```

### Interactions

- Page load → `GET /api/sessions` → create one Tab per session
- Click Tab → switch to that xterm.js instance; inactive terminals stay connected via WebSocket
- Click × on Tab → close Tab and disconnect WebSocket, do NOT kill session
- Click `+ New Session` → `POST /api/sessions` → create new Tab, auto-switch
- Click `Refresh` → re-fetch session list, sync additions/deletions
- Terminal area auto-resizes with window; sends `resize` message to backend

### Style

- Dark theme, consistent with terminal aesthetics
- Compact tab bar, maximized terminal area
- xterm.js default color scheme
