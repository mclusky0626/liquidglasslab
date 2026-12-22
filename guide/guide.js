/* Liquid Glass 가이드 — 장 이동, 트랙 전환, 코드 블록, 실행 예제, SwiftUI 미리보기 */
(() => {
  'use strict';

  const root = document.documentElement;
  // 거울 방식(Safari)에서는 유리 안에 복제본이 생기므로 복제본 속 요소는 찾지 않습니다
  const real = (n) => !n.closest('.lg-mirror');
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s)).filter(real);
  const $ = (s, r = document) => $$(s, r)[0] || null;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem('lg-guide:' + key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try { localStorage.setItem('lg-guide:' + key, JSON.stringify(value)); } catch (e) { /* 저장소를 못 쓰면 기억하지 않습니다 */ }
    },
  };

  const LANG = { html: 'xml', xml: 'xml', css: 'css', javascript: 'javascript', js: 'javascript', swift: 'swift' };
  const LABEL = { html: 'HTML', xml: 'XML', css: 'CSS', javascript: 'JS', js: 'JS', swift: 'Swift' };
  const SVG = {
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    run: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ---------- 공용: 알림 · 복사 ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = 'none';
    void t.offsetWidth;
    t.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  function selectText(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function copy(text, btn, fallbackEl) {
    const label = btn.querySelector('span');
    const done = () => {
      btn.classList.add('is-done');
      if (label) label.textContent = '복사됨';
      setTimeout(() => {
        btn.classList.remove('is-done');
        if (label) label.textContent = '복사';
      }, 1600);
    };
    const fail = () => {
      if (fallbackEl) selectText(fallbackEl);
      toast('코드를 선택했습니다. ⌘C 또는 Ctrl+C로 복사하세요');
    };
    try {
      navigator.clipboard.writeText(text).then(done, fail);
    } catch (e) {
      fail();
    }
  }

  /* ---------- 코드 ---------- */
  function dedent(text) {
    const lines = text.replace(/\t/g, '  ').split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length);
    const cut = indents.length ? Math.min(...indents) : 0;
    return lines.map((l) => l.slice(cut)).join('\n');
  }

  function highlight(code, lang) {
    const hl = window.hljs;
    const name = LANG[lang] || lang;
    if (hl && name && hl.getLanguage(name)) {
      try { return hl.highlight(code, { language: name, ignoreIllegals: true }).value; } catch (e) { /* 아래로 */ }
    }
    return esc(code);
  }

  const frag = (id) => {
    const el = document.getElementById(id);
    return el ? dedent(el.textContent) : '';
  };
  const compose = (ids) => (ids || '').split(/\s+/).filter(Boolean).map(frag).join('\n\n');

  function codeBlock({ code, lang, file, decl }) {
    const fig = document.createElement('figure');
    fig.className = 'code' + (decl ? ' code--decl' : '');
    fig.innerHTML =
      '<div class="code__bar">' +
      (file ? `<span class="code__file">${esc(file)}</span>` : '') +
      `<span class="code__lang" data-lang="${esc(lang)}">${esc(LABEL[lang] || lang)}</span>` +
      `<button class="copy-btn" type="button" aria-label="코드 복사">${SVG.copy}<span>복사</span></button>` +
      '</div>' +
      `<pre tabindex="0" aria-label="${esc((LABEL[lang] || lang) + ' 코드')}"><code class="hljs"></code></pre>`;
    fig.querySelector('code').innerHTML = highlight(code, lang);
    const pre = fig.querySelector('pre');
    fig.querySelector('.copy-btn').addEventListener('click', (e) => copy(code, e.currentTarget, pre));
    return fig;
  }

  function fullDocument(parts) {
    const indent = (s, n) => s.split('\n').map((l) => (l ? ' '.repeat(n) + l : l)).join('\n');
    return [
      '<!doctype html>',
      '<html lang="ko">',
      '<head>',
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      '  <title>Liquid Glass</title>',
      '  <style>',
      indent(parts.css, 4),
      '  </style>',
      '</head>',
      '<body>',
      indent(parts.html, 2),
      parts.js ? '\n  <script>\n' + indent(parts.js, 4) + '\n  </' + 'script>' : '',
      '</body>',
      '</html>',
    ].join('\n');
  }

  function renderCode() {
    $$('script.src').forEach((s) => {
      const fig = codeBlock({
        code: dedent(s.textContent),
        lang: s.dataset.lang,
        file: s.classList.contains('src--decl') ? '선언' : s.dataset.file,
        decl: s.classList.contains('src--decl'),
      });
      s.after(fig);
    });
    $$('.src-compose').forEach((box) => {
      const parts = { html: compose(box.dataset.html), css: compose(box.dataset.css), js: compose(box.dataset.js) };
      box.replaceWith(codeBlock({ code: fullDocument(parts), lang: 'html', file: box.dataset.file }));
    });
  }

  /* ---------- 실행 예제 ---------- */
  // 예제 코드는 사진을 파일 이름으로만 적습니다(복사해 가도 그대로 쓰도록).
  // 미리보기를 실행할 때만 이 사이트의 assets 폴더 주소로 바꿔 넣습니다.
  const ASSETS = new URL(document.body.dataset.assets || '../assets/', location.href).href;
  const withAssets = (css) => css.replace(/url\("([\w-]+\.(?:jpe?g|png|webp))"\)/g, (m, f) => `url("${ASSETS}${f}")`);
  let pgCount = 0;
  function buildPlayground(pg) {
    const parts = { html: compose(pg.dataset.html), css: compose(pg.dataset.css), js: compose(pg.dataset.js) };
    const original = Object.assign({}, parts);
    const tabs = ['html', 'css', 'js'].filter((k) => parts[k]);
    let current = pg.dataset.tab && parts[pg.dataset.tab] ? pg.dataset.tab : tabs[0];
    let editing = false;
    let runTimer = 0;
    const uid = 'pg' + ++pgCount;
    const title = pg.dataset.title || '실행 결과';

    pg.style.setProperty('--pg-h', (pg.dataset.height || 300) + 'px');
    pg.innerHTML =
      '<div class="pg__preview">' +
      `<div class="pg__previewbar"><span class="pg__badge">${esc(title)}</span>` +
      `<button class="pg__rerun" type="button">${SVG.run}다시 실행</button></div>` +
      `<iframe title="${esc(title)}" sandbox="allow-scripts"></iframe>` +
      '</div>' +
      '<div class="pg__bar">' +
      '<div class="pg__tabs" role="tablist" aria-label="코드 종류">' +
      tabs.map((t) => `<button class="pg__tab" type="button" role="tab" id="${uid}-${t}" data-tab="${t}" aria-controls="${uid}-panel" aria-selected="${t === current}" tabindex="${t === current ? 0 : -1}">${LABEL[t]}</button>`).join('') +
      '</div>' +
      '<div class="pg__actions">' +
      `<button class="pg__btn" type="button" data-act="edit" aria-pressed="false">${SVG.edit}<span>편집</span></button>` +
      `<button class="pg__btn" type="button" data-act="reset" hidden>${SVG.reset}<span>원래대로</span></button>` +
      `<button class="pg__btn" type="button" data-act="copy">${SVG.copy}<span>복사</span></button>` +
      '</div></div>' +
      `<div class="pg__code" id="${uid}-panel" role="tabpanel" aria-labelledby="${uid}-${current}">` +
      '<pre tabindex="0"><code class="hljs"></code></pre>' +
      '<textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="코드 편집" hidden></textarea>' +
      '</div>' +
      '<p class="pg__hint" hidden>편집하면 결과가 바로 바뀝니다. Tab은 공백 두 칸, Esc는 편집 영역에서 나가기입니다.</p>';

    const iframe = pg.querySelector('iframe');
    const code = pg.querySelector('code');
    const pre = pg.querySelector('pre');
    const ta = pg.querySelector('textarea');
    const panel = pg.querySelector('.pg__code');
    const hint = pg.querySelector('.pg__hint');
    const editBtn = pg.querySelector('[data-act="edit"]');
    const resetBtn = pg.querySelector('[data-act="reset"]');
    const tabBtns = Array.from(pg.querySelectorAll('.pg__tab'));

    const run = () => { iframe.srcdoc = fullDocument(Object.assign({}, parts, { css: withAssets(parts.css) })); };
    const paint = () => { code.innerHTML = highlight(parts[current], current); };
    const fit = () => {
      ta.style.height = 'auto';
      ta.style.height = Math.max(220, ta.scrollHeight + 4) + 'px';
    };
    const changed = () => tabs.some((t) => parts[t] !== original[t]);

    function select(tab, focus) {
      current = tab;
      tabBtns.forEach((b) => {
        const on = b.dataset.tab === tab;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      panel.setAttribute('aria-labelledby', `${uid}-${tab}`);
      if (editing) {
        ta.value = parts[tab];
        fit();
      } else {
        paint();
      }
    }
    function setEditing(on) {
      editing = on;
      editBtn.setAttribute('aria-pressed', String(on));
      editBtn.querySelector('span').textContent = on ? '완료' : '편집';
      pre.hidden = on;
      ta.hidden = !on;
      hint.hidden = !on;
      if (on) {
        ta.value = parts[current];
        fit();
        ta.focus();
      } else {
        paint();
      }
    }

    tabBtns.forEach((b, i) => {
      b.addEventListener('click', () => select(b.dataset.tab));
      b.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        select(tabBtns[(i + d + tabBtns.length) % tabBtns.length].dataset.tab, true);
      });
    });
    editBtn.addEventListener('click', () => setEditing(!editing));
    resetBtn.addEventListener('click', () => {
      Object.assign(parts, original);
      resetBtn.hidden = true;
      if (editing) { ta.value = parts[current]; fit(); } else { paint(); }
      run();
    });
    pg.querySelector('[data-act="copy"]').addEventListener('click', (e) => copy(parts[current], e.currentTarget, editing ? null : pre));
    pg.querySelector('.pg__rerun').addEventListener('click', run);
    ta.addEventListener('input', () => {
      parts[current] = ta.value;
      resetBtn.hidden = !changed();
      fit();
      clearTimeout(runTimer);
      runTimer = setTimeout(run, 350);
    });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault();
        ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
        ta.dispatchEvent(new Event('input'));
      } else if (e.key === 'Escape') {
        editBtn.focus();
      }
    });

    paint();
    // 보이기 전에 실행하면 iframe 크기가 0이라 예제 코드가 크기를 잘못 읽습니다. 처음 보일 때 실행합니다.
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        io.disconnect();
        run();
      }
    }, { rootMargin: '200px' });
    io.observe(iframe);
  }

  /* ---------- 비교표 ---------- */
  const COMPARE = [
    ['바탕 유리', '<code>backdrop-filter: blur()</code> + <code>background-color</code>', '<a href="#swift-glasseffect"><code>.glassEffect()</code></a>'],
    ['두께와 빛', '<code>box-shadow: inset</code>, <code>::before</code> 프레넬, <code>::after</code> 링, 포인터 조명', '시스템이 자동으로 그림 (빛의 방향과 주변 색에 반응)'],
    ['굴절', '캔버스 변위 맵 + <code>feDisplacementMap</code> (<a href="#web-step5">5단계</a>)', '시스템이 자동으로 그림'],
    ['색조', '<code>background-color</code>의 색과 투명도', '<a href="#swift-variants"><code>.tint(_:)</code></a>'],
    ['누를 때 반응', 'Pointer Events + <code>transform</code>', '<a href="#swift-variants"><code>.interactive()</code></a>, <a href="#swift-buttons"><code>.buttonStyle(.glass)</code></a>'],
    ['모양', '<code>border-radius</code> (맵도 같은 반경으로)', '<a href="#swift-shapes"><code>in: .rect(cornerRadius:)</code></a>, <code>.circle</code>, <code>.capsule</code>'],
    ['여러 유리 합치기', 'CSS에는 없음 (SVG 필터로 흉내만 가능)', '<a href="#swift-container"><code>GlassEffectContainer</code></a>, <a href="#swift-union"><code>glassEffectUnion</code></a>'],
    ['움직임', '<code>cubic-bezier(0.34, 1.56, 0.64, 1)</code> 스프링', '<code>withAnimation</code>, <a href="#swift-morph"><code>glassEffectID</code></a> 모핑'],
    ['접근성', '<code>prefers-reduced-transparency</code>, <code>prefers-contrast</code>, <code>prefers-reduced-motion</code>', '표준 컴포넌트는 자동, 직접 만든 요소는 <a href="#swift-a11y"><code>accessibilityReduceTransparency</code></a> 등'],
    ['지원 범위', '굴절은 Chromium만, 나머지는 <a href="#web-fallback">대체 방식</a>', 'iOS 26 이상, 낮은 버전은 <a href="#swift-compat"><code>#available</code></a>'],
  ];
  function renderCompare() {
    const html =
      '<div class="table-wrap"><table><thead><tr><th scope="col">개념</th><th scope="col">HTML · CSS</th><th scope="col">SwiftUI</th></tr></thead><tbody>' +
      COMPARE.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('') +
      '</tbody></table></div>';
    $$('[data-compare]').forEach((el) => { el.innerHTML = html; });
  }

  /* ---------- 테마 ---------- */
  function initTheme() {
    const btn = $('#theme-btn');
    const saved = store.get('theme', null);
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
    const currentTheme = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const label = () => btn.setAttribute('aria-label', currentTheme() === 'dark' ? '밝은 테마로 바꾸기' : '어두운 테마로 바꾸기');
    btn.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      store.set('theme', next);
      label();
    });
    label();
  }

  /* ---------- 장 이동 · 트랙 · 목차 ---------- */
  const chapters = $$('.chapter');
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const navLinks = $$('.sidebar__track a');
  const order = { web: [], swift: [] };
  const titles = new Map();
  navLinks.forEach((a) => {
    const id = a.hash.slice(1);
    const ch = byId.get(id);
    if (!ch) return;
    a.dataset.chapter = id;
    order[ch.dataset.track].push(id);
    const clone = a.cloneNode(true);
    clone.querySelectorAll('.nav-num').forEach((n) => n.remove());
    titles.set(id, clone.innerHTML.trim());
  });
  const visited = new Set(store.get('visited', []));
  const last = store.get('last', {});
  let current = null;
  let track = 'web';
  let searching = false;

  const tabs = $$('.tracks__tab');
  const pill = $('.tracks__pill');
  function placePill() {
    const on = tabs.find((t) => t.dataset.track === track);
    if (!on) return;
    pill.style.setProperty('--pill-x', on.offsetLeft + 'px');
    pill.style.setProperty('--pill-w', on.offsetWidth + 'px');
  }

  function setTrack(t) {
    track = t;
    document.body.dataset.track = t;
    tabs.forEach((b) => {
      const on = b.dataset.track === t;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $('#content').setAttribute('aria-labelledby', 'tab-' + t);
    if (!searching) $$('.sidebar__track').forEach((s) => { s.hidden = s.dataset.track !== t; });
    $('.brand').setAttribute('href', '#' + (order[t][0] || 'web-intro'));
    placePill();
  }

  function markNav() {
    navLinks.forEach((a) => {
      const id = a.dataset.chapter;
      if (current && id === current.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
      a.classList.toggle('is-visited', visited.has(id));
    });
  }

  function renderPager(ch) {
    const old = ch.querySelector(':scope > .pager');
    if (old) old.remove();
    const ids = order[ch.dataset.track];
    const i = ids.indexOf(ch.id);
    const prev = ids[i - 1];
    const next = ids[i + 1];
    const other = ch.dataset.track === 'web' ? 'swift' : 'web';
    const nav = document.createElement('nav');
    nav.className = 'pager';
    nav.setAttribute('aria-label', '이전 장과 다음 장');
    let html = '';
    if (prev) html += `<a class="pager__prev" href="#${prev}"><small>← 이전</small><b>${titles.get(prev)}</b></a>`;
    if (next) html += `<a class="pager__next" href="#${next}"><small>다음 →</small><b>${titles.get(next)}</b></a>`;
    else html += `<a class="pager__next" href="#${order[other][0]}"><small>다른 트랙 →</small><b>${other === 'swift' ? 'SwiftUI로 쓰기' : 'HTML·CSS로 만들기'}</b></a>`;
    nav.innerHTML = html;
    ch.append(nav);
  }

  // 오른쪽 '이 페이지에서'
  const toc = $('#toc');
  const tocList = $('#toc-list');
  let tocHeads = [];
  function buildToc(ch) {
    tocHeads = $$('h2[id]', ch);
    tocList.innerHTML = tocHeads.map((h) => `<li><a href="#${h.id}">${h.innerHTML}</a></li>`).join('');
    toc.classList.toggle('is-empty', tocHeads.length < 2);
    spy();
  }
  let spyRaf = 0;
  function spy() {
    spyRaf = 0;
    const links = $$('a', tocList);
    let active = 0;
    tocHeads.forEach((h, i) => { if (h.getBoundingClientRect().top < 140) active = i; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === active));
  }
  addEventListener('scroll', () => { if (!spyRaf) spyRaf = requestAnimationFrame(spy); }, { passive: true });

  function show(targetId, opts = {}) {
    let el = targetId ? document.getElementById(targetId) : null;
    let ch = el ? el.closest('.chapter') : null;
    if (!ch) {
      ch = byId.get(last[track]) || byId.get('web-intro');
      el = ch;
    }
    setTrack(ch.dataset.track);
    if (ch !== current) {
      chapters.forEach((c) => { c.hidden = c !== ch; });
      current = ch;
      renderPager(ch);
      buildToc(ch);
      const h1 = ch.querySelector('h1');
      document.title = `${h1 ? h1.textContent.trim() : ''} · Liquid Glass 가이드`;
      visited.add(ch.id);
      store.set('visited', Array.from(visited));
      last[ch.dataset.track] = ch.id;
      store.set('last', last);
      store.set('track', ch.dataset.track);
      markNav();
    }
    if (el === ch) window.scrollTo(0, 0);
    else el.scrollIntoView({ block: 'start' });
    if (opts.focus) $('#content').focus({ preventScroll: true });
    closeMenu();
    spy();
  }

  function initRouter() {
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => {
        const t = b.dataset.track;
        const target = last[t] && byId.has(last[t]) ? last[t] : order[t][0];
        if (location.hash.slice(1) === target) show(target);
        else location.hash = target;
      });
      b.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const nb = tabs[(i + d + tabs.length) % tabs.length];
        nb.focus();
        nb.click();
      });
    });
    addEventListener('hashchange', () => show(location.hash.slice(1), { focus: true }));
    addEventListener('resize', placePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);

    const startTrack = store.get('track', 'web');
    track = startTrack === 'swift' ? 'swift' : 'web';
    show(location.hash.slice(1) || last[track] || order[track][0]);
  }

  /* ---------- 검색 ---------- */
  function initSearch() {
    const input = $('#search');
    const empty = $('#search-empty');
    const lists = $$('.sidebar__track');
    lists.forEach((l) => {
      const p = document.createElement('p');
      p.className = 'sidebar__track-label';
      p.textContent = l.dataset.track === 'web' ? 'HTML · CSS' : 'SwiftUI';
      p.hidden = true;
      l.prepend(p);
    });
    const index = new Map(chapters.map((c) => [c.id, (c.textContent + ' ' + (titles.get(c.id) || '')).toLowerCase()]));

    input.addEventListener('input', () => {
      const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      searching = terms.length > 0;
      let hits = 0;
      lists.forEach((l) => {
        l.hidden = searching ? false : l.dataset.track !== track;
        l.querySelector('.sidebar__track-label').hidden = !searching;
        $$('.nav-group', l).forEach((g) => {
          let any = false;
          $$('li', g).forEach((li) => {
            const a = li.querySelector('a');
            const text = index.get(a.dataset.chapter) || '';
            const ok = !searching || terms.every((t) => text.includes(t));
            li.classList.toggle('is-filtered', !ok);
            if (ok) { any = true; hits++; }
          });
          g.classList.toggle('is-empty', !any);
        });
      });
      empty.hidden = !searching || hits > 0;
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        input.value = '';
        input.dispatchEvent(new Event('input'));
        input.blur();
      } else if (e.key === 'Enter') {
        // 제목에 검색어가 있으면 가장 먼저, 그다음은 본문에 많이 나오는 장으로 갑니다
        const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const shown = $$('.sidebar__track li:not(.is-filtered) a').filter((a) => a.offsetParent !== null);
        const count = (text, t) => text.split(t).length - 1;
        const score = (a) => {
          const title = a.textContent.toLowerCase();
          const text = index.get(a.dataset.chapter) || '';
          return terms.reduce((sum, t) => sum + count(text, t) + (title.includes(t) ? 1000 : 0), 0);
        };
        const target = shown.reduce((best, a) => (!best || score(a) > score(best) ? a : best), null);
        if (target) target.click();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t.closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      openMenu();
      input.focus();
    });
  }

  /* ---------- 모바일 목차 ---------- */
  const sidebar = $('#sidebar');
  const scrim = $('#scrim');
  const menuBtn = $('#menu-btn');
  const isDrawer = () => matchMedia('(max-width: 900px)').matches;
  function openMenu() {
    if (!isDrawer()) return;
    sidebar.classList.add('is-open');
    scrim.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.setAttribute('aria-label', '목차 닫기');
  }
  function closeMenu() {
    if (!sidebar.classList.contains('is-open')) return;
    sidebar.classList.remove('is-open');
    scrim.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', '목차 열기');
  }
  function initMenu() {
    menuBtn.addEventListener('click', () => (sidebar.classList.contains('is-open') ? closeMenu() : openMenu()));
    scrim.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- 유리 연결 (미리보기) ---------- */
  const LG = window.LiquidGlass;
  function parseOpts(str) {
    const o = {};
    (str || '').split(';').forEach((pair) => {
      const [k, v] = pair.split(':');
      if (k && v !== undefined) o[k.trim()] = parseFloat(v);
    });
    return o;
  }
  function attachGlass() {
    if (!LG) return;
    $$('[data-sx], [data-lg]').forEach((el) => {
      const opts = parseOpts(el.dataset.sx || el.dataset.lg);
      const source = el.closest('.mphone__screen, .xp__canvas, .wdemo');
      if (source) opts.mirror = source;
      LG.attach(el, opts);
    });
  }

  // 보관함 사진: 최애의 아이 일러스트 사이에 도시·풍경 사진과 명화가 섞여 있습니다
  const LIBRARY = [
    ['illust-christmas', '크리스마스'], ['photo-nyc', '뉴욕 맨해튼'], ['illust-bkomachi', 'B小町 라이브'],
    ['art-water-lilies', '모네, 수련'], ['illust-poster', '포스터'], ['photo-monument-valley', '모뉴먼트 밸리'],
    ['illust-lineup', '라인업'], ['poster-divan', '툴루즈로트레크, 디방 자포네'], ['illust-kana-akane', '카나와 아카네'],
    ['photo-cypress', '캘리포니아 해안'], ['illust-shikishi', '색지'], ['art-bedroom', '반 고흐, 침실'],
    ['illust-silhouette-star', '별빛 실루엣'], ['photo-sandiego-dusk', '샌디에이고의 저녁'], ['illust-underwater', '물속'],
    ['art-paris-rainy-day', '카유보트, 파리의 거리'], ['illust-silhouette-stage', '촬영장'], ['illust-character', '캐릭터 일러스트'],
  ];
  const PHOTOS = LIBRARY.map(([f]) => `${document.body.dataset.assets || '../assets/'}${f}.jpg`);
  const PHOTO_NAMES = LIBRARY.map(([, n]) => n);

  /* 웹 트랙 개요: 끌 수 있는 완성 예시 */
  function initWebDemo() {
    const stage = $('#web-final-demo');
    if (!stage) return;
    const glass = $('.wdemo__glass', stage);
    const pos = { x: 0, y: 0 };
    let moved = false;
    const place = () => {
      pos.x = clamp(pos.x, 0, Math.max(0, stage.clientWidth - glass.offsetWidth));
      pos.y = clamp(pos.y, 0, Math.max(0, stage.clientHeight - glass.offsetHeight));
      glass.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (LG) LG.sync(glass);
    };
    const center = () => {
      pos.x = (stage.clientWidth - glass.offsetWidth) * 0.5;
      pos.y = (stage.clientHeight - glass.offsetHeight) * 0.38;
      place();
    };
    glass.addEventListener('pointerdown', (e) => {
      const sx = e.clientX - pos.x;
      const sy = e.clientY - pos.y;
      glass.setPointerCapture(e.pointerId);
      glass.classList.add('is-dragging');
      const mv = (ev) => {
        moved = true;
        pos.x = ev.clientX - sx;
        pos.y = ev.clientY - sy;
        place();
      };
      const up = () => {
        glass.classList.remove('is-dragging');
        glass.removeEventListener('pointermove', mv);
        glass.removeEventListener('pointerup', up);
        glass.removeEventListener('pointercancel', up);
      };
      glass.addEventListener('pointermove', mv);
      glass.addEventListener('pointerup', up);
      glass.addEventListener('pointercancel', up);
    });
    glass.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 60 : 20;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      moved = true;
      pos.x += d[0];
      pos.y += d[1];
      place();
    });
    new ResizeObserver(() => (moved ? place() : center())).observe(stage);
  }

  /* Glass 변형: interactive 누르기 */
  function initVariants() {
    $$('.sx--interactive').forEach((b) => {
      const off = () => b.classList.remove('is-pressed');
      b.addEventListener('pointerdown', () => b.classList.add('is-pressed'));
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });
  }

  /* ---------- 녹아 붙는 유리 (SVG) ----------
     모양을 흐린 뒤 알파를 잘라내는 '구' 필터로 가까운 모양끼리 이어 붙이고,
     그 모양을 마스크로 써서 흐린 배경 · 색조 · 프레넬 · 테두리를 그립니다. */
  const BLOB_ICONS = {
    pencil: '<path d="M3.5 15.5c2.5-6 4.5-8.5 6.5-6 1.6 2-1.8 6.5.5 7.2 2.2.7 3.6-8.4 6.4-8.2 2 .1.4 6 3.6 6.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    eraser: '<path d="M13.4 4.4a2 2 0 0 1 2.8 0l3.4 3.4a2 2 0 0 1 0 2.8L11 19.2H7.6L4.4 16a2 2 0 0 1 0-2.8z" fill="#fff"/><path d="M8.5 9.4l6.1 6.1" stroke="rgb(0 0 0 / .35)" stroke-width="1.6"/><path d="M11 19.2h8.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
    storm: '<path d="M7 14h9.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.3 8 3 3 0 0 0 7 14z" fill="#fff"/><path d="M12.5 14.5l-2 3h2.5l-1.5 3" fill="none" stroke="#ffd60a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.5 17l-1 2.5M17 17l-1 2.5" stroke="#64d2ff" stroke-width="1.8" stroke-linecap="round"/>',
    sunrain: '<circle cx="8" cy="8" r="3.2" fill="#ffd60a"/><path d="M8 2.5v1.3M2.5 8h1.3M4.1 4.1l.9.9" stroke="#ffd60a" stroke-width="1.6" stroke-linecap="round"/><path d="M9 15h8a3 3 0 0 0 .3-6 4.2 4.2 0 0 0-7.9 1.3A2.4 2.4 0 0 0 9 15z" fill="#fff"/><path d="M10 17.5l-.8 2M14 17.5l-.8 2M18 17.5l-.8 2" stroke="#64d2ff" stroke-width="1.8" stroke-linecap="round"/>',
    moonstars: '<path d="M14.5 4.5a7.5 7.5 0 1 0 5 12.8A6.2 6.2 0 0 1 14.5 4.5z" fill="#fff"/><path d="M19 3.5l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z" fill="#fff"/>',
    moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 15.4A7 7 0 0 1 15.5 3.5z" fill="#fff"/>',
  };

  let blobUid = 0;
  function blobScene(host, shapes) {
    const W = 480;
    const H = 200;
    const id = 'blob' + ++blobUid;
    const bg = host.dataset.bg;
    const matrix = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10';
    host.innerHTML =
      `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(host.dataset.label || '유리 모양 미리보기')}">` +
      '<defs>' +
      `<filter id="${id}-goo" x="-30%" y="-60%" width="160%" height="220%" color-interpolation-filters="sRGB">` +
      `<feGaussianBlur in="SourceGraphic" stdDeviation="8" class="goo-blur"/><feColorMatrix type="matrix" values="${matrix}"/></filter>` +
      `<filter id="${id}-rim" x="-30%" y="-60%" width="160%" height="220%" color-interpolation-filters="sRGB">` +
      `<feGaussianBlur in="SourceGraphic" stdDeviation="8" class="goo-blur" result="b"/><feColorMatrix in="b" type="matrix" values="${matrix}" result="g"/>` +
      '<feMorphology in="g" operator="erode" radius="1.6" result="e"/><feComposite in="g" in2="e" operator="out"/></filter>' +
      `<filter id="${id}-frost" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="3.5"/><feColorMatrix type="saturate" values="1.5"/></filter>` +
      `<linearGradient id="${id}-fres" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="140"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<g id="${id}-shapes" fill="#fff">${shapes.map(() => '<rect/>').join('')}</g>` +
      `<mask id="${id}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g filter="url(#${id}-goo)"><use href="#${id}-shapes"/></g></mask>` +
      `<mask id="${id}-r" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g filter="url(#${id}-rim)"><use href="#${id}-shapes"/></g></mask>` +
      '</defs>' +
      `<image href="${bg}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>` +
      `<g mask="url(#${id}-m)">` +
      `<image href="${bg}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" filter="url(#${id}-frost)" transform="translate(${W / 2} ${H / 2}) scale(1.1) translate(${-W / 2} ${-H / 2})"/>` +
      `<rect width="${W}" height="${H}" fill="#fff" fill-opacity=".16"/>` +
      `<rect width="${W}" height="${H}" fill="url(#${id}-fres)"/>` +
      '</g>' +
      `<rect width="${W}" height="${H}" fill="#fff" fill-opacity=".9" mask="url(#${id}-r)"/>` +
      `<g class="blob-icons">${shapes.map((s) => `<g>${BLOB_ICONS[s.icon]}</g>`).join('')}</g>` +
      '</svg>';

    const rects = Array.from(host.querySelectorAll(`#${id}-shapes rect`));
    const icons = Array.from(host.querySelectorAll('.blob-icons > g'));
    const blurs = Array.from(host.querySelectorAll('.goo-blur'));
    const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = shapes.map((s) => {
      const st = {};
      ['x', 'y', 'w', 'h', 'o', 'ix'].forEach((k) => { st[k] = { v: s[k] ?? 0, vel: 0, to: s[k] ?? 0 }; });
      return st;
    });
    let raf = 0;
    let lastT = 0;

    function draw() {
      state.forEach((st, i) => {
        const w = Math.max(0, st.w.v);
        const h = Math.max(0, st.h.v);
        const r = rects[i];
        r.setAttribute('x', (st.x.v - w / 2).toFixed(2));
        r.setAttribute('y', (st.y.v - h / 2).toFixed(2));
        r.setAttribute('width', w.toFixed(2));
        r.setAttribute('height', h.toFixed(2));
        r.setAttribute('rx', (Math.min(w, h) / 2).toFixed(2));
        const o = clamp(st.o.v, 0, 1);
        icons[i].setAttribute('transform', `translate(${(st.ix.v - 19).toFixed(2)} ${(100 - 19).toFixed(2)}) scale(1.6)`);
        icons[i].setAttribute('opacity', o.toFixed(3));
      });
    }
    function tick(t) {
      raf = 0;
      const dt = lastT ? Math.min(0.032, (t - lastT) / 1000) : 0.016;
      lastT = t;
      let moving = false;
      state.forEach((st) => {
        Object.values(st).forEach((p) => {
          const force = (p.to - p.v) * 190 - p.vel * 17;
          p.vel += force * dt;
          p.v += p.vel * dt;
          if (Math.abs(p.to - p.v) > 0.05 || Math.abs(p.vel) > 0.05) moving = true;
          else { p.v = p.to; p.vel = 0; }
        });
      });
      draw();
      if (moving) raf = requestAnimationFrame(tick);
      else lastT = 0;
    }
    draw();

    return {
      set(i, target, instant) {
        Object.entries(target).forEach(([k, v]) => {
          const p = state[i][k];
          p.to = v;
          if (instant || reduce()) { p.v = v; p.vel = 0; }
        });
        if (!raf) raf = requestAnimationFrame(tick);
      },
      // 컨테이너 spacing: 흐림 반경이 클수록 멀리서부터 이어 붙습니다
      spacing(px) {
        const std = (2 + px * 0.22).toFixed(2);
        blurs.forEach((b) => b.setAttribute('stdDeviation', std));
      },
    };
  }

  function initBlobs() {
    // GlassEffectContainer: 지우개를 옮기고 spacing을 바꿉니다
    const cHost = $('[data-blobs="container"]');
    if (cHost) {
      cHost.dataset.label = '연필과 지우개 유리가 가까워지면 이어 붙는 모습';
      const scene = blobScene(cHost, [
        { icon: 'pencil', x: 180, y: 100, w: 80, h: 80, o: 1, ix: 180 },
        { icon: 'eraser', x: 260, y: 100, w: 80, h: 80, o: 1, ix: 260 },
      ]);
      const off = $('#blob-offset');
      const sp = $('#blob-spacing');
      const update = (instant) => {
        const x = 300 + +off.value;
        scene.set(1, { x, ix: x }, instant);
        scene.spacing(+sp.value);
        off.nextElementSibling.textContent = off.value;
        sp.nextElementSibling.textContent = sp.value;
      };
      off.addEventListener('input', () => update(false));
      sp.addEventListener('input', () => update(false));
      update(true);
    }

    // 모핑: 연필에서 지우개가 자라나거나(matchedGeometry) 제자리에서 차오릅니다(materialize)
    const mHost = $('[data-blobs="morph"]');
    if (mHost) {
      mHost.dataset.label = '연필 유리에서 지우개 유리가 나타나고 사라지는 모습';
      const scene = blobScene(mHost, [
        { icon: 'pencil', x: 240, y: 100, w: 80, h: 80, o: 1, ix: 240 },
        { icon: 'eraser', x: 240, y: 100, w: 80, h: 80, o: 0, ix: 240 },
      ]);
      scene.spacing(40);
      let expanded = false;
      let mode = 'matchedGeometry';
      const btn = $('#morph-toggle');
      const radios = $$('[data-transition]');
      btn.addEventListener('click', () => {
        expanded = !expanded;
        btn.setAttribute('aria-pressed', String(expanded));
        if (expanded) {
          scene.set(0, { x: 180, ix: 180 });
          if (mode === 'materialize') {
            scene.set(1, { x: 300, ix: 300, w: 0, h: 0, o: 0 }, true);
          } else {
            scene.set(1, { x: 240, ix: 240, w: 80, h: 80, o: 0 }, true);
          }
          scene.set(1, { x: 300, ix: 300, w: 80, h: 80, o: 1 });
        } else {
          scene.set(0, { x: 240, ix: 240 });
          if (mode === 'materialize') scene.set(1, { w: 0, h: 0, o: 0 });
          else scene.set(1, { x: 240, ix: 240, o: 0 });
        }
      });
      btn.setAttribute('aria-pressed', 'false');
      radios.forEach((r) => r.addEventListener('click', () => {
        mode = r.dataset.transition;
        radios.forEach((x) => x.setAttribute('aria-checked', String(x === r)));
      }));
    }

    // 합치기: 앞의 두 개와 뒤의 두 개가 각각 캡슐 하나가 됩니다
    const uHost = $('[data-blobs="union"]');
    if (uHost) {
      uHost.dataset.label = '날씨 아이콘 네 개가 두 개의 유리로 합쳐지는 모습';
      const icons = ['storm', 'sunrain', 'moonstars', 'moon'];
      const centers = [90, 190, 290, 390];
      const scene = blobScene(uHost, icons.map((icon, i) => ({ icon, x: centers[i], y: 100, w: 80, h: 80, o: 1, ix: centers[i] })));
      scene.spacing(0);
      const sw = $('#union-switch');
      const apply = (on, instant) => {
        centers.forEach((c, i) => {
          if (on) {
            const g = i < 2 ? 140 : 340;
            scene.set(i, { x: g, w: 180 }, instant);
          } else {
            scene.set(i, { x: c, w: 80 }, instant);
          }
        });
      };
      sw.addEventListener('click', () => {
        const on = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', String(on));
        apply(on, false);
      });
      apply(true, true);
    }
  }

  /* 탭 바: 스크롤하면 작아지고 보조 막대가 같은 줄로 들어갑니다 */
  function initTabbar() {
    const screen = $('#mphone-screen');
    if (!screen) return;
    const scroller = $('#mphone-scroll');
    scroller.classList.add('scroller');
    const grid = $('#mphone-grid');
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 30; i++) {
      const p = i % PHOTOS.length;
      const zoom = Math.floor(i / PHOTOS.length);
      const tile = document.createElement('i');
      tile.style.backgroundImage = `url("${PHOTOS[p]}")`;
      tile.style.backgroundSize = zoom ? 150 + zoom * 60 + '%' : 'cover';
      tile.style.backgroundPosition = zoom ? `${(i * 37) % 100}% ${((i * 23) % 60) + 10}%` : 'center 25%';
      frag.appendChild(tile);
    }
    grid.appendChild(frag);
    let lastTop = 0;
    scroller.addEventListener('scroll', () => {
      const top = scroller.scrollTop;
      if (top > lastTop + 4 && top > 30) screen.classList.add('is-min');
      else if (top < lastTop - 4 || top < 16) screen.classList.remove('is-min');
      lastTop = top;
    }, { passive: true });
  }

  /* 툴바: ToolbarSpacer와 sharedBackgroundVisibility */
  function initToolbar() {
    const bar = $('#mtoolbar');
    if (!bar) return;
    const group = $('.mtool-group', bar);
    const items = $$('.mtool--item', bar);
    const status = $('.mtool--status', bar);
    const spacer = $('#toolbar-spacer');
    const shared = $('#toolbar-shared');
    const apply = () => {
      const split = spacer.getAttribute('aria-checked') === 'true';
      const hidden = shared.getAttribute('aria-checked') === 'true';
      group.classList.toggle('is-split', split);
      group.classList.toggle('sx', !split);
      items.forEach((it) => it.classList.toggle('sx', split));
      status.classList.toggle('sx', !hidden);
    };
    [spacer, shared].forEach((sw) => sw.addEventListener('click', () => {
      sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true'));
      apply();
    }));
    spacer.setAttribute('aria-checked', 'true');
    apply();
  }

  /* 스크롤 가장자리 */
  function initScrollEdge() {
    const list = $('#mscroll');
    if (!list) return;
    list.classList.add('scroller');
    list.innerHTML = Array.from({ length: 16 }, (_, i) => {
      const p = i % PHOTOS.length;
      return `<div class="mrow"><i style="background-image:url('${PHOTOS[p]}')"></i><div><b>${PHOTO_NAMES[p]}</b><span>사진 ${i + 1} · ${12 - (i % 12)}월 ${(i * 7) % 28 + 1}일</span></div></div>`;
    }).join('');
    const edge = $('#mscroll-edge');
    const radios = $$('[data-edge]');
    radios.forEach((r) => r.addEventListener('click', () => {
      edge.dataset.style = r.dataset.edge;
      radios.forEach((x) => x.setAttribute('aria-checked', String(x === r)));
    }));
    list.scrollTop = 60;
  }

  /* 배경 확장 */
  function initExtension() {
    const canvas = $('#msplit');
    const sw = $('#extension-switch');
    if (!canvas || !sw) return;
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      canvas.classList.toggle('is-off', !on);
    });
  }

  /* 접근성 설정 흉내 */
  function initA11yPreview() {
    const canvas = $('#a11y-canvas');
    if (!canvas) return;
    $$('[data-a11y]').forEach((sw) => sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      canvas.classList.toggle(sw.dataset.a11y === 'transparency' ? 'is-rt' : 'is-contrast', on);
    }));
  }

  /* ---------- 시작 ---------- */
  renderCode();
  renderCompare();
  $$('.pg').forEach(buildPlayground);
  initTheme();
  initMenu();
  initSearch();
  initRouter();
  initTabbar();
  initScrollEdge();
  initToolbar();
  initExtension();
  initA11yPreview();
  initVariants();
  initBlobs();
  attachGlass();
  initWebDemo();
})();
