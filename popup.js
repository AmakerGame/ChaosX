const copy = {
  ua: {
    subtitle: 'Гра змінює саму сторінку', on: 'Сюжет триває', off: 'Хаос зупинено', start: 'Почати сюжет', stop: 'Зупинити й відновити',
    pages: 'пов’язаних сторінок', phase: 'глава', choose: 'ОБЕРИ РІВЕНЬ ПЕРЕД СТАРТОМ',
    names: ['Відлуння','Розлом','Сингулярність'], desc: ['Повільний сюжет · 12 хв','Звичайний темп · 9 хв','Швидкий хаос · 5 хв'],
    hint: 'Відкриті сайти ділять один сюжет. Зупинка відновить їх.'
  },
  en: {
    subtitle: 'The game reshapes the page itself', on: 'Story in progress', off: 'Chaos is stopped', start: 'Start story', stop: 'Stop and restore',
    pages: 'connected pages', phase: 'chapter', choose: 'CHOOSE A LEVEL BEFORE STARTING',
    names: ['Echo','Rift','Singularity'], desc: ['Slow story · 12 min','Steady pace · 9 min','Fast chaos · 5 min'],
    hint: 'Open sites share one story. Stop restores them all.'
  }
};
const $ = id => document.getElementById(id);
let lang = 'ua', enabled = false, count = 0, stage = 0, level = 2, selected = 2;
function render() {
  const t = copy[lang];
  document.documentElement.lang = lang === 'ua' ? 'uk' : 'en';
  $('subtitle').textContent = t.subtitle;
  $('status').textContent = enabled ? `${t.on} · ${count} ${t.pages} · ${t.phase} ${stage + 1}/5` : `${t.off} · ${count} ${t.pages}`;
  $('status').classList.toggle('running', enabled);
  $('level-label').textContent = enabled ? (lang === 'ua' ? `АКТИВНИЙ РІВЕНЬ ${level}` : `ACTIVE LEVEL ${level}`) : t.choose;
  $('toggle').textContent = enabled ? t.stop : t.start;
  $('hint').textContent = t.hint;
  $('ua').setAttribute('aria-pressed', String(lang === 'ua'));
  $('en').setAttribute('aria-pressed', String(lang === 'en'));
  for (let i = 1; i <= 3; i++) {
    $(`level${i}-name`).textContent = t.names[i - 1];
    $(`level${i}-desc`).textContent = t.desc[i - 1];
    const button = document.querySelector(`[data-level="${i}"]`);
    button.classList.toggle('selected', selected === i);
    button.disabled = enabled;
  }
}
async function refresh() {
  const [tabs, data] = await Promise.all([
    chrome.tabs.query({}),
    chrome.storage.local.get(['cxEnabled','cxStage','cxLang','cxLevel','cxSelectedLevel'])
  ]);
  count = tabs.filter(tab => /^https?:\/\//i.test(tab.url || '')).length;
  enabled = Boolean(data.cxEnabled);
  stage = Math.max(0, Math.min(4, Number(data.cxStage) || 0));
  lang = data.cxLang === 'en' ? 'en' : 'ua';
  level = Math.max(1, Math.min(3, Number(data.cxLevel) || 2));
  selected = Math.max(1, Math.min(3, Number(data.cxSelectedLevel) || level));
  render();
}
async function selectLevel(value) {
  if (enabled) return;
  selected = value;
  await chrome.storage.local.set({ cxSelectedLevel: selected });
  render();
}
async function chooseLanguage(value) {
  lang = value;
  await chrome.storage.local.set({ cxLang: value });
  render();
}
async function toggle() {
  $('toggle').disabled = true;
  try {
    if (enabled) {
      await chrome.runtime.sendMessage({ type: 'CX_GLOBAL_STOP', reason: 'stop' });
      enabled = false;
    } else {
      enabled = true; level = selected; stage = 0;
      const [tabs] = await Promise.all([chrome.tabs.query({})]);
      count = tabs.filter(tab => /^https?:\/\//i.test(tab.url || '')).length;
      await chrome.storage.local.set({
        cxEnabled: true, cxStage: 0, cxLevel: level, cxSelectedLevel: level,
        cxLang: lang, cxStartedAt: Date.now(), cxPageCount: count, cxActions: 0
      });
      await chrome.runtime.sendMessage({ type: 'CX_REFRESH_PAGES' });
    }
    await refresh();
  } catch {
    $('status').textContent = lang === 'ua' ? 'Не вдалося запустити сюжет.' : 'Could not start the story.';
  } finally {
    $('toggle').disabled = false;
  }
}
document.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => selectLevel(Number(button.dataset.level))));
$('ua').addEventListener('click', () => chooseLanguage('ua'));
$('en').addEventListener('click', () => chooseLanguage('en'));
$('toggle').addEventListener('click', toggle);
refresh();
