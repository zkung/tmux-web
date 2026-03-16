import { fetchSessions, createSession } from './api.js';
import { createTerminal } from './terminal.js';
import { addTab, findTab, getAllTabs, fitAll, getActiveTab } from './tabs.js';

async function loadSessions() {
  try {
    const sessions = await fetchSessions();

    for (const s of sessions) {
      if (!findTab(s.name)) {
        const conn = createTerminal(s.name);
        addTab(s.name, conn);
      }
    }

    if (sessions.length === 0 && getAllTabs().length === 0) {
      console.log('No tmux sessions. Click "+ New Session" to create one.');
    }
  } catch (err) {
    console.error('Failed to load sessions:', err);
  }
}

function init() {
  document.getElementById('btn-new-session')!.addEventListener('click', async () => {
    try {
      const { name } = await createSession();
      const conn = createTerminal(name);
      addTab(name, conn);
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  });

  document.getElementById('btn-refresh')!.addEventListener('click', () => {
    loadSessions();
  });

  let resizeTimer: number;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const active = getActiveTab();
      if (active) active.conn.fit();
    }, 100);
  });

  loadSessions();
}

init();
