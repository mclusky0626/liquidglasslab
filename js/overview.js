/* Liquid Glass · 개요 — 체험 인터랙션 */
(() => {
  'use strict';

  const LG = window.LiquidGlass;
  // 거울 방식(Safari·Firefox)에서는 유리 안에 복제본이 생기므로 복제본 속 요소는 건너뜁니다
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s)).filter((n) => !n.closest('.lg-mirror'));
  const $ = (s, r = document) => $$(s, r)[0] || null;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const attach = (el, opts) => (LG && el ? LG.attach(el, opts) : null);

  /* ---------- 로컬 내비게이션 (좁은 화면 메뉴) ---------- */
  function initNav() {
    const nav = $('#localnav');
    const btn = $('.localnav__chevron', nav);
    const close = () => {
      nav.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', '메뉴 열기');
    };
    btn.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    $$('.localnav__links a', nav).forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ---------- 끌어서 옮기기 ----------
     위치는 무대 크기에 대한 비율로 기억해, 화면 크기가 바뀌어도 같은 자리에 둡니다. */
  function movable(el, stage, { at = [0.5, 0.5], onMove } = {}) {
    let fx = at[0];
    let fy = at[1];
    let x = 0;
    let y = 0;
    let drag = null;
    el.classList.add('ov-drag');

    const write = () => {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (LG) LG.sync(el);
      if (onMove) onMove(x, y);
    };
    const moveTo = (nx, ny) => {
      x = clamp(nx, 0, Math.max(0, stage.clientWidth - el.offsetWidth));
      y = clamp(ny, 0, Math.max(0, stage.clientHeight - el.offsetHeight));
      fx = (x + el.offsetWidth / 2) / (stage.clientWidth || 1);
      fy = (y + el.offsetHeight / 2) / (stage.clientHeight || 1);
      write();
    };
    const place = () => {
      x = clamp(fx * stage.clientWidth - el.offsetWidth / 2, 0, Math.max(0, stage.clientWidth - el.offsetWidth));
      y = clamp(fy * stage.clientHeight - el.offsetHeight / 2, 0, Math.max(0, stage.clientHeight - el.offsetHeight));
      write();
    };

    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x0: x, y0: y, moved: false };
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-held');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        el.classList.add('is-dragging');
      }
      moveTo(drag.x0 + dx, drag.y0 + dy);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      el.classList.remove('is-dragging', 'is-held');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 48 : 16;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!d) return;
      e.preventDefault();
      moveTo(x + d[0], y + d[1]);
    });
    if (typeof ResizeObserver === 'function') new ResizeObserver(place).observe(stage);
    place();
    return { place, moveTo };
  }

  /* ---------- 1 히어로: 렌즈 ---------- */
  function initHero() {
    const stage = $('#hero-stage');
    const lens = $('#hero-lens');
    const hint = $('#hero-hint');
    attach(lens, { refraction: 92, bezel: 40, blur: 0.4, dispersion: 0.2, saturation: 1.35, ripple: true, mirror: stage });
    movable(lens, stage, { at: [0.5, 0.46] });
    const done = () => hint.classList.add('is-done');
    lens.addEventListener('pointerdown', done, { once: true });
    lens.addEventListener('keydown', done, { once: true });
  }

  /* ---------- 2 파동: 연못과 유리 버튼 ---------- */
  function initPond() {
    const stage = $('#pond-stage');
    const scene = $('#pond-scene');
    const pond = $('#pond');
    const water = attach(pond, { refraction: 0, bezel: 1, blur: 0, dispersion: 0, saturation: 1, ripple: { slots: 4, bounce: false, strength: 1.6 }, mirror: scene });
    const drop = (fx, fy) => {
      if (water) water.ripple(fx * pond.offsetWidth, fy * pond.offsetHeight);
    };
    pond.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      drop(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.5);
    });

    $$('.ov-gbtn', stage).forEach((b) => {
      attach(b, { refraction: 46, bezel: 18, blur: 2, dispersion: 0.2, saturation: 1.5, ripple: true, mirror: stage });
      if (!b.dataset.toggle) return;
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(on));
        if (b.dataset.toggle === 'play') b.setAttribute('aria-label', on ? '일시 정지' : '재생');
      });
    });

    // 처음 화면에 들어오면 물방울 두 개를 떨어뜨려 무엇이 일어나는지 보여 줍니다
    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect();
        if (reduced()) return;
        setTimeout(() => drop(0.36, 0.42), 450);
        setTimeout(() => drop(0.66, 0.6), 1000);
      }, { threshold: 0.6 });
      io.observe(stage);
    }
  }

  /* ---------- 3 굴절: 재질 ----------
     꺾이는 정도는 1 − 1/n, 색 갈라짐은 (n − 1)/V(아베수), 테두리 반사는 R₀ = ((n − 1)/(n + 1))².
     판유리(n 1.52)일 때 기준값이 나오도록 비율로 맞춥니다. */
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
    const g = { dev: 1 - 1 / 1.52, disp: 0.52 / 59, r0: (0.52 / 2.52) ** 2 };
    const dev = 1 - 1 / n;
    const disp = (n - 1) / abbe(n);
    const r0 = ((n - 1) / (n + 1)) ** 2;
    return {
      refraction: Math.round((100 * dev) / g.dev),
      dispersion: +Math.min(0.8, (0.22 * disp) / g.disp).toFixed(3),
      hi: +(0.6 * Math.sqrt(r0 / g.r0)).toFixed(2),
    };
  }
  const MATERIAL_NOTE = {
    '1.000': '공기. 휘지 않고 그대로 지나갑니다.',
    '1.333': '물. 가장자리에서 부드럽게 휩니다.',
    '1.520': '판유리. 가장자리에서 또렷하게 꺾입니다.',
    '2.417': '다이아몬드. 크게 꺾이고 빛이 색색으로 갈라집니다.',
  };
  function initBend() {
    const stage = $('#bend-stage');
    const lens = $('#bend-lens');
    const chips = $$('#bend [data-n]');
    const out = $('#bend-n');
    const note = $('#bend-note');
    const set = (key) => {
      const m = material(+key);
      lens.style.setProperty('--g-hi', String(m.hi));
      // 공기는 아무것도 없는 것과 같아야 하므로 흐림도 뺍니다
      lens.style.setProperty('--g-blur', key === '1.000' ? '0px' : '2px');
      lens.style.setProperty('--g-sat', key === '1.000' ? '100%' : '180%');
      attach(lens, { refraction: m.refraction, dispersion: m.dispersion });
      out.textContent = (+key).toFixed(2);
      note.textContent = MATERIAL_NOTE[key];
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.n === key)));
    };
    attach(lens, Object.assign({ bezel: 40, blur: 0.5, saturation: 1.3, ripple: true, mirror: stage }, material(1.52)));
    movable(lens, stage, { at: [0.5, 0.6] });
    chips.forEach((c) => c.addEventListener('click', () => set(c.dataset.n)));
    set('1.520');
  }

  /* ---------- 4 유동성: 이어 붙는 유리 조각 ----------
     조각들을 흐리게 번진 뒤 알파를 다시 날카롭게 자르면(끈적이 필터) 가까운 조각끼리 한 덩어리가 됩니다.
     그 모양을 마스크로 써서, 안쪽에는 살짝 흐리고 확대한 배경과 테두리 빛을 그립니다. */
  const BLOB_ICONS = {
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="#fff"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" fill="#fff"/>',
    sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z" fill="#fff"/>',
  };
  function initMerge() {
    const stage = $('#merge-stage');
    if (!stage) return;
    const bg = stage.dataset.bg;
    const blobs = [
      { name: '달', icon: 'moon', fx: 0.34, fy: 0.52, k: 0.15 },
      { name: '별', icon: 'star', fx: 0.6, fy: 0.42, k: 0.115 },
      { name: '반짝임', icon: 'sparkle', fx: 0.72, fy: 0.66, k: 0.085 },
    ];
    const matrix = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11';
    stage.innerHTML =
      '<svg aria-hidden="true">' +
      '<defs>' +
      `<filter id="mg-goo" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur class="mg-blur" in="SourceGraphic" stdDeviation="16"/><feColorMatrix type="matrix" values="${matrix}"/></filter>` +
      `<filter id="mg-rim" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur class="mg-blur" in="SourceGraphic" stdDeviation="16" result="b"/><feColorMatrix in="b" type="matrix" values="${matrix}" result="g"/><feMorphology in="g" operator="erode" radius="1.6" result="e"/><feComposite in="g" in2="e" operator="out"/></filter>` +
      '<filter id="mg-frost" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="2.5"/><feColorMatrix type="saturate" values="1.35"/></filter>' +
      '<linearGradient id="mg-fres" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      `<g id="mg-shapes" fill="#fff">${blobs.map(() => '<circle/>').join('')}</g>` +
      '<mask id="mg-m" maskUnits="userSpaceOnUse"><g filter="url(#mg-goo)"><use href="#mg-shapes"/></g></mask>' +
      '<mask id="mg-r" maskUnits="userSpaceOnUse"><g filter="url(#mg-rim)"><use href="#mg-shapes"/></g></mask>' +
      '</defs>' +
      `<image class="mg-bg" href="${bg}" preserveAspectRatio="xMidYMid slice"/>` +
      '<g mask="url(#mg-m)">' +
      `<image class="mg-frost" href="${bg}" preserveAspectRatio="xMidYMid slice" filter="url(#mg-frost)"/>` +
      '<rect class="mg-tint" fill="#fff" fill-opacity=".14"/>' +
      `<g class="mg-fres">${blobs.map(() => '<circle fill="url(#mg-fres)"/>').join('')}</g>` +
      '<g class="mg-waves" fill="none" stroke="#fff"></g>' +
      '</g>' +
      '<rect class="mg-rimfill" fill="#fff" fill-opacity=".85" mask="url(#mg-r)"/>' +
      `<g class="mg-icons">${blobs.map((b) => `<g opacity=".95">${BLOB_ICONS[b.icon]}</g>`).join('')}</g>` +
      '</svg>' +
      blobs.map((b) => `<button class="ov-blob-handle" type="button" aria-label="${b.name} 유리 조각. 끌거나 화살표 키로 옮길 수 있습니다."></button>`).join('');

    const svg = stage.querySelector('svg');
    const shapes = Array.from(svg.querySelectorAll('#mg-shapes circle'));
    const fres = Array.from(svg.querySelectorAll('.mg-fres circle'));
    const icons = Array.from(svg.querySelectorAll('.mg-icons > g'));
    const waves = svg.querySelector('.mg-waves');
    const handles = Array.from(stage.querySelectorAll('.ov-blob-handle'));
    let W = 0;
    let H = 0;
    blobs.forEach((b) => { b.s = 1; b.sv = 0; b.st = 1; });

    const radius = (b) => b.k * Math.min(W, H) * b.s;
    function draw() {
      blobs.forEach((b, i) => {
        const r = radius(b);
        const x = b.fx * W;
        const y = b.fy * H;
        [shapes[i], fres[i]].forEach((c) => {
          c.setAttribute('cx', x.toFixed(1));
          c.setAttribute('cy', y.toFixed(1));
          c.setAttribute('r', r.toFixed(1));
        });
        const ic = r * 0.62;
        icons[i].setAttribute('transform', `translate(${(x - ic / 2).toFixed(1)} ${(y - ic / 2).toFixed(1)}) scale(${(ic / 24).toFixed(3)})`);
        const h = handles[i];
        const hr = b.k * Math.min(W, H);
        h.style.width = h.style.height = (hr * 2).toFixed(1) + 'px';
        h.style.transform = `translate(${(x - hr).toFixed(1)}px, ${(y - hr).toFixed(1)}px)`;
      });
    }
    function layout() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      if (!W || !H) return;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.querySelectorAll('.mg-bg, .mg-frost, .mg-tint, .mg-rimfill').forEach((n) => {
        n.setAttribute('width', W);
        n.setAttribute('height', H);
      });
      svg.querySelectorAll('mask').forEach((m) => {
        m.setAttribute('x', 0);
        m.setAttribute('y', 0);
        m.setAttribute('width', W);
        m.setAttribute('height', H);
      });
      // 확대된 배경: 유리 안쪽이 바깥보다 살짝 크게 보여 두께가 느껴집니다
      svg.querySelector('.mg-frost').setAttribute('transform', `translate(${W / 2} ${H / 2}) scale(1.07) translate(${-W / 2} ${-H / 2})`);
      const std = (Math.min(W, H) * 0.026).toFixed(1);
      svg.querySelectorAll('.mg-blur').forEach((f) => f.setAttribute('stdDeviation', std));
      draw();
    }

    // 크기 스프링: 누르면 커졌다가 튕기며 돌아옵니다
    let raf = 0;
    let last = 0;
    function tick(t) {
      raf = 0;
      const dt = last ? Math.min(0.032, (t - last) / 1000) : 0.016;
      last = t;
      let moving = false;
      blobs.forEach((b) => {
        const f = (b.st - b.s) * 260 - b.sv * 16;
        b.sv += f * dt;
        b.s += b.sv * dt;
        if (Math.abs(b.st - b.s) > 0.001 || Math.abs(b.sv) > 0.001) moving = true;
        else { b.s = b.st; b.sv = 0; }
      });
      draw();
      if (moving) raf = requestAnimationFrame(tick);
      else last = 0;
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    // 누른 조각 안에서 물결 고리가 퍼집니다 (끈적이 마스크 안쪽에만 보입니다)
    function wave(b) {
      if (reduced()) return;
      const c = document.createElementNS(NS, 'circle');
      waves.appendChild(c);
      const r0 = radius(b);
      const t0 = performance.now();
      const step = (now) => {
        const t = clamp((now - t0) / 900, 0, 1);
        const e = 1 - Math.pow(1 - t, 1.7);
        c.setAttribute('cx', (b.fx * W).toFixed(1));
        c.setAttribute('cy', (b.fy * H).toFixed(1));
        c.setAttribute('r', (r0 * (0.15 + 1.6 * e)).toFixed(1));
        c.setAttribute('stroke-width', (2 - 1.4 * t).toFixed(2));
        c.setAttribute('stroke-opacity', (0.75 * (1 - t)).toFixed(3));
        if (t < 1) requestAnimationFrame(step);
        else c.remove();
      };
      requestAnimationFrame(step);
      b.sv += 2.2;
      kick();
    }

    handles.forEach((h, i) => {
      const b = blobs[i];
      let drag = null;
      h.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, fx: b.fx, fy: b.fy, moved: false };
        h.setPointerCapture(e.pointerId);
        b.st = 1.06;
        wave(b);
      });
      h.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.sx;
        const dy = e.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        h.classList.add('is-dragging');
        const r = b.k * Math.min(W, H);
        b.fx = clamp(drag.fx + dx / W, r / W, 1 - r / W);
        b.fy = clamp(drag.fy + dy / H, r / H, 1 - r / H);
        draw();
      });
      const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag = null;
        h.classList.remove('is-dragging');
        b.st = 1;
        kick();
      };
      h.addEventListener('pointerup', end);
      h.addEventListener('pointercancel', end);
      h.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wave(b); return; }
        if (!d) return;
        e.preventDefault();
        const step = (e.shiftKey ? 48 : 16);
        const r = b.k * Math.min(W, H);
        b.fx = clamp(b.fx + (d[0] * step) / W, r / W, 1 - r / W);
        b.fy = clamp(b.fy + (d[1] * step) / H, r / H, 1 - r / H);
        draw();
      });
    });

    if (typeof ResizeObserver === 'function') new ResizeObserver(layout).observe(stage);
    layout();
  }

  /* ---------- 5 적응형 색조: 카드 뒤의 밝기를 읽습니다 ---------- */
  const ADAPT_BG = {
    landscape: { src: 'assets/photo-bigsur.jpg', pos: [0.5, 0.45], light: false },
    wave: { src: 'assets/art-great-wave.jpg', pos: [0.5, 0.42], light: true },
    divan: { src: 'assets/poster-divan.jpg', pos: [0.5, 0.3], light: true },
    city: { src: 'assets/photo-sf-dusk.jpg', pos: [0.5, 0.6], light: false },
    lineup: { src: 'assets/illust-lineup.jpg', pos: [0.5, 0.3], light: true },
  };
  function initAdapt() {
    const stage = $('#adapt-stage');
    const layer = $('#adapt-bg');
    const card = $('#adapt-card');
    const lumOut = $('#adapt-lum');
    const note = $('#adapt-note');
    const chips = $$('#adapt [data-adaptbg]');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let current = null;
    let readable = false;
    let light = false;
    let raf = 0;
    let pos = { x: 0, y: 0 };

    attach(card, { refraction: 64, bezel: 26, blur: 2, dispersion: 0.25, saturation: 1.6, ripple: { bounce: false }, mirror: stage });

    function paintCanvas(img, cfg) {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H || !img.naturalWidth) return;
      const k = 160 / W;
      canvas.width = 160;
      canvas.height = Math.max(1, Math.round(H * k));
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      const ox = (W - dw) * cfg.pos[0];
      const oy = (H - dh) * cfg.pos[1];
      ctx.drawImage(img, ox * k, oy * k, dw * k, dh * k);
      try {
        ctx.getImageData(0, 0, 1, 1);
        readable = true;
      } catch (e) {
        readable = false; // 파일로 직접 연 페이지에서는 그림을 읽을 수 없어 배경별 기본값을 씁니다
      }
    }
    function sample() {
      raf = 0;
      if (!current) return;
      let lum;
      if (readable) {
        const k = canvas.width / (stage.clientWidth || 1);
        const x = clamp(Math.floor(pos.x * k), 0, canvas.width - 1);
        const y = clamp(Math.floor(pos.y * k), 0, canvas.height - 1);
        const w = clamp(Math.ceil(card.offsetWidth * k), 1, canvas.width - x);
        const h = clamp(Math.ceil(card.offsetHeight * k), 1, canvas.height - y);
        const d = ctx.getImageData(x, y, w, h).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        lum = sum / (d.length / 4) / 255;
      } else {
        lum = current.light ? 0.72 : 0.28;
      }
      // 경계에서 깜빡이지 않도록 바꾸는 기준을 위아래로 조금 벌려 둡니다
      if (light && lum < 0.44) light = false;
      else if (!light && lum > 0.52) light = true;
      card.classList.toggle('is-light', light);
      card.classList.toggle('is-dark', !light);
      lumOut.textContent = readable ? Math.round(lum * 100) + '%' : '—';
      note.textContent = light ? '밝은 배경 → 어두운 글자' : '어두운 배경 → 밝은 글자';
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(sample); };

    function setBg(key) {
      const cfg = ADAPT_BG[key];
      current = cfg;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.adaptbg === key)));
      layer.innerHTML = `<img src="${cfg.src}" alt="" decoding="async" style="--pos: ${cfg.pos[0] * 100}% ${cfg.pos[1] * 100}%">`;
      const img = layer.querySelector('img');
      const ready = () => { paintCanvas(img, cfg); schedule(); };
      if (img.complete && img.naturalWidth) ready();
      else img.addEventListener('load', ready, { once: true });
      schedule();
    }

    movable(card, stage, { at: [0.5, 0.3], onMove: (x, y) => { pos = { x, y }; schedule(); } });
    chips.forEach((c) => c.addEventListener('click', () => setBg(c.dataset.adaptbg)));
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(() => {
        const img = layer.querySelector('img');
        if (img && current) paintCanvas(img, current);
        schedule();
      }).observe(stage);
    }
    setBg('landscape');
  }

  /* ---------- 6 탄성: 탭 바 ---------- */
  function initStretch() {
    const stage = $('#stretch-stage');
    const bar = $('#tabbar');
    const search = $('.ov-search', stage);
    const pill = $('.ov-tabbar__pill', bar);
    const tabs = $$('.ov-tab', bar);
    const PAD = 5;
    let index = 0;
    let drag = null;

    attach(bar, { refraction: 48, bezel: 20, blur: 3, dispersion: 0.2, saturation: 1.5, ripple: { bounce: false, strength: 0.8 }, mirror: stage });
    attach(search, { refraction: 48, bezel: 20, blur: 3, dispersion: 0.2, saturation: 1.5, ripple: true, mirror: stage });

    const tabW = () => (bar.clientWidth - PAD * 2) / tabs.length;
    const setPill = (x, sx = 1, sy = 1) => {
      pill.style.setProperty('--pill-w', tabW().toFixed(1) + 'px');
      pill.style.setProperty('--pill-x', x.toFixed(1) + 'px');
      pill.style.setProperty('--pill-sx', sx.toFixed(3));
      pill.style.setProperty('--pill-sy', sy.toFixed(3));
    };
    function select(i, { focus = false, instant = false, settle = false } = {}) {
      const prev = index;
      index = clamp(i, 0, tabs.length - 1);
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === index));
        t.tabIndex = k === index ? 0 : -1;
      });
      if (focus) tabs[index].focus();
      if (settle) {
        // 끌던 표시를 놓으면 늘어난 모양 그대로 가장 가까운 탭으로 튕겨 들어갑니다
        setPill(index * tabW());
        return;
      }
      if (instant || reduced()) {
        pill.style.transition = 'none';
        setPill(index * tabW());
        void pill.offsetWidth;
        pill.style.transition = '';
        return;
      }
      // 멀리 갈수록 더 길게 늘어났다가, 도착하면 스프링으로 제 모양을 찾습니다
      const hop = Math.abs(index - prev);
      setPill(index * tabW(), 1 + Math.min(0.42, 0.16 * hop), 1 - Math.min(0.16, 0.06 * hop));
      clearTimeout(select.t);
      select.t = setTimeout(() => setPill(index * tabW()), 150);
    }

    let justDragged = false;
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { if (!justDragged) select(i); });
      t.addEventListener('keydown', (e) => {
        const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (d) { e.preventDefault(); select(index + d, { focus: true }); }
        if (e.key === 'Home') { e.preventDefault(); select(0, { focus: true }); }
        if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, { focus: true }); }
      });
    });

    // 선택 표시를 끌면 손가락을 따라오며 속도만큼 늘어납니다
    bar.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      drag = { id: e.pointerId, sx: e.clientX, x0: index * tabW(), lastX: e.clientX, lastT: performance.now(), on: false };
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.sx;
      if (!drag.on) {
        if (Math.abs(dx) < 6) return;
        drag.on = true;
        bar.setPointerCapture(e.pointerId);
        bar.classList.add('is-dragging');
      }
      const now = performance.now();
      const v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
      drag.lastX = e.clientX;
      drag.lastT = now;
      const x = clamp(drag.x0 + dx, 0, tabW() * (tabs.length - 1));
      const sx = 1 + clamp(Math.abs(v) * 0.28, 0, 0.45);
      setPill(x, sx * 1.06, (1 - (sx - 1) * 0.35) * 1.14);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const wasDrag = drag.on;
      const dx = e.clientX - drag.sx;
      const x0 = drag.x0;
      drag = null;
      if (!wasDrag) return;
      const i = Math.round(clamp(x0 + dx, 0, tabW() * (tabs.length - 1)) / tabW());
      bar.classList.remove('is-dragging');
      // 끌기를 마친 손가락이 떨어질 때 생기는 click은 무시합니다
      justDragged = true;
      setTimeout(() => { justDragged = false; }, 0);
      select(i, { settle: true });
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);

    if (typeof ResizeObserver === 'function') new ResizeObserver(() => select(index, { instant: true })).observe(bar);
    select(0, { instant: true });
  }

  initNav();
  initHero();
  initPond();
  initBend();
  initMerge();
  initAdapt();
  initStretch();
})();
