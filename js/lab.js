/* =====================================================================
   원리 (lab.html)
   앱과 컴포넌트가 쓰는 유리(js/glass.js, kit/kit.js)를 그대로 가져와 나누고, 바꾸고, 재어 봅니다.
   ===================================================================== */
(() => {
  'use strict';

  const LG = window.LiquidGlass;
  const Kit = window.Kit;
  const { ALBUMS, TRACKS } = Kit.data;
  const { esc } = Kit.util;
  const root = document.documentElement;
  // 거울 방식(Safari)에서는 유리 안에 화면 복제본이 들어가므로, 복제본 속 요소는 찾지 않습니다
  const real = (n) => !n.closest('.lg-mirror');
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s)).filter(real);
  const $ = (s, r = document) => {
    const n = r.querySelector(s);
    return !n || real(n) ? n : $$(s, r)[0] || null;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = () => root.classList.contains('reduce-motion');
  const canBend = LG.supported || LG.mirrorSupported;

  /* ---------- 공용 도구 ---------- */

  // 포인터 드래그. threshold(px)를 넘기 전에는 move를 부르지 않으므로 탭과 드래그를 구분할 수 있습니다.
  function drag(el, { threshold = 0, start, move, end }) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      const ctx = start ? start(e) : {};
      if (ctx === false) return;
      const id = e.pointerId;
      const sx = e.clientX;
      const sy = e.clientY;
      let lx = sx;
      let ly = sy;
      let lt = performance.now();
      let vx = 0;
      let vy = 0;
      let active = threshold === 0;

      const onMove = (ev) => {
        if (ev.pointerId !== id) return;
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        if (!active) {
          if (Math.hypot(dx, dy) < threshold) return;
          active = true;
        }
        const now = performance.now();
        const dt = Math.max(1, now - lt);
        vx = vx * 0.5 + ((ev.clientX - lx) / dt) * 0.5;
        vy = vy * 0.5 + ((ev.clientY - ly) / dt) * 0.5;
        lx = ev.clientX;
        ly = ev.clientY;
        lt = now;
        if (move) move({ dx, dy, vx, vy, ev, ctx });
      };
      const onUp = (ev) => {
        if (ev.pointerId !== id) return;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (performance.now() - lt > 90) { vx = 0; vy = 0; }
        if (end) end({ active, vx, vy, ev, ctx, dx: ev.clientX - sx, dy: ev.clientY - sy });
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  }

  // 무대 안에서 끌거나 화살표 키로 옮길 수 있는 요소
  function movable(el, stage, onMove) {
    const pos = { x: 0, y: 0 };
    const place = () => {
      pos.x = clamp(pos.x, 0, Math.max(0, stage.clientWidth - el.offsetWidth));
      pos.y = clamp(pos.y, 0, Math.max(0, stage.clientHeight - el.offsetHeight));
      el.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      if (onMove) onMove(pos);
    };
    drag(el, {
      start() {
        el.classList.add('is-dragging');
        return { x: pos.x, y: pos.y };
      },
      move({ dx, dy, ctx }) {
        pos.x = ctx.x + dx;
        pos.y = ctx.y + dy;
        place();
      },
      end() { el.classList.remove('is-dragging'); },
    });
    el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 60 : 20;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      pos.x += d[0];
      pos.y += d[1];
      place();
    });
    return {
      pos,
      place,
      center(fx = 0.5, fy = 0.5) {
        pos.x = (stage.clientWidth - el.offsetWidth) * fx;
        pos.y = (stage.clientHeight - el.offsetHeight) * fy;
        place();
      },
    };
  }

  function syncRange(input) {
    const min = +input.min || 0;
    const max = +input.max || 100;
    input.style.setProperty('--p', (((input.value - min) / (max - min)) * 100).toFixed(2) + '%');
  }

  function chipGroup(buttons, onSelect) {
    buttons.forEach((b) => {
      b.addEventListener('click', () => {
        buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        onSelect(b);
      });
    });
  }

  function pressWhere(buttons, pred) {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(pred(b))));
  }

  /* ---------- 배경 ---------- */
  const COVERS = ['quiet', 'american', 'goldberg', 'hebrides', 'figaro', 'preludes', 'wtc', 'valses', 'nocturnes', 'peergynt', 'cabaret', 'impromptu', 'strings', 'mavlast', 'ballet', 'hebrides', 'quiet', 'figaro', 'american', 'nocturnes', 'goldberg', 'valses', 'preludes', 'peergynt'];
  const BG_TEMPLATES = {
    text: () => `<div class="bgtext">${['리퀴드 글래스', 'LIQUID GLASS', '빛을 휘게 하는', 'HTML · CSS · SVG', '굴절 반사 탄성', 'LENS 렌즈', '유리 너머의 글자', 'REFRACTION'].map((t, i, all) => `<p>${t} ${all[(i + 3) % 8]} ${all[(i + 6) % 8]}</p>`).join('')}</div>`,
    covers: (n) => COVERS.slice(0, n || COVERS.length).map((id) => `<img src="${Kit.cover(id)}" alt="" width="600" height="600" loading="lazy" decoding="async" draggable="false">`).join(''),
  };
  // 무대 배경으로 쓰는 사진. color는 사진이 뜨기 전 바탕색, light는 밝은 배경(글자를 어둡게 쓸 곳)
  const PHOTO_BG = {
    city: { src: 'photo-chicago.jpg', pos: 'center 62%', color: '#5d7ea6' },
    landscape: { src: 'photo-bigsur.jpg', pos: 'center 45%', color: '#46708f' },
    wave: { src: 'art-great-wave.jpg', pos: 'center 42%', color: '#d9cdb4', light: true },
    starry: { src: 'art-starry-night.jpg', pos: 'center 32%', color: '#20305e' },
    glace: { src: 'poster-palais-de-glace.jpg', pos: 'center 32%', color: '#b9cdd1', light: true },
    lineup: { src: 'illust-lineup.jpg', pos: 'center 30%', color: '#f1eff0', light: true },
    underwater: { src: 'illust-underwater.jpg', pos: 'center 32%', color: '#12324a' },
  };

  function setBg(layer, name) {
    Array.from(layer.classList).filter((c) => c.startsWith('bg-')).forEach((c) => layer.classList.remove(c));
    const photo = PHOTO_BG[name];
    layer.classList.add('bg-' + (photo ? 'photo' : name));
    layer.style.backgroundColor = photo ? photo.color : '';
    layer.innerHTML = photo
      ? `<img src="assets/${photo.src}" alt="" decoding="async" style="--pos: ${photo.pos}">`
      : BG_TEMPLATES[name] ? BG_TEMPLATES[name](+layer.dataset.count) : '';
    layer.dataset.bg = name;
  }

  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = 'none';
    void t.offsetWidth;
    t.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // 반경·크기 전환이 끝나면 변위 맵을 그 최종 모양으로 다시 그립니다
  function refreshOnShapeEnd(el) {
    el.addEventListener('transitionend', (e) => {
      if (e.target === el && /radius|width|height/.test(e.propertyName) && el.__glass) el.__glass.schedule();
    });
  }

  /* ---------- 손쉬운 사용 스위치 ---------- */
  function initA11y() {
    const MQ = {
      'reduce-transparency': '(prefers-reduced-transparency: reduce)',
      'reduce-motion': '(prefers-reduced-motion: reduce)',
      'more-contrast': '(prefers-contrast: more)',
    };
    $$('[data-a11y]').forEach((sw) => {
      const cls = sw.dataset.a11y;
      const set = (on) => {
        root.classList.toggle(cls, on);
        sw.setAttribute('aria-checked', String(on));
        document.dispatchEvent(new CustomEvent('a11ychange', { detail: { cls, on } }));
      };
      let initial = false;
      try { initial = matchMedia(MQ[cls]).matches; } catch (e) { initial = false; }
      root.classList.toggle(cls, initial);
      sw.setAttribute('aria-checked', String(initial));
      sw.addEventListener('click', () => set(sw.getAttribute('aria-checked') !== 'true'));
    });
  }

  /* ---------- 재질: 굴절률 n에서 화면 값을 만듭니다 ----------
     - 꺾이는 정도: 비스듬히 들어온 빛이 휘는 양은 대략 1 − 1/n에 비례 → 굴절 강도
     - 정면 반사율: R₀ = ((n − 1)/(n + 1))² → 테두리 빛
     - 색 갈라짐: (n − 1)/V, V는 아베수 → 색수차. 판유리의 갈라짐은 눈에 띄지 않으므로
       그보다 더 갈라지는 만큼만 그립니다. 유리와 물에서는 0, 다이아몬드에서 0.34가 됩니다.
     유리(n 1.52)일 때 각 유리의 원래 값이 나오도록 비율로 씁니다. */
  const ABBE = [[1.333, 55.6], [1.52, 59], [2.417, 44]];
  function abbe(n) {
    if (n <= ABBE[0][0]) return ABBE[0][1];
    for (let i = 1; i < ABBE.length; i++) {
      const [n0, v0] = ABBE[i - 1];
      const [n1, v1] = ABBE[i];
      if (n <= n1) return v0 + ((v1 - v0) * (n - n0)) / (n1 - n0);
    }
    return ABBE[ABBE.length - 1][1];
  }
  function material(n) {
    const dev = 1 - 1 / n;
    const disp = (n - 1) / abbe(n);
    const r0 = ((n - 1) / (n + 1)) ** 2;
    const glass = { dev: 1 - 1 / 1.52, disp: 0.52 / 59, r0: (0.52 / 2.52) ** 2 };
    return {
      dev,
      disp,
      r0,
      refraction: dev / glass.dev,
      dispersion: clamp((disp / glass.disp - 1) * 0.128, 0, 1),
      highlight: Math.sqrt(r0 / glass.r0),
    };
  }

  /* ---------- 히어로: 글자 위의 렌즈 ----------
     처음 한 번 제목을 가로질러 들어와 멈춥니다. 그다음은 끄는 대로만 움직입니다. */
  function initHero() {
    const stage = $('#hero-stage');
    const lens = $('#hero-lens');
    const title = $('#hero-title');
    const BASE = { refraction: 104, bezel: 38 };
    const glass = LG.attach(lens, { refraction: BASE.refraction, bezel: BASE.bezel, blur: 0.4, dispersion: 0, saturation: 1.1, mirror: stage });
    let n = 1.52;
    // 굴절하는 폭과 거리는 렌즈 크기를 따라 함께 작아집니다
    const bendTo = () => {
      const m = material(n);
      glass.set({ refraction: BASE.refraction * m.refraction * k(), bezel: BASE.bezel * k(), dispersion: m.dispersion });
    };
    chipGroup($$('[data-hero-n]', stage), (b) => {
      n = +b.dataset.heroN;
      bendTo();
      lens.style.setProperty('--g-hi', Math.min(1.6, material(n).highlight).toFixed(2));
      // 공기(n = 1)는 아무것도 없는 것과 같아야 하므로 흐림과 그림자도 걷어 냅니다
      lens.style.setProperty('--g-blur', n > 1 ? '' : '0px');
      lens.style.setProperty('--g-sat', n > 1 ? '' : '100%');
      lens.style.setProperty('--g-shadow', n > 1 ? '' : '0 0 #0000');
    });
    refreshOnShapeEnd(lens);

    const SHAPES = { capsule: [320, 156, 78], circle: [220, 220, 110], card: [330, 210, 46] };
    let shape = 'capsule';
    let size = { w: 320, h: 156 };
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let dvx = 0;
    let dvy = 0;
    let stretch = 0;
    let angle = 0;
    let dragging = false;
    let gliding = false;
    let inView = true;
    let raf = 0;
    let lastT = 0;
    let home = { x: 0, y: 0 };

    const k = () => clamp(parseFloat(getComputedStyle(title).fontSize) / 145, 0.5, 1.4);
    const maxX = () => Math.max(0, stage.clientWidth - size.w);
    const maxY = () => Math.max(0, stage.clientHeight - size.h);

    function applyShape() {
      const [w, h, r] = SHAPES[shape];
      const s = k();
      size = { w: Math.round(w * s), h: Math.round(h * s) };
      lens.style.setProperty('--lw', size.w + 'px');
      lens.style.setProperty('--lh', size.h + 'px');
      lens.style.setProperty('--lr', Math.round(r * s) + 'px');
      bendTo();
    }
    // 제목 두 줄 사이에 걸쳐 놓습니다. 두 줄의 글자가 함께 휘어 보이는 자리입니다
    function computeHome() {
      const sr = stage.getBoundingClientRect();
      const tr = title.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(title);
      const text = range.getBoundingClientRect();
      home = {
        x: clamp(text.left - sr.left + text.width * 0.56 - size.w / 2, 0, maxX()),
        y: clamp(tr.top - sr.top + tr.height * 0.52 - size.h / 2, 0, maxY()),
      };
    }
    function render() {
      const sx = 1 + stretch;
      const sy = 1 - stretch * 0.55;
      lens.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${angle.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)}) rotate(${(-angle).toFixed(3)}rad)`;
    }
    function towardStretch(svx, svy) {
      const speed = Math.hypot(svx, svy);
      const target = clamp(speed * 0.085, 0, 0.2);
      stretch += (target - stretch) * 0.22;
      if (speed > 0.05) angle = Math.atan2(svy, svx);
    }
    function tick(t) {
      raf = 0;
      const dt = lastT ? Math.min(48, t - lastT) : 16;
      lastT = t;
      let keep = false;
      if (dragging) {
        towardStretch(dvx, dvy);
        dvx *= 0.82;
        dvy *= 0.82;
        keep = true;
      } else if (gliding) {
        const f = 1 - Math.exp(-dt / 420);
        const nx = x + (home.x - x) * f;
        const ny = y + (home.y - y) * f;
        towardStretch((nx - x) / dt, (ny - y) / dt);
        x = nx;
        y = ny;
        if (Math.hypot(home.x - x, home.y - y) < 0.4) { x = home.x; y = home.y; gliding = false; }
        keep = true;
      } else {
        x += vx * dt;
        y += vy * dt;
        const f = Math.pow(0.9, dt / 16);
        vx *= f;
        vy *= f;
        if (x < 0) { x = 0; vx = Math.abs(vx) * 0.5; }
        if (x > maxX()) { x = maxX(); vx = -Math.abs(vx) * 0.5; }
        if (y < 0) { y = 0; vy = Math.abs(vy) * 0.5; }
        if (y > maxY()) { y = maxY(); vy = -Math.abs(vy) * 0.5; }
        towardStretch(vx, vy);
        keep = Math.hypot(vx, vy) > 0.004 || stretch > 0.002;
        if (!keep) stretch = 0;
      }
      render();
      if (keep && inView) raf = requestAnimationFrame(tick);
      else lastT = 0;
    }
    const kick = () => { if (!raf && inView) raf = requestAnimationFrame(tick); };

    drag(lens, {
      start() {
        dragging = true;
        gliding = false;
        moved = true;
        lens.classList.add('is-dragging');
        vx = 0;
        vy = 0;
        return { ox: x, oy: y };
      },
      move({ dx, dy, vx: pvx, vy: pvy, ctx }) {
        x = clamp(ctx.ox + dx, 0, maxX());
        y = clamp(ctx.oy + dy, 0, maxY());
        dvx = pvx;
        dvy = pvy;
        render();
        kick();
      },
      end({ vx: pvx, vy: pvy }) {
        dragging = false;
        lens.classList.remove('is-dragging');
        vx = clamp(pvx, -2.5, 2.5);
        vy = clamp(pvy, -2.5, 2.5);
        kick();
      },
    });
    lens.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 72 : 24;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      gliding = false;
      moved = true;
      x = clamp(x + d[0], 0, maxX());
      y = clamp(y + d[1], 0, maxY());
      render();
    });

    chipGroup($$('[data-lens]', stage), (b) => {
      const cx = x + size.w / 2;
      const cy = y + size.h / 2;
      shape = b.dataset.lens;
      applyShape();
      computeHome();
      x = clamp(cx - size.w / 2, 0, maxX()); // 가운데를 붙들고 모양만 바꿉니다
      y = clamp(cy - size.h / 2, 0, maxY());
      render();
      kick();
    });

    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView) kick();
    }).observe(stage);

    let moved = false; // 사람이 옮긴 뒤에는 창 크기가 바뀌어도 제자리로 되돌리지 않습니다
    const settle = () => {
      applyShape();
      computeHome();
      if (moved) { x = clamp(x, 0, maxX()); y = clamp(y, 0, maxY()); } else if (!gliding) { x = home.x; y = home.y; }
      render();
      kick();
    };
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(settle, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);

    applyShape();
    computeHome();
    gliding = !reduced();
    x = gliding ? maxX() : home.x;
    y = home.y;
    render();
    kick();
  }

  /* ---------- 유리 뒤에 까는 앱 화면 (구조 · 투명도) ---------- */
  const cell = (id) => `<music-cell art="${id}" name="${esc(ALBUMS[id].title)}" sub="${esc(ALBUMS[id].artist)}"></music-cell>`;
  const song = (id) => `<music-song art="${TRACKS[id].album}" name="${esc(TRACKS[id].title)}" artist="${esc(TRACKS[id].artist)}"></music-song>`;
  const shelf = (name, ids) => `<section class="sec"><music-section name="${name}"></music-section><div class="hs">${ids.map(cell).join('')}</div></section>`;
  const songs = `<div class="rows">${['goldberg-aria', 'nocturne', 'wtc-prelude-c', 'impromptu', 'valse', 'american', 'morning', 'figaro', 'hebrides', 'raindrop', 'vltava', 'mountain-king'].map(song).join('')}</div>`;
  const shelves = shelf('Piano at Night', ['nocturnes', 'preludes', 'impromptu']) + shelf('Recently Played', ['hebrides', 'figaro', 'peergynt']) + shelf('Chamber Music', ['american', 'wtc', 'goldberg']) + shelf('Orchestral', ['mavlast', 'peergynt', 'figaro']);
  const pageOf = (key) => (key === 'white' ? shelves : songs);
  const swatches = () => Object.entries(window.Sheet.LOOKS).map(([k, l], i) => `<button type="button" data-look="${k}" aria-pressed="${!i}" aria-label="${['흰 화면', '파란 재생 목록', '모래색 재생 목록', '올리브색 재생 목록'][i]}" style="--c:${l.swatch}"></button>`).join('');

  /* ---------- 구조: 앱의 유리를 네 겹으로 ----------
     왼쪽은 앱에 쓰인 요소 그대로이고, 오른쪽은 같은 유리를 겹마다 떼어 띄운 그림입니다.
     스위치는 양쪽에 함께 듣습니다. */
  function initLayers() {
    const { SCENES, paint } = window.Sheet;
    const stage = $('#layers-stage');
    const page = $('.page', stage);
    const player = $('glass-mini-player', stage);
    const stack = $('#layer-stack');
    const under = $('#layer-page');
    const range = $('#explode');
    const out = $('#explode-val');
    const plane = (k) => $(`[data-plane="${k}"]`, stack);
    const off = new Set();

    // 이름표: 판 끝에 꽂은 핀이 화면 어디에 보이는지 재어 그 자리에 놓습니다
    const labels = $('#layer-labels');
    const tag = {};
    const pins = $$('[data-name]', stack).map((p) => {
      const pin = p.appendChild(Object.assign(document.createElement('i'), { className: 'plane__pin' }));
      const label = labels.appendChild(document.createElement('span'));
      label.textContent = p.dataset.name;
      tag[p.dataset.plane] = label;
      return [pin, label];
    });
    let until = 0;
    let raf = 0;
    function place(t) {
      const box = labels.getBoundingClientRect();
      const at = pins.map(([pin]) => pin.getBoundingClientRect());
      pins.forEach(([, label], i) => { label.style.transform = `translate(${(at[i].left - box.left).toFixed(1)}px, ${(at[i].top - box.top).toFixed(1)}px)`; });
      raf = t < until ? requestAnimationFrame(place) : 0;
    }
    const track = () => { until = performance.now() + 640; if (!raf) raf = requestAnimationFrame(place); };

    // 분해도의 굴절 판: 바닥에 깔린 화면을 복제해, 떨어진 자리에서도 같은 곳을 비춥니다
    const bend = $('#layer-bend');
    const { refraction, bezel, blur } = Kit.SPEC.bar;
    LG.attach(bend, { pill: true, refraction, bezel, blur, dispersion: 0, saturation: 1, mirror: $('.mscreen', under), root: $('#layer-rig'), copy: true });
    $('#layer-icons').innerHTML = Kit.TABS.map(([id]) => Kit.icon(id)).join('');

    function show(key) {
      paint(stage, key);
      paint(stack, key);
      stack.parentNode.classList.toggle('is-dark', stack.dataset.tone === 'dark');
      page.innerHTML = pageOf(key);
      $('.scroller', stage).scrollTop = key === 'white' ? 58 : 20;
      $('.mscreen', under).innerHTML = SCENES.bottom(key);
      apply();
    }
    function apply() {
      stage.querySelectorAll('.gk').forEach((g) => {
        if (!g.__glass) return;
        Kit.glass(g); // 놓인 화면에 맞는 원래 값으로 되돌린 다음, 꺼 둔 겹만 뺍니다
        const o = {};
        if (off.has('face')) Object.assign(o, { tone: null, soft: null, saturation: 1 });
        if (off.has('bend')) o.refraction = 0.01;
        g.__glass.set(o);
      });
      ['face', 'bend', 'rim', 'shadow'].forEach((k) => {
        stage.classList.toggle('no-' + k, off.has(k));
        plane(k).classList.toggle('is-off', off.has(k));
        tag[k].classList.toggle('is-off', off.has(k));
      });
    }

    $$('[data-layer]').forEach((sw) => {
      const k = sw.dataset.layer;
      sw.addEventListener('click', () => {
        const on = sw.getAttribute('aria-checked') !== 'true';
        sw.setAttribute('aria-checked', String(on));
        off[on ? 'delete' : 'add'](k);
        apply();
      });
      const tile = sw.closest('.tile');
      tile.addEventListener('pointerenter', () => tag[k].classList.add('is-hot'));
      tile.addEventListener('pointerleave', () => tag[k].classList.remove('is-hot'));
    });

    // 바탕을 바꾸면 톤 곡선도 그 화면의 것으로 바뀝니다
    const looks = $('#layer-looks');
    looks.innerHTML = swatches();
    chipGroup($$('button', looks), (b) => show(b.dataset.look));

    player.addEventListener('player-toggle', () => player.toggleAttribute('playing'));
    const upd = () => {
      const gap = range.value * 0.7;
      stack.style.setProperty('--gap', gap.toFixed(1) + 'px');
      stack.style.setProperty('--fit', Math.min(1, 350 / (188 + gap * 4.05)).toFixed(3)); // 높이 벌릴수록 조금씩 멀어집니다
      labels.classList.toggle('is-flat', +range.value < 12);
      out.textContent = range.value + '%';
      track();
    };
    range.addEventListener('input', upd);
    new ResizeObserver(track).observe(labels);
    upd();
    show('white');
  }

  /* ---------- 투명도: 맑은 유리부터 짙은 유리까지 ----------
     가운데(50)는 kit.js에 적힌, 화면에서 잰 유리 그대로입니다.
     맑은 쪽으로 가면 톤 곡선을 풀고 흐림을 걷어 뒤 화면을 그대로 통과시키고,
     짙은 쪽으로 가면 뒤 화면을 더 넓게 번지게 한 다음 그 위에 면의 색(--g-face)을 칠합니다. */
  function initClarity() {
    const { LOOKS, paint } = window.Sheet;
    const stage = $('#clarity-stage');
    const page = $('.page', stage);
    const player = $('glass-mini-player', stage);
    const range = $('#clarity');
    const code = $('#clarity-code code');
    const ratioEl = $('#clarity-ratio');
    let key = 'white';

    const mix = (a, b, t) => a + (b - a) * t;
    const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    // kit.css의 --g-face와 같은 색
    const faceOf = (look) => (look.tone ? rgb(look.tint).map((v) => mix(1, v, look.tone === 'dark' ? 0.96 : 0.4)) : [0.98, 0.98, 0.98]);

    function recipe(v, spec, base) {
      const clear = Math.max(0, (50 - v) / 50);
      const deep = Math.max(0, (v - 50) / 50);
      const last = base.tone.length - 1;
      return {
        blur: +mix(spec.blur, 0.3, clear).toFixed(2),
        tone: base.tone.map((y, i) => +mix(y, i / last, clear * 0.9).toFixed(3)),
        soft: [+mix(mix(spec.wide, 6, clear), 30, deep).toFixed(1)].concat(base.sharp.map((k) => +mix(mix(k, 0.96, clear), 0.04, deep).toFixed(3))),
        saturation: +mix(base.saturation, 1, clear).toFixed(2),
        veil: +(deep * 0.92).toFixed(2),
      };
    }

    function apply() {
      const v = +range.value;
      const look = LOOKS[key];
      const base = Kit.TONES[look.tone === 'dark' ? 'dark' : 'light'];
      const flat = root.classList.contains('reduce-transparency');
      stage.querySelectorAll('.gk').forEach((g) => {
        if (!g.__glass || g.dataset.g === 'lens') return;
        const { veil, ...o } = recipe(v, Kit.SPEC[g.dataset.g || 'button'], base);
        g.__glass.set(o);
      });
      const r = recipe(v, Kit.SPEC.bar, base);
      // 투명도 줄이기를 켠 사람에게는 슬라이더가 어디에 있든 불투명한 면을 보여 줍니다
      stage.style.setProperty('--g-veil', flat ? 0.97 : r.veil);
      stage.style.setProperty('--g-flat', flat ? 0.97 : mix(0.12, 0.97, v / 100).toFixed(2));

      // 글자에 가장 불리한 뒤 화면(검은 글자에는 검정, 흰 글자에는 흰색)이 왔을 때의 대비
      const dark = look.tone === 'dark';
      const worst = dark ? r.tone[r.tone.length - 1] : r.tone[0];
      const veil = flat ? 0.97 : r.veil;
      const l = lum(faceOf(look).map((c) => mix(worst, c, veil)));
      const ratio = dark ? 1.05 / (l + 0.05) : (l + 0.05) / 0.05;
      ratioEl.textContent = ratio.toFixed(1) + ' : 1';
      ratioEl.classList.toggle('is-low', ratio < 4.5);
      $('#clarity-verdict').textContent = ratio < 4.5 ? '작은 글자의 기준 4.5 : 1에 못 미칩니다' : '작은 글자의 기준 4.5 : 1을 넘습니다';
      const name = v < 20 ? '맑게' : v < 45 ? '조금 맑게' : v <= 55 ? '기본' : v <= 80 ? '조금 짙게' : '짙게';
      $('#clarity-val').textContent = name;
      range.setAttribute('aria-valuetext', name);
      code.textContent = `glass.set({\n  blur: ${r.blur},\n  soft: [${r.soft.join(', ')}],\n  tone: [${r.tone.map((n) => String(n).replace(/^0(?=\.)/, '')).join(', ')}],\n  saturation: ${r.saturation}\n});\n\n.glass::before {\n  opacity: ${r.veil}; /* 면의 색 */\n}`;
    }
    function show(next) {
      key = next;
      paint(stage, key);
      page.innerHTML = pageOf(key);
      $('.scroller', stage).scrollTop = key === 'white' ? 72 : 20;
      stage.querySelectorAll('.gk').forEach((g) => { if (g.__glass) Kit.glass(g); });
      apply();
    }
    const looks = $('#clarity-looks');
    looks.innerHTML = swatches();
    chipGroup($$('button', looks), (b) => show(b.dataset.look));
    range.addEventListener('input', apply);
    document.addEventListener('a11ychange', apply);
    player.addEventListener('player-toggle', () => player.toggleAttribute('playing'));
    show('white');
  }

  /* ---------- 굴절 실험실 ---------- */
  function initLab() {
    const stage = $('#lab-stage');
    const panel = $('#lab-glass');
    const mapImg = $('#lab-map');
    const codeEl = $('#lab-code code');
    const keys = ['refraction', 'bezel', 'dispersion', 'blur', 'radius'];
    const inputs = Object.fromEntries(keys.map((k) => [k, $('#lab-' + k)]));
    const outs = Object.fromEntries(keys.map((k) => [k, $('#lab-' + k + '-val')]));
    let showMap = false;

    if (!canBend) $('#lab-note').hidden = false;

    const read = () => ({
      refraction: +inputs.refraction.value,
      bezel: +inputs.bezel.value,
      dispersion: inputs.dispersion.value / 100,
      blur: +inputs.blur.value,
      saturation: 1.1,
    });
    panel.style.borderRadius = inputs.radius.value + 'px';
    const glass = LG.attach(panel, Object.assign(read(), { mirror: stage }));

    function update() {
      panel.style.borderRadius = inputs.radius.value + 'px';
      panel.style.setProperty('--g-blur', (+inputs.refraction.value > 0 ? Math.max(3, +inputs.blur.value * 2) : +inputs.blur.value) + 'px');
      glass.set(read());
      outs.refraction.textContent = inputs.refraction.value;
      outs.bezel.textContent = inputs.bezel.value + 'px';
      outs.dispersion.textContent = inputs.dispersion.value + '%';
      outs.blur.textContent = inputs.blur.value + 'px';
      outs.radius.textContent = inputs.radius.value + 'px';
      codeEl.textContent = glass.source();
      if (showMap) mapImg.src = glass.mapURL;
    }
    keys.forEach((k) => inputs[k].addEventListener('input', update));

    // 재질(굴절률)을 고르면 굴절 강도·색수차·테두리 빛을 물리 값에 맞춥니다
    const nIn = $('#lab-n');
    const nChips = $$('[data-lab-n]');
    const LAB = { refraction: 100, hi: 0.8 };
    function applyMaterial(n) {
      const m = material(n);
      inputs.refraction.value = Math.round(clamp(LAB.refraction * m.refraction, 0, 160));
      inputs.dispersion.value = Math.round(m.dispersion * 100);
      syncRange(inputs.refraction);
      syncRange(inputs.dispersion);
      panel.style.setProperty('--g-hi', Math.min(1.6, LAB.hi * m.highlight).toFixed(2));
      $('#lab-n-val').textContent = n.toFixed(2);
      $('#lab-fact-dev').textContent = m.dev.toFixed(2);
      $('#lab-fact-r0').textContent = (m.r0 * 100).toFixed(1) + '%';
      $('#lab-fact-disp').textContent = m.disp.toFixed(4);
      pressWhere(nChips, (b) => Math.abs(+b.dataset.labN - n) < 0.006);
      update();
    }
    nIn.addEventListener('input', () => applyMaterial(+nIn.value));
    nChips.forEach((b) => b.addEventListener('click', () => {
      nIn.value = b.dataset.labN;
      syncRange(nIn);
      applyMaterial(+b.dataset.labN);
    }));
    // 굴절 강도나 색수차를 직접 바꾸면 더 이상 그 재질이 아니므로 선택을 풉니다
    ['refraction', 'dispersion'].forEach((k) => inputs[k].addEventListener('input', () => pressWhere(nChips, () => false)));

    const mover = movable(panel, stage);
    chipGroup($$('[data-labbg]'), (b) => setBg($('.bg', stage), b.dataset.labbg));

    $('#lab-showmap').addEventListener('click', (e) => {
      showMap = !showMap;
      e.currentTarget.setAttribute('aria-pressed', String(showMap));
      mapImg.hidden = !showMap;
      if (showMap) mapImg.src = glass.mapURL;
    });

    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { mover.place(); update(); }, 150);
    });

    applyMaterial(+nIn.value);
    mover.center(0.42, 0.42);
  }

  /* ---------- 필터가 하는 일: 같은 자리의 같은 화면에 한 단계씩 ---------- */
  function initPasses() {
    const { tone, sharp, saturation } = Kit.TONES.light;
    const base = { refraction: 0.01, bezel: 25, blur: 0.7, dispersion: 0, saturation: 1 };
    const STEP = {
      blur: {},
      map: {},
      bend: { refraction: 88 },
      tone: { refraction: 88, tone, soft: [24].concat(sharp), saturation },
    };
    $$('[data-pass]').forEach((el) => {
      const glass = LG.attach(el, Object.assign({}, base, STEP[el.dataset.pass], { mirror: el.closest('.stage') }));
      if (el.dataset.pass !== 'map') return;
      const img = new Image();
      img.alt = '';
      el.appendChild(img);
      new ResizeObserver(() => requestAnimationFrame(() => { glass.render(); img.src = glass.mapURL; })).observe(el);
    });
  }

  /* ---------- 광학: 스넬의 법칙 도해 ---------- */
  function initOptics() {
    const svg = $('#optics-svg');
    const nIn = $('#optics-n');
    const xIn = $('#optics-x');
    const g = (id) => document.getElementById(id);
    const C = { x: 420, y: 262 };
    const R = 160;
    const TOP = 102;
    const FLOOR = 262;
    const X_MIN = 120;
    const X_MAX = 576;
    const chips = $$('[data-n]');
    const deg = (r) => (r * 180) / Math.PI;
    const setLine = (el, x1, y1, x2, y2) => {
      el.setAttribute('x1', x1.toFixed(1));
      el.setAttribute('y1', y1.toFixed(1));
      el.setAttribute('x2', x2.toFixed(1));
      el.setAttribute('y2', y2.toFixed(1));
    };

    function draw() {
      const n = +nIn.value;
      const X = X_MIN + ((X_MAX - X_MIN) * xIn.value) / 100;
      let P;
      let N;
      if (X <= C.x) {
        P = { x: X, y: TOP };
        N = { x: 0, y: -1 };
      } else {
        const dx = X - C.x;
        const py = C.y - Math.sqrt(R * R - dx * dx);
        P = { x: X, y: py };
        N = { x: dx / R, y: (py - C.y) / R };
      }
      // 아래로 내려오는 빛 d = (0, 1). 표면 법선 N은 바깥(위)을 향합니다.
      const cosi = -N.y;
      const eta = 1 / n;
      const kk = 1 - eta * eta * (1 - cosi * cosi);
      const c2 = eta * cosi - Math.sqrt(Math.max(0, kk));
      const t = { x: c2 * N.x, y: eta + c2 * N.y };
      const s = (FLOOR - P.y) / t.y;
      const H = { x: clamp(P.x + s * t.x, 0, 640), y: FLOOR };
      const th1 = Math.acos(clamp(cosi, -1, 1));
      const th2 = Math.asin(clamp(eta * Math.sin(th1), -1, 1));
      const R0 = ((n - 1) / (n + 1)) ** 2;
      const Rf = n <= 1.001 ? 0 : R0 + (1 - R0) * (1 - cosi) ** 5;
      const refl = { x: 2 * cosi * N.x, y: 1 + 2 * cosi * N.y };

      g('optics-handle').setAttribute('cx', X.toFixed(1));
      setLine(g('optics-in'), X, 26, P.x, P.y);
      setLine(g('optics-out'), P.x, P.y, H.x, H.y);
      setLine(g('optics-ghost'), X, P.y, X, FLOOR);
      setLine(g('optics-normal'), P.x - N.x * 44, P.y - N.y * 44, P.x + N.x * 44, P.y + N.y * 44);
      setLine(g('optics-reflect'), P.x, P.y, P.x + refl.x * 80, P.y + refl.y * 80);
      g('optics-reflect').style.opacity = clamp(Rf * 5, 0.08, 1).toFixed(2);
      g('optics-hit').setAttribute('cx', H.x.toFixed(1));
      const shift = H.x - X;
      g('optics-shift').setAttribute('d', Math.abs(shift) < 0.5 ? '' : `M${X.toFixed(1)} 276 V288 M${X.toFixed(1)} 282 H${H.x.toFixed(1)} M${H.x.toFixed(1)} 276 V288`);

      g('ro-t1').textContent = deg(th1).toFixed(1) + '°';
      g('ro-t2').textContent = deg(th2).toFixed(1) + '°';
      g('ro-dx').textContent = Math.abs(shift).toFixed(1) + 'px';
      g('ro-r').textContent = (Rf * 100).toFixed(1) + '%';
      g('optics-n-val').textContent = n.toFixed(2);
      g('optics-x-val').textContent = X <= C.x ? '평평한 가운데' : '곡면 베젤';
      pressWhere(chips, (b) => Math.abs(+b.dataset.n - n) < 0.005);
    }

    nIn.addEventListener('input', draw);
    xIn.addEventListener('input', draw);
    chips.forEach((b) => b.addEventListener('click', () => {
      nIn.value = b.dataset.n;
      syncRange(nIn);
      draw();
    }));

    const toX = (clientX, clientY) => {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      xIn.value = clamp(((p.x - X_MIN) / (X_MAX - X_MIN)) * 100, 0, 100);
      syncRange(xIn);
      draw();
    };
    drag(svg, {
      start(e) { toX(e.clientX, e.clientY); return {}; },
      move({ ev }) { toX(ev.clientX, ev.clientY); },
    });
    draw();
  }

  /* ---------- 인터랙션: 세그먼트 컨트롤 ---------- */
  function initSegmented() {
    const seg = $('#seg');
    const pill = $('#seg-pill');
    const opts = $$('.seg__opt', seg);
    const glass = LG.attach(pill, { refraction: 30, bezel: 13, blur: 0, dispersion: 0, saturation: 1, active: false, mirror: seg });
    const PAD = 4;
    const ELASTIC = 8;
    let idx = 0;
    let w = 0;
    let pos = 0;
    let suppressClick = false;

    function setPos(p, sx = 1, sy = 1) {
      pos = p;
      pill.style.setProperty('--seg-x', p.toFixed(1) + 'px');
      pill.style.setProperty('--seg-sx', sx.toFixed(3));
      pill.style.setProperty('--seg-sy', sy.toFixed(3));
    }
    function measure() {
      w = opts[0].offsetWidth;
      pill.style.setProperty('--seg-w', w + 'px');
      setPos(idx * w);
    }
    function select(i, focus) {
      idx = i;
      opts.forEach((o, k) => {
        o.setAttribute('aria-checked', String(k === i));
        o.tabIndex = k === i ? 0 : -1;
      });
      setPos(i * w);
      if (focus) opts[i].focus();
    }

    opts.forEach((o, i) => o.addEventListener('click', () => {
      if (suppressClick) return;
      select(i);
    }));
    seg.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      select((idx + d + opts.length) % opts.length, true);
    });

    drag(seg, {
      threshold: 3,
      start(e) {
        const local = e.clientX - seg.getBoundingClientRect().left - PAD;
        return { onPill: local >= pos - 4 && local <= pos + w + 4, start: pos };
      },
      move({ dx, vx, ctx }) {
        if (!ctx.onPill) return;
        if (!seg.classList.contains('is-dragging')) {
          seg.classList.add('is-dragging');
          glass.setActive(true);
        }
        const max = (opts.length - 1) * w;
        let p = ctx.start + dx;
        if (p < 0) p = -ELASTIC * (1 - Math.exp(p / 40));
        else if (p > max) p = max + ELASTIC * (1 - Math.exp(-(p - max) / 40));
        const st = clamp(Math.abs(vx) * 0.12, 0, 0.16);
        setPos(p, 1.08 + st, 1.08 - st * 0.5);
      },
      end({ active, ctx }) {
        if (!ctx.onPill || !active) return;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
        seg.classList.remove('is-dragging');
        select(clamp(Math.round(pos / w), 0, opts.length - 1));
        setTimeout(() => { if (!seg.classList.contains('is-dragging')) glass.setActive(false); }, 260);
      },
    });

    new ResizeObserver(measure).observe(seg);
    measure();
    select(0);
  }

  /* ---------- 인터랙션: 스위치 ---------- */
  function initSwitch() {
    const sw = $('#gswitch');
    const thumb = $('#gswitch-thumb');
    const glass = LG.attach(thumb, { refraction: 26, bezel: 11, blur: 0, dispersion: 0, saturation: 1, active: false, mirror: sw });
    let offTimer = 0;
    const press = () => {
      clearTimeout(offTimer);
      sw.classList.add('is-pressed');
      glass.setActive(true);
    };
    const release = () => {
      if (!sw.classList.contains('is-pressed')) return;
      sw.classList.remove('is-pressed');
      offTimer = setTimeout(() => glass.setActive(false), 260);
    };
    sw.addEventListener('pointerdown', (e) => { if (e.button === 0) press(); });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    sw.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') press(); });
    sw.addEventListener('keyup', release);
    sw.addEventListener('blur', release);
    sw.addEventListener('click', () => {
      sw.setAttribute('aria-checked', String(sw.getAttribute('aria-checked') !== 'true'));
    });
  }

  /* ---------- 인터랙션: 슬라이더 ---------- */
  function initSlider() {
    const sl = $('#gslider');
    const track = $('.gslider__track', sl);
    const thumb = $('#gslider-thumb');
    const glass = LG.attach(thumb, { refraction: 26, bezel: 11, blur: 0, dispersion: 0, saturation: 1, active: false, mirror: sl });
    let v = 40;
    let offTimer = 0;

    function set(nv) {
      v = clamp(Math.round(nv), 0, 100);
      sl.style.setProperty('--vr', (v / 100).toFixed(3));
      sl.style.setProperty('--vx', ((v / 100) * track.offsetWidth).toFixed(1) + 'px');
      sl.setAttribute('aria-valuenow', String(v));
    }
    const fromX = (clientX) => {
      const r = track.getBoundingClientRect();
      return ((clientX - r.left) / r.width) * 100;
    };
    drag(sl, {
      start(e) {
        clearTimeout(offTimer);
        sl.classList.add('is-dragging');
        glass.setActive(true);
        set(fromX(e.clientX));
        return {};
      },
      move({ ev }) { set(fromX(ev.clientX)); },
      end() {
        sl.classList.remove('is-dragging');
        offTimer = setTimeout(() => glass.setActive(false), 300);
      },
    });
    sl.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key];
      if (e.key === 'Home') set(0);
      else if (e.key === 'End') set(100);
      else if (d) set(v + d);
      else return;
      e.preventDefault();
    });
    new ResizeObserver(() => set(v)).observe(track);
    set(v);
  }

  /* ---------- 인터랙션: 스프링 곡선 ---------- */
  function initSpring() {
    const y1In = $('#spring-y1');
    const curve = $('#spring-curve');
    const peak = $('#spring-peak');
    const code = $('#spring-code');
    const over = $('#spring-over');
    const out = $('#spring-y1-val');
    const rail = $('.spring__rail');
    const dot = $('#spring-dot');
    const X1 = 0.34;
    const X2 = 0.64;
    const Y2 = 1;
    const gx = (t) => 30 + t * 220;
    const gy = (p) => 190 - p * 110;

    function update() {
      const y1 = +y1In.value;
      curve.setAttribute('d', `M${gx(0)} ${gy(0)} C${gx(X1).toFixed(1)} ${gy(y1).toFixed(1)} ${gx(X2).toFixed(1)} ${gy(Y2).toFixed(1)} ${gx(1)} ${gy(1)}`);
      let best = { x: 1, y: 1 };
      for (let i = 0; i <= 200; i++) {
        const s = i / 200;
        const m = 1 - s;
        const by = 3 * m * m * s * y1 + 3 * m * s * s * Y2 + s * s * s;
        const bx = 3 * m * m * s * X1 + 3 * m * s * s * X2 + s * s * s;
        if (by > best.y) best = { x: bx, y: by };
      }
      peak.setAttribute('cx', gx(best.x).toFixed(1));
      peak.setAttribute('cy', gy(best.y).toFixed(1));
      const str = `cubic-bezier(${X1}, ${y1.toFixed(2)}, ${X2}, ${Y2})`;
      code.textContent = str;
      out.textContent = y1.toFixed(2);
      over.textContent = best.y > 1.004 ? `최대 오버슈트 +${((best.y - 1) * 100).toFixed(0)}%` : '오버슈트 없음';
      root.style.setProperty('--spring', str);
    }
    const setRail = () => rail.style.setProperty('--rail-x', Math.max(0, rail.clientWidth - dot.offsetWidth - 8) + 'px');

    y1In.addEventListener('input', update);
    $('#spring-play').addEventListener('click', () => {
      setRail();
      rail.classList.toggle('is-end');
    });
    window.addEventListener('resize', setRail);
    setRail();
    update();
  }

  /* ---------- 직접 만들기 ----------
     밝은 유리와 어두운 유리는 앱의 탭 막대에 쓴 값입니다 (kit/kit.js의 SPEC, TONES) */
  const PRESETS = {
    light: { face: 'light', refraction: 60, bezel: 17, dispersion: 0, blur: 0.7, saturation: 130, radius: 32, tint: '#ffffff', tintA: 0, hi: 85, shadow: 14, fg: 'dark' },
    dark: { face: 'dark', refraction: 60, bezel: 17, dispersion: 0, blur: 0.7, saturation: 105, radius: 32, tint: '#1c1c1e', tintA: 38, hi: 45, shadow: 26, fg: 'light' },
    clear: { face: 'none', refraction: 84, bezel: 22, dispersion: 0, blur: 0.6, saturation: 110, radius: 32, tint: '#ffffff', tintA: 0, hi: 80, shadow: 40, fg: 'light' },
    tinted: { face: 'light', refraction: 60, bezel: 17, dispersion: 0, blur: 0.7, saturation: 130, radius: 32, tint: '#0a84ff', tintA: 68, hi: 45, shadow: 20, fg: 'light' },
    glassmorphism: { face: 'none', refraction: 0, bezel: 17, dispersion: 0, blur: 16, saturation: 100, radius: 16, tint: '#ffffff', tintA: 16, hi: 30, shadow: 60, fg: 'light' },
    ios7: { face: 'none', refraction: 0, bezel: 17, dispersion: 0, blur: 30, saturation: 180, radius: 0, tint: '#ffffff', tintA: 62, hi: 0, shadow: 0, fg: 'dark' },
  };
  const SHAPES = { bar: { w: 360, h: 64, wide: 18 }, card: { w: 260, h: 172, wide: 26 }, circle: { w: 92, h: 92, wide: 14 } };
  const MENU = [['queue', 'Play Next'], ['plus', 'Add to Library'], ['share', 'Share Song']];
  const ONLINE = /^https?:$/.test(location.protocol);
  // 복사용 HTML의 페이지 배경. 사이트에서 열었으면 그 사진의 주소를, 파일로 열었으면 파일 이름을 씁니다
  const pageBg = (name) => {
    const p = PHOTO_BG[name];
    return p ? `${p.color} url("${ONLINE ? new URL('assets/' + p.src, location.href).href : p.src}") ${p.pos} / cover no-repeat fixed` : '#fff';
  };
  const isLightBg = (name) => name === 'text' || !!(PHOTO_BG[name] && PHOTO_BG[name].light);
  let applyPreset = () => {};

  function initBuilder() {
    const stage = $('#build-stage');
    const el = $('#build-glass');
    const inputs = $$('#build-form .range');
    const presetBtns = $$('[data-preset]');
    const shapeBtns = $$('#build-shapes .chip');
    const bgBtns = $$('[data-buildbg]');
    const fgBtns = $$('[data-fg]');
    const faceBtns = $$('[data-face]');
    const swatches = $$('#build-swatches .swatch[data-tint]');
    const customTint = $('#b-tint-custom');
    const customWrap = customTint.closest('.swatch--custom');
    const codeTabs = $$('#code-tabs .chip');
    const codeOut = $('#code-out code');
    const state = Object.assign({ shape: 'bar', bg: 'landscape', code: 'html' }, PRESETS.light);
    const glass = LG.attach(el, { mirror: stage });
    refreshOnShapeEnd(el);
    const mover = movable(el, stage);
    $('.bw--bar', el).innerHTML = `<img src="${Kit.cover('preludes', true)}" alt="" width="40" height="40"><p><b>Raindrop</b><span>Frédéric Chopin</span></p>${Kit.icon('play')}${Kit.icon('next')}`;
    $('.bw--card', el).innerHTML = MENU.map(([ic, label]) => `<p>${Kit.icon(ic)}${label}</p>`).join('');
    $('.bw--circle', el).innerHTML = Kit.icon('play');

    const fmt = {
      refraction: (v) => String(v),
      bezel: (v) => v + 'px',
      dispersion: (v) => v + '%',
      blur: (v) => +v.toFixed(1) + 'px',
      saturation: (v) => v + '%',
      radius: (v) => v + 'px',
      tintA: (v) => v + '%',
      hi: (v) => v + '%',
      shadow: (v) => v + '%',
    };

    const hexToRgb = (hex) => {
      const n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const rgba = (hex, a) => `rgb(${hexToRgb(hex).join(' ')} / ${+a.toFixed(2)})`;
    // 굴절을 못 쓰는 브라우저에서 보일 면의 색: 밝은 유리와 어두운 유리의 바탕색 위에 색조를 얹습니다
    const flat = (s) => {
      const a = s.tintA / 100;
      if (s.face === 'none') return rgba(s.tint, a);
      const [base, alpha] = s.face === 'light' ? [[250, 250, 250], 0.74] : [[44, 44, 46], 0.6];
      const mix = hexToRgb(s.tint).map((c, i) => Math.round(c * a + base[i] * (1 - a)));
      return `rgb(${mix.join(' ')} / ${+(1 - (1 - alpha) * (1 - a)).toFixed(2)})`;
    };
    const flatBlur = (s) => (s.face === 'none' && s.refraction === 0 ? s.blur : Math.max(6, s.blur));
    const shade = (s) => `0 ${Math.round(4 + s.shadow * 0.08)}px ${Math.round(16 + s.shadow * 0.24)}px rgb(0 0 0 / ${+(s.shadow * 0.003).toFixed(3)})`;
    const lineColor = (s) => (s.hi || s.shadow ? `rgb(0 0 0 / ${s.face === 'light' ? 0.15 : 0.22})` : 'transparent');
    /** 면: 톤 곡선, 넓은 번짐, 또렷한 상을 섞는 비율 */
    const faceOf = (s) => {
      const t = Kit.TONES[s.face];
      return t ? { tone: t.tone, soft: [SHAPES[s.shape].wide].concat(t.sharp) } : { tone: null, soft: null };
    };
    const white = (a) => `rgb(255 255 255 / ${+Math.min(1, a).toFixed(2)})`;

    function dims(scaled) {
      const base = SHAPES[state.shape];
      let w = base.w;
      let h = base.h;
      if (scaled) {
        const s = Math.min(1, (stage.clientWidth - 32) / w);
        w = Math.round(w * s);
        if (state.shape === 'circle') h = w;
      }
      const r = state.shape === 'circle' ? w / 2 : Math.min(state.radius, h / 2);
      return { w, h, r };
    }

    function syncControls() {
      inputs.forEach((i) => {
        const k = i.dataset.key;
        i.value = state[k];
        syncRange(i);
        $('#' + i.id + '-val').textContent = fmt[k](state[k]);
      });
      const known = swatches.some((s) => s.dataset.tint === state.tint);
      swatches.forEach((s) => s.setAttribute('aria-checked', String(s.dataset.tint === state.tint)));
      customWrap.classList.toggle('is-on', !known);
      if (!known) customTint.value = state.tint;
      pressWhere(fgBtns, (b) => b.dataset.fg === state.fg);
      pressWhere(faceBtns, (b) => b.dataset.face === state.face);
      pressWhere(shapeBtns, (b) => b.dataset.shape === state.shape);
      $('#b-radius').disabled = state.shape === 'circle';
      customWrap.style.setProperty('--c', known ? '' : state.tint);
    }

    function apply() {
      const s = state;
      const { w, h, r } = dims(true);
      el.dataset.shape = s.shape;
      el.style.setProperty('--bw', w + 'px');
      el.style.setProperty('--bh', h + 'px');
      el.style.setProperty('--br', r + 'px');
      // 굴절하는 동안에는 필터 안의 톤 곡선이 면을 만들므로 색조만 얹습니다
      el.style.setProperty('--g-tint', canBend && s.refraction > 0 ? rgba(s.tint, s.tintA / 100) : flat(s));
      el.style.setProperty('--g-hi', (s.hi / 100).toFixed(2));
      el.style.setProperty('--g-line', lineColor(s));
      el.style.setProperty('--g-shadow', shade(s));
      el.style.setProperty('--g-blur', flatBlur(s) + 'px');
      el.style.setProperty('--g-sat', s.saturation + '%');
      el.style.color = s.fg === 'light' ? '#fff' : '#000';
      glass.set(Object.assign({
        refraction: s.refraction,
        bezel: s.bezel,
        dispersion: s.dispersion / 100,
        blur: s.blur,
        saturation: s.saturation / 100,
      }, faceOf(s)));
      renderCode();
    }

    /* ----- 코드 생성 ----- */
    function filterMarkup(w, h) {
      const s = state;
      const S = s.refraction;
      const lines = [
        `<filter id="liquid-glass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">`,
        `  <feGaussianBlur in="SourceGraphic" stdDeviation="${s.blur}" result="blur"/>`,
        `  <feImage id="liquid-glass-map" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>`,
      ];
      if (s.dispersion > 0) {
        const spread = (s.dispersion / 100) * 0.18;
        const ch = [
          ['r', S * (1 - spread), '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
          ['g', S, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
          ['b', S * (1 + spread), '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
        ];
        lines.push('  <!-- 빨강·초록·파랑을 조금씩 다르게 밀어 색수차를 만듭니다 -->');
        ch.forEach(([n, sc, m]) => {
          lines.push(`  <feDisplacementMap in="blur" in2="map" scale="${sc.toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/>`);
          lines.push(`  <feColorMatrix in="d${n}" type="matrix" values="${m}" result="c${n}"/>`);
        });
        lines.push('  <feBlend in="cr" in2="cg" mode="screen" result="rg"/>');
        lines.push('  <feBlend in="rg" in2="cb" mode="screen" result="refract"/>');
      } else {
        lines.push(`  <feDisplacementMap in="blur" in2="map" scale="${S}" xChannelSelector="R" yChannelSelector="G" result="refract"/>`);
      }
      const { tone, soft } = faceOf(s);
      if (tone) {
        const k = (v) => +v.toFixed(3);
        const [wide, dark, light] = soft;
        lines.push(
          '  <!-- 면: 넓게 번진 상을 섞고, 밝기 범위를 좁혀 위에 놓인 글자가 읽히게 합니다 -->',
          `  <feGaussianBlur in="refract" stdDeviation="${wide}" result="wide"/>`,
          '  <feComponentTransfer in="wide" result="soft"><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>',
          `  <feComposite in="refract" in2="soft" operator="arithmetic" k1="${k(light - dark)}" k2="${k(dark)}" k3="${k(1 - light)}" k4="0" result="mixed"/>`,
          '  <feComponentTransfer in="mixed" result="toned">',
          ...['R', 'G', 'B'].map((c) => `    <feFunc${c} type="table" tableValues="${tone.join(' ')}"/>`),
          '  </feComponentTransfer>',
        );
      }
      lines.push(`  <feColorMatrix in="${tone ? 'toned' : 'refract'}" type="saturate" values="${(s.saturation / 100).toFixed(2)}"/>`);
      lines.push('</filter>');
      return lines;
    }

    // 30 × 30 칸에 그린 아이콘을 글자색을 따르는 SVG로 넣습니다
    const svg = (name) => `<svg viewBox="0 0 30 30" width="30" height="30" aria-hidden="true">${Kit.ICONS[name]}</svg>`;
    function contentMarkup() {
      if (state.shape === 'card') return MENU.map(([ic, label]) => `  <button type="button">${svg(ic)}${label}</button>`);
      if (state.shape === 'circle') return [`  <button type="button" aria-label="Play">${svg('play')}</button>`];
      return ['  <span class="art"></span>', '  <p><b>Raindrop</b><br>Frédéric Chopin</p>', `  <button type="button" aria-label="Play">${svg('play')}</button>`, `  <button type="button" aria-label="Next">${svg('next')}</button>`];
    }

    function snippet() {
      const s = state;
      const { w, h, r } = dims(false);
      const refract = s.refraction > 0;
      const hi = s.hi / 100;
      const css = [];
      const html = [];
      if (refract) {
        html.push('<!-- 1. SVG 굴절 필터: 페이지에 한 번만 넣습니다 -->');
        html.push('<svg width="0" height="0" style="position:absolute" aria-hidden="true">');
        filterMarkup(w, h).forEach((l) => html.push('  ' + l));
        html.push('</svg>', '');
        html.push('<!-- 2. 유리 요소 -->');
      }
      html.push(`<div class="liquid-glass liquid-glass--${s.shape}">`, ...contentMarkup(), '</div>');

      css.push(
        '.liquid-glass {',
        '  position: relative;',
        '  isolation: isolate;',
        `  width: ${w}px;`,
        '  max-width: calc(100% - 32px);',
        `  height: ${h}px;`,
        `  border-radius: ${r}px;`,
        `  color: ${s.fg === 'light' ? '#fff' : '#000'};`,
        '',
        refract ? '  /* 면: 굴절을 쓸 수 없는 브라우저에서 보이는 모습 */' : '  /* 면 */',
        `  background-color: ${flat(s)};`,
        `  -webkit-backdrop-filter: blur(${+flatBlur(s).toFixed(1)}px) saturate(${s.saturation}%);`,
        `  backdrop-filter: blur(${+flatBlur(s).toFixed(1)}px) saturate(${s.saturation}%);`,
      );
      if (s.hi || s.shadow) {
        css.push(
          '',
          '  /* 머리카락 굵기의 선과 옅은 그림자 */',
          '  box-shadow:',
          `    0 0 0 .5px ${lineColor(s)},`,
          `    ${shade(s)};`,
        );
      }
      css.push('}');
      if (refract) {
        css.push(
          '',
          '/* 굴절: Chromium에서는 뒤 화면에 SVG 필터를 겁니다 (JS가 클래스를 붙입니다).',
          '   밝기는 필터 안의 톤 곡선이 정하므로 면의 색을 걷어 냅니다 */',
          '.liquid-glass.is-refractive {',
          `  background-color: ${s.tintA ? rgba(s.tint, s.tintA / 100) : 'transparent'};`,
          '  backdrop-filter: url(#liquid-glass);',
          '}',
        );
      }
      if (hi > 0) {
        css.push(
          '',
          '/* 테두리: 위아래로만 맺히는 가는 빛 */',
          '.liquid-glass::after {',
          '  content: "";',
          '  position: absolute;',
          '  inset: 0;',
          '  border-radius: inherit;',
          '  box-shadow:',
          `    inset 0 .6px .4px ${white(hi)},`,
          `    inset 0 -.6px .4px ${white(hi)};`,
          '  pointer-events: none;',
          '}',
        );
      }
      css.push(
        '',
        '@media (prefers-reduced-transparency: reduce) {',
        '  .liquid-glass, .liquid-glass.is-refractive {',
        '    -webkit-backdrop-filter: none;',
        '    backdrop-filter: none;',
        `    background-color: ${s.fg === 'light' ? '#2c2c2e' : '#fafafa'};`,
        '  }',
        '}',
      );

      const js = refract ? [
        '// 변위 맵: 가장자리(베젤)에서만 배경을 안쪽으로 끌어당깁니다.',
        '// R = 가로, G = 세로 변위. 128은 제자리입니다.',
        '(function () {',
        "  const el = document.querySelector('.liquid-glass');",
        "  const map = document.getElementById('liquid-glass-map');",
        `  const BEZEL = ${s.bezel};`,
        '',
        '  const brands = navigator.userAgentData && navigator.userAgentData.brands;',
        '  const chromium = !!brands && brands.some((b) => /Chrom|Edge/.test(b.brand));',
        "  if (!chromium || !CSS.supports('backdrop-filter', 'url(#a)')) return;",
        '',
        '  const w = el.offsetWidth;',
        '  const h = el.offsetHeight;',
        '  const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);',
        "  const canvas = document.createElement('canvas');",
        '  canvas.width = w;',
        '  canvas.height = h;',
        "  const ctx = canvas.getContext('2d');",
        '  const img = ctx.createImageData(w, h);',
        '',
        '  for (let y = 0; y < h; y++) {',
        '    for (let x = 0; x < w; x++) {',
        '      const px = x + 0.5 - w / 2;',
        '      const py = y + 0.5 - h / 2;',
        '      const qx = Math.abs(px) - (w / 2 - r);',
        '      const qy = Math.abs(py) - (h / 2 - r);',
        '      let d, nx = 0, ny = 0;',
        '      if (qx > 0 && qy > 0) {',
        '        const l = Math.hypot(qx, qy);',
        '        d = l - r;',
        '        nx = (Math.sign(px) * qx) / l;',
        '        ny = (Math.sign(py) * qy) / l;',
        '      } else if (qx > qy) {',
        '        d = qx - r;',
        '        nx = Math.sign(px);',
        '      } else {',
        '        d = qy - r;',
        '        ny = Math.sign(py);',
        '      }',
        '      const t = Math.max(0, Math.min(1, 1 + d / BEZEL)); // 가장자리 1 → 안쪽 0',
        '      const m = 1 - Math.sqrt(1 - t * t);                 // 원호 모양의 볼록한 테두리',
        '      const i = (y * w + x) * 4;',
        '      img.data[i] = 128 - nx * m * 127;',
        '      img.data[i + 1] = 128 - ny * m * 127;',
        '      img.data[i + 2] = 128;',
        '      img.data[i + 3] = 255;',
        '    }',
        '  }',
        '  ctx.putImageData(img, 0, 0);',
        "  map.setAttribute('href', canvas.toDataURL());",
        "  el.classList.add('is-refractive');",
        '})();',
      ] : ['// 굴절이 0이면 JS가 필요 없습니다. CSS만으로 동작합니다.'];

      return { html: html.join('\n'), css: css.join('\n'), js: js.join('\n'), refract };
    }

    function fullHTML() {
      const s = snippet();
      const pageCss = [
        '/* 데모용 페이지 */',
        'body {',
        '  margin: 0;',
        '  min-height: 100vh;',
        '  display: grid;',
        '  place-items: center;',
        '  font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;',
        ...(PHOTO_BG[state.bg] ? [`  /* 다른 사진으로 바꾸어도 됩니다${ONLINE ? '' : `. ${PHOTO_BG[state.bg].src} 파일을 이 HTML과 같은 폴더에 두세요`} */`] : []),
        `  background: ${pageBg(state.bg)};`,
        '}',
        // 글자 배경은 큰 글씨를 깔아 굴절이 잘 보이게 합니다
        ...(state.bg === 'text' ? [
          'body::before {',
          '  content: "LIQUID GLASS";',
          '  position: fixed;',
          '  inset: 0;',
          '  z-index: -1;',
          '  display: grid;',
          '  place-items: center;',
          '  font: 800 14vw/1 system-ui, sans-serif;',
          '  letter-spacing: -0.05em;',
          '  color: #1d1d1f;',
          '}',
        ] : []),
        '.liquid-glass { display: flex; align-items: center; font-size: 15px; line-height: 1.3; }',
        '.liquid-glass button { display: flex; align-items: center; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }',
        ...({
          bar: ['.liquid-glass { gap: 14px; padding: 0 18px; box-sizing: border-box; }', '.liquid-glass p { flex: 1; margin: 0; }', '.art { width: 40px; height: 40px; border-radius: 9px; background: #7d3f2c; }'],
          card: ['.liquid-glass { flex-direction: column; align-items: stretch; justify-content: center; }', '.liquid-glass button { gap: 14px; height: 44px; padding: 0 20px; font-size: 17px; }'],
          circle: ['.liquid-glass { justify-content: center; }', '.liquid-glass svg { width: 44px; height: 44px; }'],
        }[state.shape]),
      ].join('\n');
      return [
        '<!doctype html>',
        '<html lang="ko">',
        '<head>',
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>Liquid Glass</title>',
        '<style>',
        pageCss,
        '',
        s.css,
        '</style>',
        '</head>',
        '<body>',
        s.html,
        s.refract ? '<script>\n' + s.js + '\n</' + 'script>' : '',
        '</body>',
        '</html>',
        '',
      ].join('\n');
    }

    function renderCode() {
      codeOut.textContent = snippet()[state.code];
    }

    /* ----- 이벤트 ----- */
    inputs.forEach((i) => i.addEventListener('input', () => {
      state[i.dataset.key] = +i.value;
      $('#' + i.id + '-val').textContent = fmt[i.dataset.key](state[i.dataset.key]);
      pressWhere(presetBtns, () => false);
      apply();
    }));
    swatches.forEach((sw) => sw.addEventListener('click', () => {
      state.tint = sw.dataset.tint;
      if (state.tintA < 10) state.tintA = 40;
      syncControls();
      apply();
    }));
    customTint.addEventListener('input', () => {
      state.tint = customTint.value;
      if (state.tintA < 10) state.tintA = 40;
      syncControls();
      apply();
    });
    // 밝은 배경으로 옮기면 글자를 어둡게 바꾸고, 그렇게 자동으로 바꾼 경우에만 어두운 배경에서 되돌립니다
    let fgAuto = false;
    chipGroup(fgBtns, (b) => { state.fg = b.dataset.fg; fgAuto = false; apply(); });
    // 면을 고르면 그 면 위에서 읽히는 글자색을 함께 고릅니다
    chipGroup(faceBtns, (b) => {
      state.face = b.dataset.face;
      state.fg = state.face === 'light' || (state.face === 'none' && isLightBg(state.bg)) ? 'dark' : 'light';
      fgAuto = false;
      pressWhere(presetBtns, () => false);
      syncControls();
      apply();
    });
    chipGroup(shapeBtns, (b) => {
      state.shape = b.dataset.shape;
      syncControls();
      apply();
      requestAnimationFrame(() => mover.place());
    });
    chipGroup(bgBtns, (b) => {
      state.bg = b.dataset.buildbg;
      setBg($('.bg', stage), state.bg);
      const light = isLightBg(state.bg);
      if (state.face !== 'none') { apply(); return; } // 밝기를 고른 유리는 어떤 배경에서도 그대로 읽힙니다
      if (light && state.fg === 'light' && state.tintA < 30) {
        state.fg = 'dark';
        fgAuto = true;
        syncControls();
        apply();
      } else if (!light && fgAuto && state.fg === 'dark') {
        state.fg = 'light';
        fgAuto = false;
        syncControls();
        apply();
      } else apply();
    });
    applyPreset = (name) => {
      Object.assign(state, PRESETS[name]);
      fgAuto = false;
      if (state.face === 'none' && state.tintA < 30 && isLightBg(state.bg)) { state.fg = 'dark'; fgAuto = true; }
      pressWhere(presetBtns, (b) => b.dataset.preset === name);
      syncControls();
      apply();
    };
    presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
    codeTabs.forEach((b) => b.addEventListener('click', () => {
      state.code = b.dataset.code;
      codeTabs.forEach((x) => {
        x.setAttribute('aria-pressed', String(x === b));
        x.setAttribute('aria-selected', String(x === b));
      });
      renderCode();
    }));
    $('#build-form').addEventListener('submit', (e) => e.preventDefault());

    $('#code-copy').addEventListener('click', () => {
      const text = fullHTML();
      const fallback = () => {
        codeOut.textContent = text;
        const range = document.createRange();
        range.selectNodeContents(codeOut);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        toast('코드를 선택했습니다. ⌘C 또는 Ctrl+C로 복사하세요');
      };
      try {
        navigator.clipboard.writeText(text).then(() => toast('전체 HTML을 복사했습니다'), fallback);
      } catch (e) {
        fallback();
      }
    });

    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { apply(); mover.place(); }, 150);
    });

    syncControls();
    apply();
    requestAnimationFrame(() => mover.center(0.5, 0.45));
  }

  /* ---------- 비교 ---------- */
  function initCompare() {
    const el = $('#compare-liquid');
    const { tone, sharp, saturation } = Kit.TONES.light;
    LG.attach(el, { refraction: 60, bezel: 18, blur: 0.7, dispersion: 0, saturation, tone, soft: [20].concat(sharp), mirror: el.closest('.stage') });
    $$('[data-topreset]').forEach((b) => b.addEventListener('click', () => {
      applyPreset(b.dataset.topreset);
      document.getElementById('build').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
    }));
  }

  /* ---------- 성능: 유리 개수와 프레임 ----------
     앨범 벽을 매 프레임 조금씩 넘기며, 그 위에 앱의 둥근 유리 버튼을 늘어놓고 프레임을 셉니다. */
  function initPerf() {
    const stage = $('#perf-stage');
    const pan = $('#perf-pan');
    const grid = $('#perf-grid');
    const countIn = $('#perf-count');
    const countOut = $('#perf-count-val');
    const fpsEl = $('#perf-fps');
    const msEl = $('#perf-ms');
    const { tone, sharp, saturation } = Kit.TONES.light;
    const { refraction, bezel, blur, wide } = Kit.SPEC.button;
    const OPTS = { pill: true, refraction, bezel, blur, dispersion: 0, saturation, tone, soft: [wide].concat(sharp) };
    const ICONS = ['play', 'next', 'star', 'share', 'more', 'plus', 'shuffle', 'repeat', 'search', 'mic'];
    const buttons = [];
    let mode = 'refract';
    let raf = 0;

    function applyMode() {
      grid.classList.toggle('is-none', mode === 'none');
      buttons.forEach((b) => {
        if (mode === 'refract') LG.attach(b, Object.assign({ mirror: pan }, OPTS)).setActive(true);
        else if (b.__glass) b.__glass.setActive(false);
      });
    }
    function build() {
      const n = +countIn.value;
      countOut.textContent = n + '개';
      while (buttons.length > n) {
        const b = buttons.pop();
        if (b.__glass) b.__glass.destroy();
        b.remove();
      }
      while (buttons.length < n) {
        const b = document.createElement('span');
        b.className = 'perf__btn glass';
        b.innerHTML = Kit.icon(ICONS[buttons.length % ICONS.length]);
        grid.appendChild(b);
        buttons.push(b);
      }
      applyMode();
    }

    let frames = 0;
    let t0 = 0;
    let prev = 0;
    let worst = 0;
    let phase = 0;
    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (!t0) { t0 = t; prev = t; return; }
      frames++;
      worst = Math.max(worst, t - prev);
      if (!reduced()) {
        phase += Math.min(50, t - prev);
        pan.scrollTop = ((1 - Math.cos(phase / 5200)) / 2) * (pan.scrollHeight - pan.clientHeight);
      }
      prev = t;
      if (t - t0 >= 600) {
        const fps = (frames * 1000) / (t - t0);
        fpsEl.textContent = String(Math.round(fps));
        msEl.textContent = `평균 ${(1000 / fps).toFixed(1)}ms · 가장 긴 프레임 ${worst.toFixed(0)}ms`;
        frames = 0;
        t0 = t;
        worst = 0;
      }
    }
    let seen = false;
    function run() {
      cancelAnimationFrame(raf);
      t0 = 0;
      frames = 0;
      if (seen && !document.hidden) raf = requestAnimationFrame(loop);
    }

    countIn.addEventListener('input', build);
    chipGroup($$('[data-perfmode]'), (b) => { mode = b.dataset.perfmode; applyMode(); });
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; run(); }, { threshold: 0.2 }).observe(stage);
    document.addEventListener('visibilitychange', run);
    build();
  }

  /* ---------- 시작 ---------- */
  initA11y();
  $$('.range').forEach(syncRange);
  document.addEventListener('input', (e) => {
    if (e.target.classList && e.target.classList.contains('range')) syncRange(e.target);
  });
  $$('.bg[data-bg]').forEach((layer) => setBg(layer, layer.dataset.bg));
  initHero();
  initLayers();
  initClarity();
  initLab();
  initPasses();
  initOptics();
  initSegmented();
  initSwitch();
  initSlider();
  initSpring();
  initBuilder();
  initCompare();
  initPerf();
})();
