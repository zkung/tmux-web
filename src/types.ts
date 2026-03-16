export interface TmuxPane {
  index: number;
  active: boolean;
  title: string;
}

export interface TmuxWindow {
  index: number;
  name: string;
  active: boolean;
  panes: TmuxPane[];
}

export interface TmuxSession {
  name: string;
  windows: TmuxWindow[];
  attached: boolean;
}

// WebSocket messages: client -> server
export type ClientMessage =
  | { type: 'input'; data: string }
  | { type: 'resize'; cols: number; rows: number };

// WebSocket messages: server -> client
export type ServerMessage =
  | { type: 'output'; data: string }
  | { type: 'exit' };
