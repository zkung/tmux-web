import type { TerminalConnection } from './terminal.js';

export interface Tab {
  session: string;
  tabElement: HTMLDivElement;
  conn: TerminalConnection;
}

const tabs: Tab[] = [];
let activeTab: Tab | null = null;

const tabBar = () => document.getElementById('tab-bar')!;
const container = () => document.getElementById('terminal-container')!;

export function getActiveTab(): Tab | null {
  return activeTab;
}

export function getAllTabs(): Tab[] {
  return tabs;
}

export function findTab(session: string): Tab | undefined {
  return tabs.find(t => t.session === session);
}

export function addTab(session: string, conn: TerminalConnection): Tab {
  const existing = findTab(session);
  if (existing) {
    switchTo(existing);
    return existing;
  }

  const el = document.createElement('div');
  el.className = 'tab';
  el.innerHTML = `<span class="label">${session}</span><span class="close">&times;</span>`;

  const tab: Tab = { session, tabElement: el, conn };

  el.querySelector('.label')!.addEventListener('click', () => switchTo(tab));
  el.querySelector('.close')!.addEventListener('click', (e) => {
    e.stopPropagation();
    removeTab(tab);
  });

  tabs.push(tab);
  tabBar().appendChild(el);
  container().appendChild(conn.element);

  switchTo(tab);
  return tab;
}

export function removeTab(tab: Tab) {
  const idx = tabs.indexOf(tab);
  if (idx === -1) return;

  tab.conn.destroy();
  tab.tabElement.remove();
  tabs.splice(idx, 1);

  if (activeTab === tab) {
    activeTab = null;
    if (tabs.length > 0) {
      switchTo(tabs[Math.min(idx, tabs.length - 1)]);
    }
  }
}

function switchTo(tab: Tab) {
  if (activeTab) {
    activeTab.tabElement.classList.remove('active');
    activeTab.conn.element.classList.remove('active');
  }
  activeTab = tab;
  tab.tabElement.classList.add('active');
  tab.conn.element.classList.add('active');
  tab.conn.focus();
}

export function fitAll() {
  for (const tab of tabs) {
    tab.conn.fit();
  }
}
