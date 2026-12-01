const eligible = (tab) => tab.id != null && /^https?:\/\//i.test(tab.url || '');

let updateTimer = 0;
let lastFragmentAt = 0;
let actionQueue = Promise.resolve();
function schedulePagesUpdate() {
  clearTimeout(updateTimer);
  updateTimer = setTimeout(() => { void updatePages(); }, 140);
}

async function updatePages() {
  const tabs = (await chrome.tabs.query({})).filter(eligible);
  const pages = tabs.map((tab) => ({
    id: tab.id,
    title: (tab.title || new URL(tab.url).hostname).slice(0, 46),
    url: tab.url,
    active: Boolean(tab.active)
  }));
  const previous = await chrome.storage.local.get('cxTabs');
  if (JSON.stringify(previous.cxTabs || []) === JSON.stringify(pages)) return;
  await chrome.storage.local.set({ cxTabs: pages, cxPageCount: pages.length });
  await Promise.allSettled(tabs.map((tab) => chrome.tabs.sendMessage(tab.id, {
    type: 'CX_CONFIG', tabs: pages, pageCount: pages.length
  })));
}

chrome.runtime.onInstalled.addListener(updatePages);
chrome.runtime.onStartup.addListener(updatePages);
chrome.tabs.onCreated.addListener(schedulePagesUpdate);
chrome.tabs.onRemoved.addListener(schedulePagesUpdate);
chrome.tabs.onActivated.addListener(schedulePagesUpdate);
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === 'complete' || change.title || change.url) schedulePagesUpdate();
});

chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (msg.type === 'CX_ACTION') {
    const amount = Math.max(1, Math.min(3, Number(msg.amount) || 1));
    actionQueue = actionQueue.catch(() => {}).then(async () => {
      const { cxActions = 0 } = await chrome.storage.local.get('cxActions');
      await chrome.storage.local.set({ cxActions: Number(cxActions) + amount });
    });
    actionQueue.then(() => respond({ ok: true }), () => respond({ ok: false }));
    return true;
  }
  if (msg.type === 'CX_ACTIVATE_TAB') {
    chrome.tabs.update(msg.tabId, { active: true }).then(() => respond({ ok: true })).catch(() => respond({ ok: false }));
    return true;
  }
  if (msg.type === 'CX_SET_STAGE') {
    chrome.storage.local.set({ cxStage: Math.max(0, Math.min(4, Number(msg.stage) || 0)) }).then(() => respond({ ok: true }));
    return true;
  }
  if (msg.type === 'CX_CARRY_FRAGMENT') {
    const stage = Number(msg.stage) || 0;
    const level = Math.max(1, Math.min(3, Number(msg.level) || 2));
    const base = stage >= 4 ? 2500 : stage >= 3 ? 5500 : 10000;
    const cooldown = Math.round(base * (level === 1 ? 1.4 : level === 2 ? 1 : .7));
    if (Date.now() - lastFragmentAt < cooldown) { respond({ moved: false }); return; }
    chrome.tabs.query({}).then((tabs) => {
      const destinations = tabs.filter(tab => eligible(tab) && tab.id !== sender.tab?.id);
      if (!destinations.length) return respond({ moved: false });
      const destination = destinations[Math.floor(Math.random() * destinations.length)];
      lastFragmentAt = Date.now();
      chrome.tabs.sendMessage(destination.id, { type: 'CX_RECEIVE_FRAGMENT', fragment: msg.fragment || {} })
        .then(result => respond({ moved: Boolean(result?.ok) })).catch(() => respond({ moved: false }));
    });
    return true;
  }
  if (msg.type === 'CX_GLOBAL_STOP') {
    chrome.storage.local.set({ cxEnabled: false }).then(async () => {
      const tabs = (await chrome.tabs.query({})).filter(eligible);
      await Promise.allSettled(tabs.map((tab) => chrome.tabs.sendMessage(tab.id, { type: 'CX_STOP' })));
      respond({ ok: true });
    });
    return true;
  }
  if (msg.type === 'CX_GLOBAL_EXPLODE') {
    chrome.tabs.query({}).then(async (tabs) => {
      const pages = tabs.filter(eligible);
      await Promise.allSettled(pages.map((tab) => chrome.tabs.sendMessage(tab.id, { type: 'CX_EXPLOSION' })));
      respond({ ok: true, pages: pages.length });
    }).catch(() => respond({ ok: false }));
    return true;
  }
  if (msg.type === 'CX_REFRESH_PAGES') {
    updatePages().then(() => respond({ ok: true }));
    return true;
  }
});
