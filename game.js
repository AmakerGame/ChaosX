(() => {
  if (window.__chaosXInstalled) return;
  window.__chaosXInstalled = true;

  const phrases = {
    ua: ['сторінка пам’ятає', 'тег випав із потоку', 'не той бік розмітки', 'воно рухається між сайтами', 'хтось змінив цей рядок', 'код дивиться у відповідь'],
    en: ['the page remembers', 'a tag fell out of flow', 'wrong side of markup', 'it moves between sites', 'someone changed this line', 'the code is looking back']
  };
  const glyphs = ['⌁', '⟁', '∿', '▓', '⟟', '⋇', '⧖', '⌘'];
  const levels = {
    1: { times: [60, 210, 450, 720], unitMs: 8200, mutation: .55, transfer: [22000, 12000, 6000] },
    2: { times: [45, 150, 330, 540], unitMs: 5000, mutation: .8, transfer: [16000, 8500, 4000] },
    3: { times: [25, 80, 180, 300], unitMs: 3100, mutation: 1.2, transfer: [11000, 5500, 2500] }
  };
  const chapters = {
    ua: [
      'спочатку був лише рядок, якого не пам’ятає ніхто',
      'на іншій відкритій сторінці відгукнувся порожній вузол',
      'фрагмент перейшов межу сайту, але залишив слова позаду',
      'сторінки впізнали одна одну; розмітка почала рухатись',
      'Ядро прокинулося в усіх вкладках одночасно'
    ],
    en: [
      'at first there was only a line no one remembered',
      'an empty node answered from another open page',
      'a fragment crossed the site boundary and left its words behind',
      'the pages recognized each other; the markup began to move',
      'the Core woke in every tab at once'
    ]
  };
  let lang = 'ua', enabled = false, stage = 0, level = 2, pageCount = 1, startedAt = 0;
  let originalTitle = '', oldHtmlStage = null, oldHtmlActive = null, oldHtmlEnding = null, oldHtmlRestoring = null, oldQuake = null;
  let traceNode, coreNode, finalArena, explosionNode, pathNode, pathProgress, glitchNode, timer = 0, phaseTimer = 0, unitTimer = 0, textTimer = 0, traceTimer = 0, fragmentTimer = 0, hazardTimer = 0, scrollFrame = 0;
  const originalTexts = [], originalStyles = [], originalPositions = [], injected = new Set(), units = [], hazards = [];
  let styleMap = new WeakMap(), positionMap = new WeakSet();
  let coreHeld = false, coreDropped = false, explosionShown = false, lastLocalFragment = 0, lastFlash = 0;
  let originalScrollX = 0, originalScrollY = 0, snapshotTaken = false;
  let storyActions = 0, pageClicks = 0, lastActionAt = 0;
  let cursor = { x: 0, y: 0, at: 0 };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

  function random(list) { return list[Math.floor(Math.random() * list.length)]; }
  function storyElapsed() { return Math.max(0, (Date.now() - startedAt) / 1000) + Math.min(60, storyActions * .65); }
  function addInjected(node, parent = document.body) { node.setAttribute('data-chaos-x', ''); parent.append(node); injected.add(node); return node; }
  function svgElement(name, attrs = {}) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }
  function createRoad() {
    const svg = svgElement('svg', { class: 'cx-road', viewBox: '0 0 720 108', role: 'img', 'aria-label': lang === 'ua' ? 'Шлях хаосу до Ядра' : 'Chaos path to the Core' });
    const defs = svgElement('defs');
    const gradient = svgElement('linearGradient', { id: 'cxRoadGlow', x1: '0%', x2: '100%' });
    gradient.append(svgElement('stop', { offset: '0%', 'stop-color': '#7c3aed' }), svgElement('stop', { offset: '60%', 'stop-color': '#e879f9' }), svgElement('stop', { offset: '100%', 'stop-color': '#fb7185' }));
    defs.append(gradient);
    const d = 'M20 74 C70 20 135 100 190 42 S300 95 350 68 S450 8 510 40 S630 100 700 66';
    svg.append(defs, svgElement('path', { class: 'base', d }), svgElement('path', { class: 'trail', d, pathLength: '100' }));
    const points = [[20,74],[190,42],[350,68],[510,40],[700,66]];
    const labels = lang === 'ua' ? ['КОД','ЕХО','ЗСУВ','ЗЛИТТЯ','ЯДРО'] : ['CODE','ECHO','SHIFT','MERGE','CORE'];
    points.forEach(([x,y], i) => {
      const group = svgElement('g', { class: 'cx-waypoint' });
      group.append(svgElement('circle', { cx: x, cy: y, r: i === 4 ? 7 : 4.5 }));
      const label = svgElement('text', { x, y: y - 12 }); label.textContent = labels[i]; group.append(label); svg.append(group);
    });
    pathNode = addInjected(svg);
    pathProgress = svg.querySelector('.trail');
    glitchNode = document.createElement('div'); glitchNode.className = 'cx-glitch'; addInjected(glitchNode);
    renderRoad();
  }
  function renderRoad() {
    if (!pathNode) return;
    const elapsed = storyElapsed();
    const progress = clamp(elapsed / levels[level].times[3], 0, 1);
    pathProgress.style.strokeDashoffset = String(100 - progress * 100);
    pathNode.style.opacity = String(.025 + progress * .92);
    pathNode.style.filter = stage >= 3 ? 'drop-shadow(0 0 16px #e879f9)' : 'drop-shadow(0 0 5px #a21caf)';
    pathNode.querySelectorAll('.cx-waypoint circle').forEach((circle, index) => circle.classList.toggle('done', index / 4 <= progress));
    if (glitchNode) {
      glitchNode.classList.toggle('strong', stage >= 3);
      glitchNode.style.opacity = stage >= 3 ? '.13' : stage >= 2 ? '.055' : stage >= 1 ? '.014' : '0';
    }
  }
  function flashGlitch() {
    if (!glitchNode || stage < 2 || Date.now() - lastFlash < 280) return;
    lastFlash = Date.now();
    glitchNode.classList.remove('flash');
    void glitchNode.offsetWidth;
    glitchNode.classList.add('flash');
    setTimeout(() => glitchNode?.classList.remove('flash'), 240);
  }
  function capturePage() {
    snapshotTaken = true;
    originalTitle = document.title;
    originalScrollX = window.scrollX; originalScrollY = window.scrollY;
    oldHtmlActive = document.documentElement.getAttribute('data-cx-active');
    oldHtmlEnding = document.documentElement.getAttribute('data-cx-ending');
    oldHtmlRestoring = document.documentElement.getAttribute('data-cx-restoring');
    oldHtmlStage = document.documentElement.getAttribute('data-cx-stage');
    oldQuake = document.documentElement.getAttribute('data-cx-quake');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim() || node.nodeValue.trim().length < 3) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || parent.closest('script,style,noscript,textarea,input,select,[contenteditable="true"],[data-chaos-x]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode() && originalTexts.length < 140) {
      const node = walker.currentNode;
      originalTexts.push({ node, value: node.nodeValue });
    }
    const candidates = document.body.querySelectorAll('h1,h2,h3,p,a,button,li,article,section,main,div,img,svg,figure,blockquote');
    for (const node of Array.from(candidates).slice(0, 160)) {
      if (node.closest('[data-chaos-x]')) continue;
      originalStyles.push({ node, style: node.getAttribute('style') }); styleMap.set(node, true);
    }
  }
  function addStyle(node) {
    if (!styleMap.has(node)) {
      originalStyles.push({ node, style: node.getAttribute('style') }); styleMap.set(node, true);
    }
  }
  function scramble(value, amount, seed) {
    if (value.length > 150) return value;
    let out = '';
    for (let i = 0; i < value.length; i++) {
      const ch = value[i];
      out += /[\p{L}\p{N}]/u.test(ch) && ((i * 19 + seed * 7) % 100) < amount * 100
        ? glyphs[(i + seed) % glyphs.length] : ch;
    }
    return out;
  }
  function corruptText() {
    const amount = [0, 0, .025, .09, .24][stage] * levels[level].mutation;
    originalTexts.forEach((entry, i) => {
      if (!entry.node.isConnected) return;
      entry.node.nodeValue = scramble(entry.value, amount * (0.55 + (i % 5) * .1), stage * 23 + i);
    });
    if (stage >= 3 && document.title === originalTitle) document.title = `⌁ ${originalTitle} ⟁`;
  }
  function mutateElement(node, heavy = false) {
    if (!node?.isConnected || node.closest('[data-chaos-x]')) return;
    addStyle(node);
    const spread = (heavy ? 90 : 12 + stage * 18) * levels[level].mutation;
    const dx = (Math.random() - .5) * spread * 2;
    const dy = (Math.random() - .3) * spread;
    const rot = (Math.random() - .5) * (heavy ? 28 : 8 + stage * 8);
    node.style.setProperty('position', 'relative');
    node.style.setProperty('transition', 'transform .65s ease, opacity .65s ease, filter .65s ease');
    node.style.setProperty('transform', `translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px) rotate(${rot.toFixed(1)}deg) scale(${heavy ? .82 + Math.random() * .3 : 1})`);
    if (heavy && Math.random() > .5) node.style.setProperty('opacity', '.45');
    if (stage >= 3 && node.tagName === 'IMG') node.style.setProperty('filter', `hue-rotate(${Math.floor(Math.random() * 270)}deg) contrast(1.25)`);
    if (stage >= 3) flashGlitch();
  }
  function addTrace() {
    if (traceNode?.isConnected) return;
    traceNode = document.createElement('code'); traceNode.className = 'cx-trace';
    traceNode.textContent = '<html> <body> <span>...';
    const anchor = document.querySelector('h1,h2,main,article') || document.body.firstElementChild;
    const parent = anchor?.parentNode;
    if (parent && !traceNode.contains(parent)) parent.insertBefore(traceNode, anchor.nextSibling);
    else document.body.append(traceNode);
    traceNode.setAttribute('data-chaos-x', '');
    injected.add(traceNode);
  }
  function updateTrace() {
    if (!traceNode?.isConnected) return;
    const snippets = [
      `<!-- ${chapters[lang][0]} -->`,
      `<echo>${chapters[lang][1]} ${random(glyphs)}</echo>`,
      `<slot>${chapters[lang][2]} ${random(glyphs)}</slot>`,
      `</section> ${chapters[lang][3]} <div>${random(glyphs)}</div>`,
      `<core state="unstable">${chapters[lang][4]}</core>`
    ];
    traceNode.textContent = snippets[stage];
  }
  function addStrangeText() {
    if (document.querySelectorAll('.cx-insert').length >= 8) return;
    const node = document.createElement('div'); node.className = 'cx-insert';
    const phrase = random(phrases[lang]);
    node.textContent = stage < 3 ? `<!-- ${phrase} ${random(glyphs)} -->` : `${phrase} ${random(glyphs)} ${random(glyphs)}`;
    const targets = Array.from(document.body.querySelectorAll('p,section,article,main,li')).filter(el => !el.closest('[data-chaos-x]'));
    const parent = targets.length ? random(targets) : document.body;
    const container = parent.parentNode || document.body;
    container.insertBefore(node, parent.parentNode ? parent.nextSibling : null);
    node.setAttribute('data-chaos-x', '');
    injected.add(node);
  }
  function shareFragment() {
    if (!enabled || stage < 2) return;
    const cooldown = stage >= 4 ? levels[level].transfer[2] : stage >= 3 ? levels[level].transfer[1] : levels[level].transfer[0];
    if (Date.now() - lastLocalFragment < cooldown) return;
    const candidates = originalStyles.map(entry => entry.node).filter(node => {
      if (!node.isConnected || node.closest('[data-chaos-x]')) return false;
      const tag = node.tagName.toLowerCase();
      if (tag === 'img') return Boolean(node.currentSrc || node.src) && node.getBoundingClientRect().width > 16;
      if (tag === 'svg') return node.getBoundingClientRect().width > 16 && node.querySelector('path,circle,rect,polygon');
      return ['p','h1','h2','h3','li','blockquote','article','section','div','figure'].includes(tag) && (node.innerText || '').trim();
    });
    if (!candidates.length) return;
    const visuals = candidates.filter(node => ['img','svg'].includes(node.tagName.toLowerCase()));
    const source = visuals.length && Math.random() < .78 ? random(visuals) : random(candidates);
    if (!source) return;
    const box = source.getBoundingClientRect(), css = getComputedStyle(source);
    const transparent = css.backgroundColor === 'transparent' || css.backgroundColor === 'rgba(0, 0, 0, 0)';
    const tag = source.tagName.toLowerCase();
    const imageUrl = tag === 'img' ? (source.currentSrc || source.src || '') : '';
    const svgMarkup = tag === 'svg' ? new XMLSerializer().serializeToString(source).slice(0, 12000) : '';
    const fragment = {
      kind: tag === 'img' ? 'image' : tag === 'svg' ? 'svg' : 'text',
      tag,
      imageUrl: /^(https?:|data:image\/(?:png|jpeg|gif|webp);base64,)/i.test(imageUrl) && imageUrl.length < 300000 ? imageUrl : '',
      svgMarkup,
      text: String(source.innerText || source.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160),
      mark: random(glyphs),
      width: clamp(Math.round(box.width), 28, 220), height: clamp(Math.round(box.height), 18, 100),
      color: transparent ? '#31183fcc' : css.backgroundColor,
      textColor: css.color, border: css.borderColor, radius: css.borderRadius,
      fontSize: css.fontSize, fontWeight: css.fontWeight
    };
    lastLocalFragment = Date.now();
    chrome.runtime.sendMessage({ type: 'CX_CARRY_FRAGMENT', fragment, stage, level }).then(result => {
      if (!result?.moved || !source.isConnected) return;
      addStyle(source);
      source.style.setProperty('animation', 'cx-fly-out 2.1s cubic-bezier(.18,.72,.25,1) forwards');
      flashGlitch();
    }).catch(() => {});
  }
  function receiveFragment(fragment = {}) {
    if (!enabled || document.querySelectorAll('.cx-falling').length >= 5) return;
    const node = document.createElement('section');
    node.className = 'cx-falling';
    if (fragment.kind === 'image' && /^(https?:|data:image\/(?:png|jpeg|gif|webp);base64,)/i.test(String(fragment.imageUrl || '')) && String(fragment.imageUrl).length < 300000) {
      const image = document.createElement('img'); image.src = fragment.imageUrl; image.alt = ''; image.referrerPolicy = 'no-referrer'; node.append(image);
    } else if (fragment.kind === 'svg' && typeof fragment.svgMarkup === 'string' && fragment.svgMarkup.length <= 12000) {
      const parsed = new DOMParser().parseFromString(fragment.svgMarkup, 'image/svg+xml');
      const allowedTags = new Set(['svg','g','path','circle','rect','line','polyline','polygon','ellipse','defs','linearGradient','radialGradient','stop']);
      const allowedAttrs = new Set(['viewBox','width','height','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','d','points','fill','fill-rule','stroke','stroke-width','stroke-linecap','stroke-linejoin','opacity','transform','offset','stop-color','stop-opacity','gradientUnits','gradientTransform','preserveAspectRatio']);
      const copySvg = source => {
        if (!allowedTags.has(source.localName)) return null;
        const copy = document.createElementNS('http://www.w3.org/2000/svg', source.localName);
        for (const attr of Array.from(source.attributes)) if (allowedAttrs.has(attr.name) && !/^on/i.test(attr.name)) copy.setAttribute(attr.name, attr.value.slice(0, 3000));
        for (const child of Array.from(source.children)) { const safe = copySvg(child); if (safe) copy.append(safe); }
        return copy;
      };
      const safeSvg = parsed.documentElement.localName === 'svg' && !parsed.querySelector('parsererror') ? copySvg(parsed.documentElement) : null;
      if (safeSvg) node.append(safeSvg);
    }
    if (!node.childNodes.length) {
      const mark = glyphs.includes(fragment.mark) ? fragment.mark : random(glyphs);
      node.textContent = `${String(fragment.text || '').slice(0, 160)} ${mark}`.trim();
    }
    node.style.setProperty('--cx-x', `${Math.random() * 88 + 6}vw`);
    node.style.width = `${clamp(Number(fragment.width) || 90, 28, 220)}px`;
    node.style.height = `${clamp(Number(fragment.height) || 42, 18, 100)}px`;
    if (CSS.supports('color', fragment.color)) node.style.backgroundColor = fragment.color === 'rgba(0, 0, 0, 0)' ? '#31183fcc' : fragment.color;
    if (CSS.supports('color', fragment.textColor)) node.style.color = fragment.textColor;
    if (CSS.supports('color', fragment.border)) node.style.borderColor = fragment.border;
    if (CSS.supports('border-radius', fragment.radius)) node.style.borderRadius = fragment.radius;
    if (CSS.supports('font-size', fragment.fontSize)) node.style.fontSize = fragment.fontSize;
    if (/^(normal|bold|[1-9]00)$/.test(String(fragment.fontWeight))) node.style.fontWeight = fragment.fontWeight;
    addInjected(node);
    setTimeout(() => { node.remove(); injected.delete(node); }, 4200);
    flashGlitch();
  }
  function addUnit() {
    const limit = Math.min(14, Math.max(1, stage) + Math.min(4, pageCount) + stage * 2 + level - 1);
    if (units.length >= limit) return;
    const samples = originalStyles.map(entry => entry.node).filter(node => node.isConnected && !node.closest('[data-chaos-x]') && (node.innerText || '').trim());
    const source = random(samples);
    const tag = source?.tagName?.toLowerCase() || 'node';
    const fragment = (source?.innerText || random(phrases[lang])).replace(/\s+/g, ' ').trim().slice(0, 34);
    const unit = document.createElement('code'); unit.className = 'cx-unit'; unit.textContent = `<${tag}> ${fragment} </${tag}>`;
    addInjected(unit); units.push(unit); moveUnit(unit);
    unit.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      const target = random(originalStyles.map(entry => entry.node).filter(node => node.isConnected && !node.closest('[data-chaos-x]')));
      if (target) mutateElement(target, stage >= 3);
      if (stage >= 3 && target) transplantElement(target);
      unit.remove(); injected.delete(unit); units.splice(units.indexOf(unit), 1); flashGlitch();
    });
  }
  function moveUnit(unit) {
    if (!unit.isConnected) return;
    const x = 8 + Math.random() * Math.max(20, innerWidth - 42);
    const y = 8 + Math.random() * Math.max(20, innerHeight - 42);
    unit.style.transform = `translate(${x}px,${y}px) rotate(${Math.random() * 360}deg) scale(${.7 + Math.random() * .9})`;
    const targets = originalStyles.map(x => x.node).filter(n => n.isConnected && !n.closest('[data-chaos-x]'));
    if (targets.length && Math.random() < .72) mutateElement(random(targets), stage >= 2);
  }
  function summon(amount = 1) { for (let i = 0; i < amount; i++) addUnit(); }
  function attack() {
    if (!enabled) return;
    summon();
    units.forEach(moveUnit);
    const targets = originalStyles.map(x => x.node).filter(n => n.isConnected && !n.closest('[data-chaos-x]'));
    for (let i = 0; i < Math.min(stage + 1, targets.length); i++) mutateElement(random(targets), stage >= 3);
    if (stage >= 3) transplantElement(random(targets));
    addStrangeText();
  }
  function transplantElement(node) {
    if (!node?.isConnected || positionMap.has(node) || node.closest('[data-chaos-x]')) return;
    const destinations = Array.from(document.body.querySelectorAll('main,article,section,div,ul,ol'))
      .filter(target => target !== node && !node.contains(target) && !target.contains(node) && !target.closest('[data-chaos-x]'));
    if (!destinations.length) return;
    const destination = random(destinations);
    const record = { node, parent: node.parentNode, next: node.nextSibling };
    originalPositions.push(record); positionMap.add(node);
    const reference = destination.children.length > 1 ? destination.children[Math.floor(Math.random() * destination.children.length)] : null;
    destination.insertBefore(node, reference);
    mutateElement(node, true); flashGlitch();
  }
  function quake() {
    const root = document.documentElement;
    root.setAttribute('data-cx-quake', String(Date.now()));
    const targets = originalStyles.map(x => x.node).filter(n => n.isConnected && !n.closest('[data-chaos-x]'));
    const amount = Math.min(targets.length, stage >= 4 ? 10 : 2);
    for (let i = 0; i < amount; i++) mutateElement(random(targets), true);
    if (stage >= 3 && targets.length) transplantElement(random(targets));
    units.forEach(moveUnit);
  }
  function updateStage(value) {
    stage = clamp(Number(value) || 0, 0, 4);
    document.documentElement.setAttribute('data-cx-stage', String(stage));
    corruptText();
    updateTrace();
    if (stage === 1) summon(1);
    if (stage === 2) { summon(2); addStrangeText(); }
    if (stage === 3) {
      summon(3);
      const candidates = originalStyles.filter(entry => entry.node.isConnected);
      if (candidates.length) mutateElement(random(candidates).node, false);
    }
    if (stage === 4) { summon(5); createCore(); }
    renderRoad();
  }
  function nextPagePhase() {
    if (!enabled || !startedAt) return;
    const elapsed = storyElapsed();
    const [echo, fracture, merge, core] = levels[level].times;
    const next = elapsed >= core ? 4 : elapsed >= merge ? 3 : elapsed >= fracture ? 2 : elapsed >= echo ? 1 : 0;
    if (next > stage) chrome.storage.local.set({ cxStage: next });
  }
  function createCore() {
    if (coreNode?.isConnected) return;
    if (!finalArena) createFinalArena();
    coreNode = document.createElement('div'); coreNode.className = 'cx-core'; coreNode.textContent = '◈';
    coreNode.setAttribute('aria-label', lang === 'ua' ? 'Схопи й відпусти Ядро, щоб воно впало' : 'Grab and release the Core to drop it');
    addInjected(coreNode, finalArena);
    coreNode.addEventListener('pointerdown', coreDown);
    coreNode.addEventListener('pointermove', coreMove);
    coreNode.addEventListener('pointerup', coreUp);
    coreNode.addEventListener('pointercancel', () => { coreHeld = false; });
    setTimeout(() => finalArena?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 500);
  }
  function createFinalArena() {
    finalArena = document.createElement('section');
    finalArena.className = 'cx-final-arena';
    finalArena.setAttribute('aria-label', lang === 'ua' ? 'Фінальна арена біля Ядра' : 'Final arena by the Core');
    for (const layer of ['water','fire','mirror']) {
      const effect = document.createElement('div'); effect.className = `cx-final-${layer}`; finalArena.append(effect);
    }
    const route = document.createElement('div'); route.className = 'cx-descent-route';
    for (let i = 0; i < 10; i++) {
      const marker = document.createElement('span'); marker.className = 'cx-route-marker';
      marker.style.top = `${4 + i * 9.4}%`;
      marker.dataset.index = String(i);
      marker.textContent = `0${i + 1} // ${random(glyphs)}`;
      route.append(marker);
    }
    finalArena.append(route);
    const samples = originalTexts.map(entry => entry.value.replace(/\s+/g, ' ').trim()).filter(text => text.length > 12);
    for (let i = 0; i < 10; i++) {
      const floor = document.createElement('section'); floor.className = 'cx-descent-floor';
      if (i % 2) floor.classList.add('right');
      floor.style.setProperty('--cx-floor', String(i));
      floor.dataset.depth = String(i + 1);
      const code = document.createElement('small'); code.textContent = `<section depth="${String(i + 1).padStart(2, '0')}">`;
      const article = document.createElement('article');
      const heading = document.createElement('h2');
      heading.textContent = scramble((samples[(i * 3) % Math.max(samples.length, 1)] || chapters[lang][i % chapters[lang].length]).slice(0, 100), .025 + i * .07, i * 7 + 3);
      const paragraph = document.createElement('p');
      paragraph.textContent = scramble((samples[(i * 3 + 1) % Math.max(samples.length, 1)] || chapters[lang][(i + 1) % chapters[lang].length]).slice(0, 140), .015 + i * .075, i * 11 + 5);
      const fragment = document.createElement('pre');
      fragment.textContent = `</${random(['article','main','section','div'])}>  ${random(glyphs)}  0x${(i + 16).toString(16).toUpperCase()}`;
      article.append(heading, paragraph, fragment);
      floor.append(code, article);
      finalArena.append(floor);
    }
    const trace = document.createElement('pre'); trace.className = 'cx-final-code';
    trace.textContent = lang === 'ua' ? '<body> 0xFF // розмітка падає\n<mirror> відблиск не збігається\n<core> схопи → відпусти → впаде' : '<body> 0xFF // markup falling\n<mirror> reflection mismatch\n<core> grab → release → fall';
    finalArena.append(trace);
    addInjected(finalArena);
    renderDescentProgress();
    hazardTimer = setInterval(() => { if (enabled && stage >= 4) addHazard(); }, 470);
  }
  function renderDescentProgress() {
    if (!finalArena?.isConnected) return;
    const progress = clamp(-finalArena.getBoundingClientRect().top / finalArena.offsetHeight, 0, 1);
    const route = finalArena.querySelector('.cx-descent-route');
    route?.style.setProperty('--cx-route-progress', `${progress * 100}%`);
    route?.querySelectorAll('.cx-route-marker').forEach(marker => marker.classList.toggle('passed', Number(marker.dataset.index) / 10 <= progress));
  }
  function onPageScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; renderDescentProgress(); });
  }
  function addHazard() {
    if (!finalArena?.isConnected || hazards.length >= 22) return;
    const hazard = document.createElement('i'); hazard.className = 'cx-hazard';
    hazard.textContent = random(['</div>','0x7F','<virus/>','###','10110','{null}']);
    hazard.style.setProperty('--cx-x', `${Math.random() * 92 + 4}%`);
    const viewY = finalArena.getBoundingClientRect().top;
    hazard.style.top = `${clamp(-viewY - 80 + Math.random() * 100, 0, finalArena.offsetHeight - innerHeight)}px`;
    hazard.style.setProperty('--cx-delay', `${Math.random() * .35}s`);
    hazard.style.setProperty('--cx-speed', `${3.4 + Math.random() * 2.8}s`);
    addInjected(hazard, finalArena); hazards.push(hazard);
    const remove = () => { hazard.remove(); injected.delete(hazard); const at = hazards.indexOf(hazard); if (at >= 0) hazards.splice(at, 1); };
    hazard.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, 7500);
  }
  function coreDown(event) {
    if (coreDropped) return;
    coreHeld = true;
    coreNode.setPointerCapture(event.pointerId); event.preventDefault();
  }
  function coreMove(event) {
    if (!coreHeld || !finalArena) return;
    const rect = finalArena.getBoundingClientRect();
    coreNode.style.left = `${clamp(event.clientX - rect.left, 34, rect.width - 34)}px`;
    coreNode.style.top = `${clamp(event.clientY - rect.top, 34, finalArena.offsetHeight - 34)}px`;
    coreNode.style.transform = 'translate(-50%,-50%) scale(1.12)';
  }
  function coreUp(event) {
    if (!coreHeld || coreDropped || !finalArena) return;
    coreHeld = false;
    coreDropped = true;
    const rect = finalArena.getBoundingClientRect(), current = coreNode.getBoundingClientRect();
    coreNode.style.left = `${current.left - rect.left + current.width / 2}px`;
    coreNode.style.top = `${current.top - rect.top + current.height / 2}px`;
    clearInterval(phaseTimer);
    const fall = coreNode.animate([
      { top: coreNode.style.top, transform: 'translate(-50%,-50%) rotate(0) scale(1)', opacity: 1 },
      { top: `${finalArena.offsetHeight - 68}px`, transform: 'translate(-50%,-50%) rotate(900deg) scale(.3)', opacity: .2 }
    ], { duration: 1250, easing: 'cubic-bezier(.58,0,.94,.35)', fill: 'forwards' });
    fall.onfinish = () => chrome.runtime.sendMessage({ type: 'CX_GLOBAL_EXPLODE' }).catch(() => {});
  }
  function showExplosion() {
    if (explosionShown) return;
    explosionShown = true;
    document.documentElement.setAttribute('data-cx-ending', '');
    finalArena?.classList.add('detonating');
    explosionNode = document.createElement('div'); explosionNode.className = 'cx-explosion';
    const flare = document.createElement('b'); flare.className = 'cx-explosion-flare'; explosionNode.append(flare);
    for (let i = 0; i < 30; i++) {
      const spark = document.createElement('i'); spark.className = 'cx-spark';
      spark.style.setProperty('--cx-angle', `${i * 12 + Math.random() * 7}deg`);
      spark.style.setProperty('--cx-distance', `${38 + Math.random() * 60}vw`);
      spark.style.setProperty('--cx-hue', `${Math.floor(Math.random() * 70 + 10)}deg`);
      explosionNode.append(spark);
    }
    addInjected(explosionNode);
    setTimeout(() => {
      document.documentElement.removeAttribute('data-cx-ending');
      document.documentElement.setAttribute('data-cx-restoring', '');
      finalArena?.classList.remove('detonating');
    }, 1350);
    setTimeout(() => chrome.runtime.sendMessage({ type: 'CX_GLOBAL_STOP', reason: 'win' }).catch(() => {}), 4100);
  }
  function onMouseMove(event) {
    cursor = { x: event.clientX, y: event.clientY, at: Date.now() };
    for (const hazard of hazards) {
      const box = hazard.getBoundingClientRect(), dx = box.left + box.width / 2 - event.clientX, dy = box.top + box.height / 2 - event.clientY;
      const distance = Math.hypot(dx, dy);
      if (distance < 86) {
        hazard.style.setProperty('--cx-dodge-x', `${dx / (distance || 1) * 72}px`);
        hazard.style.setProperty('--cx-dodge-y', `${dy / (distance || 1) * 72}px`);
        hazard.classList.add('evade');
      }
    }
  }
  function onPageClick(event) {
    if (!enabled || stage < 1) return;
    const raw = event.target instanceof Element ? event.target : event.target?.parentElement;
    if (raw?.closest('[data-chaos-x]')) return;
    const target = raw?.closest('h1,h2,h3,p,a,button,li,article,section,main,div,img,figure,blockquote') || raw;
    if (!target?.isConnected || target.closest?.('[data-chaos-x]')) return;
    if (Date.now() - lastActionAt > 350) {
      lastActionAt = Date.now(); pageClicks++;
      if (pageClicks % 4 === 0) chrome.runtime.sendMessage({ type: 'CX_ACTION', amount: 1 });
    }
    mutateElement(target, stage >= 3);
    if (stage >= 2 && Math.random() < .18 * levels[level].mutation) transplantElement(target);
    if (stage >= 3) flashGlitch();
    renderRoad();
  }
  function start(config = {}) {
    if (enabled || !document.body || location.protocol === 'chrome-extension:') return;
    enabled = true; lang = config.lang === 'en' ? 'en' : 'ua'; stage = clamp(Number(config.stage) || 0, 0, 4);
    level = clamp(Number(config.level) || 2, 1, 3); styleMap = new WeakMap(); positionMap = new WeakSet(); lastLocalFragment = 0;
    storyActions = Number(config.actions) || 0; pageClicks = 0; lastActionAt = 0;
    pageCount = Math.max(1, Number(config.pageCount) || 1); startedAt = Number(config.startedAt) || Date.now();
    capturePage();
    document.documentElement.setAttribute('data-cx-active', '');
    addTrace();
    updateStage(stage);
    document.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('click', onPageClick, true);
    document.addEventListener('scroll', onPageScroll, { passive: true });
    unitTimer = setInterval(() => {
      if (!enabled) return;
      if (stage >= 1 && Math.random() < .35) addUnit();
      if (units.length) moveUnit(random(units));
      if (stage >= 2 && Math.random() < .08 * levels[level].mutation) attack();
      if (stage >= 3 && Math.random() < .035 * levels[level].mutation) quake();
    }, levels[level].unitMs);
    textTimer = setInterval(() => { if (enabled && stage >= 2) addStrangeText(); }, Math.round(26000 / level));
    traceTimer = setInterval(() => { if (enabled) updateTrace(); }, Math.round(8000 / level));
    fragmentTimer = setInterval(shareFragment, 3000);
    createRoad();
    timer = setInterval(() => { nextPagePhase(); renderRoad(); }, 1600);
  }
  function restore() {
    if (!snapshotTaken) return;
    enabled = false;
    clearInterval(timer); clearInterval(phaseTimer); clearInterval(unitTimer); clearInterval(textTimer); clearInterval(traceTimer); clearInterval(fragmentTimer);
    clearInterval(hazardTimer);
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('click', onPageClick, true);
    document.removeEventListener('scroll', onPageScroll);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    for (let i = originalPositions.length - 1; i >= 0; i--) {
      const record = originalPositions[i];
      if (record.node.isConnected && record.parent?.isConnected) record.parent.insertBefore(record.node, record.next?.parentNode === record.parent ? record.next : null);
    }
    originalTexts.forEach(({ node, value }) => { if (node.isConnected) node.nodeValue = value; });
    originalStyles.forEach(({ node, style }) => {
      if (!node.isConnected) return;
      if (style === null) node.removeAttribute('style'); else node.setAttribute('style', style);
    });
    if (oldHtmlStage === null) document.documentElement.removeAttribute('data-cx-stage'); else document.documentElement.setAttribute('data-cx-stage', oldHtmlStage);
    if (oldHtmlActive === null) document.documentElement.removeAttribute('data-cx-active'); else document.documentElement.setAttribute('data-cx-active', oldHtmlActive);
    if (oldHtmlEnding === null) document.documentElement.removeAttribute('data-cx-ending'); else document.documentElement.setAttribute('data-cx-ending', oldHtmlEnding);
    if (oldHtmlRestoring === null) document.documentElement.removeAttribute('data-cx-restoring'); else document.documentElement.setAttribute('data-cx-restoring', oldHtmlRestoring);
    if (oldQuake === null) document.documentElement.removeAttribute('data-cx-quake'); else document.documentElement.setAttribute('data-cx-quake', oldQuake);
    document.title = originalTitle;
    injected.forEach(node => node.remove()); injected.clear();
    originalTexts.length = 0; originalStyles.length = 0; originalPositions.length = 0; units.length = 0;
    traceNode = coreNode = finalArena = explosionNode = pathNode = pathProgress = glitchNode = null;
    coreHeld = coreDropped = explosionShown = false; hazards.length = 0;
    window.scrollTo({ left: originalScrollX, top: originalScrollY, behavior: 'smooth' });
    snapshotTaken = false;
  }
  chrome.runtime.onMessage.addListener((msg, sender, respond) => {
    if (msg.type === 'CX_START') { start(msg); respond?.({ running: true }); }
    else if (msg.type === 'CX_STOP') { restore(); respond?.({ running: false }); }
    else if (msg.type === 'CX_RECEIVE_FRAGMENT') { receiveFragment(msg.fragment); respond?.({ ok: enabled }); }
    else if (msg.type === 'CX_EXPLOSION') { showExplosion(); respond?.({ ok: true }); }
    else if (msg.type === 'CX_CONFIG') {
      pageCount = Math.max(1, Number(msg.pageCount) || pageCount);
      if (msg.lang) lang = msg.lang;
      respond?.({ running: enabled });
    }
    else if (msg.type === 'CX_STATUS') respond?.({ running: enabled });
  });
  chrome.storage.local.get(['cxEnabled','cxStage','cxLang','cxLevel','cxPageCount','cxStartedAt','cxActions']).then(data => {
    if (data.cxEnabled) start({ stage: data.cxStage, lang: data.cxLang, level: data.cxLevel, pageCount: data.cxPageCount, startedAt: data.cxStartedAt, actions: data.cxActions });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.cxEnabled?.newValue === false) restore();
    if (changes.cxEnabled?.newValue === true && !enabled) start({ stage: changes.cxStage?.newValue, lang: changes.cxLang?.newValue, level: changes.cxLevel?.newValue, pageCount, startedAt: changes.cxStartedAt?.newValue, actions: changes.cxActions?.newValue });
    if (changes.cxStage && enabled && Number(changes.cxStage.newValue) !== stage) updateStage(changes.cxStage.newValue);
    if (changes.cxPageCount && enabled) pageCount = Math.max(1, Number(changes.cxPageCount.newValue) || 1);
    if (changes.cxLang && enabled) lang = changes.cxLang.newValue === 'en' ? 'en' : 'ua';
    if (changes.cxLevel && enabled) level = clamp(Number(changes.cxLevel.newValue) || level, 1, 3);
    if (changes.cxActions && enabled) { storyActions = Number(changes.cxActions.newValue) || 0; renderRoad(); }
  });
})();
