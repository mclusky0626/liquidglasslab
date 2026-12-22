/* Liquid Glass · 개요 */
(() => {
  'use strict';

  const LG = window.LiquidGlass;
  const { Kit, Phone3D, Sheet } = window;
  // 거울 방식(Safari·Firefox)에서는 유리 안에 복제본이 생기므로 복제본 속 요소는 건너뜁니다
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s)).filter((n) => !n.closest('.lg-mirror'));
  const $ = (s, r = document) => $$(s, r)[0] || null;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const attach = (el, opts) => (LG && el ? LG.attach(el, opts) : null);

  /* =====================================================================
     휴대폰. 스크롤이 지나는 자리마다 자세 · 화면 · 시연이 정해져 있습니다.
     ===================================================================== */
  function initTour() {
    const tour = $('#tour');
    const stage = $('#stage');
    const marks = $('#marks');
    const steps = $$('.tour__step', tour);
    const phone = Phone3D.mount($('#phone'), { start: 'home' });
    const { app, host } = phone;
    const wide = matchMedia('(min-width: 900px), (max-height: 480px)');
    const scroll = $('#steps');
    let now = '';
    let auto = true;     // 시연을 해도 되는지 (멈춤 단추)
    let seen = true;     // 무대가 보이는지
    let timer = 0;

    /* 자세. 넓은 화면은 글 오른쪽에, 좁은 화면은 아래 카드 위의 빈 자리에 놓습니다 */
    function poses() {
      const { w, h } = phone;
      if (wide.matches) {
        const x = Math.min(w * 0.2, 280);
        const all = phone.fit(w * 0.46, h * 0.86);
        const near = phone.fit(Math.min(w * 0.36, 500));
        return {
          intro: { yaw: -24, pitch: 5, zoom: all, x },
          tabbar: { yaw: -17, pitch: 4, zoom: near, focus: [187.5, 812], x, y: h / 2 - 96 },
          player: { yaw: -15, pitch: 4, zoom: all, x },
          tone: { yaw: 17, pitch: -3, zoom: near, focus: [187.5, 0], x, y: 74 - h / 2 },
          layers: { yaw: -36, pitch: 15, zoom: all * 0.94, x: x - 40, lift: 1 },
          front: { zoom: phone.fit(w * 0.46, h * 0.93), x },
        };
      }
      const step = steps.find((s) => s.dataset.step === now);
      const card = step ? step.firstElementChild.offsetHeight + 24 : 0;
      const free = h - card;
      const zoom = phone.fit(w * 0.92, h * 1.3);
      const foot = free - 22 - h / 2;    // 휴대폰 아래 끝이 카드 바로 위에 오는 자리
      return {
        intro: { yaw: -22, pitch: 5, zoom: phone.fit(w * 0.8, h * 0.9) },
        tabbar: { yaw: -10, pitch: 3, zoom, focus: [187.5, 812], y: foot },
        player: { yaw: -10, pitch: 3, zoom, focus: [187.5, 812], y: foot },
        tone: { yaw: 10, pitch: -2, zoom, focus: [187.5, 0], y: 26 - h / 2 },
        layers: { yaw: -30, pitch: 13, zoom: phone.fit(w * 0.68, free * 0.88), x: -8, y: free / 2 - h / 2 - 8, lift: 1 },
        front: { zoom: phone.fit(w * 0.96, h - 74), y: 29 },
      };
    }
    function place(jump) {
      const p = poses();
      const pose = Object.assign({}, Phone3D.REST, p[now]);
      if (pose.focus) { [pose.fx, pose.fy] = pose.focus; delete pose.focus; }
      phone.opts.idle = pose;
      phone.opts.front = Object.assign({}, Phone3D.REST, p.front);
      phone.pose(phone.active ? phone.opts.front : pose, jump);
    }

    /* 시연. 손가락 자국이 실제 단추를 누릅니다. 사용자가 만지면 바로 멈춥니다 */
    const list = (ref, quiet) => { app.reset('home'); app.go(ref, quiet); };
    const DEMO = {
      intro: { times: 1, wait: 900, run: (f) => phone.spin(f) },
      tabbar: {
        times: 3,
        set: () => app.reset('home'),
        async run(f) {
          await f.scroll(430, 1300);
          await f.wait(1300);
          await f.scroll(-430, 1000);
          await f.wait(1500);
        },
      },
      player: {
        times: 2,
        set: () => app.reset('home'),
        async run(f) {
          await f.tap('.mapp__bars .mp__open');
          // 좁은 화면에서는 카메라가 커지는 화면을 따라 올라갑니다
          if (!wide.matches) phone.pose({ fy: 0, y: 26 - phone.h / 2 });
          await f.wait(2300);
          if (!wide.matches) place();
          app.closeNow();
          await f.wait(1700);
        },
      },
      tone: {
        times: 2,
        set: () => list('list:quiet', true),
        async run(f) {
          for (const ref of ['list:quiet', 'list:cabaret', 'list:strings']) {
            if (app.stack[app.stack.length - 1].ref !== ref) { list(ref); await f.wait(1200); }
            await f.tap('.mapp__nav glass-button[icon="more"] button');
            await f.wait(1500);
            app.closeMenu();
            await f.wait(700);
          }
        },
      },
      layers: {
        times: 2,
        set: () => list('list:quiet', true),
        async run(f) {
          await f.wait(900);
          const sc = app.screen.firstElementChild;
          await f.tween(2600, (t) => { sc.scrollTop = 190 * t; });
          await f.wait(900);
          await f.tween(2200, (t) => { sc.scrollTop = 190 * (1 - t); });
          await f.wait(900);
        },
      },
    };
    function demo(wait) {
      clearTimeout(timer);
      const d = DEMO[now];
      if (!d || !auto || !seen || phone.active || app.playing || reduced() || document.hidden) return;
      timer = setTimeout(() => {
        if (phone.active || !auto || !seen) return;
        // 층 나누기에서 탭 막대가 접히면 이름표가 가리킬 곳을 잃으므로 붙들어 둡니다
        app._hold = now === 'layers';
        phone.act(d.run, d.times);
      }, wait || d.wait || 1000);
    }

    function enter(name, jump) {
      if (name === now) return;
      const first = !now;
      now = name;
      steps.forEach((s) => s.classList.toggle('is-now', s.dataset.step === name));
      tour.classList.toggle('is-intro', name === 'intro');
      phone.setActive(false);
      phone.stop();
      app._hold = false;
      const d = DEMO[name];
      if (d.set && !first) d.set();
      place(jump);
      marks.classList.toggle('is-on', name === 'layers');
      demo();
    }

    // 지금 단계: 네 단계가 스크롤 길이를 똑같이 나눠 갖습니다
    const find = () => {
      const r = scroll.getBoundingClientRect();
      const at = (wide.matches ? 0.62 : 0.86) * innerHeight - r.top;
      const i = Math.floor(at / (r.height / steps.length));
      enter(i < 0 ? 'intro' : steps[Math.min(i, steps.length - 1)].dataset.step);
    };
    let queued = false;
    const later = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; find(); });
    };
    addEventListener('scroll', later, { passive: true });
    wide.addEventListener('change', () => { find(); place(true); });
    host.addEventListener('phone-resize', () => place(true));
    host.addEventListener('phone-ready', () => { place(true); demo(); });
    tour.classList.add('is-live');
    find();
    place(true);

    document.addEventListener('visibilitychange', () => { if (document.hidden) phone.stop(); else demo(700); });

    // 층 이름표를 휴대폰의 그 자리에 붙입니다
    const tagGlass = $('[data-at="glass"]', marks);
    const tagPage = $('[data-at="page"]', marks);
    phone.onframe = () => {
      if (now !== 'layers') return;
      marks.style.visibility = phone.isFront ? '' : 'hidden';
      const a = phone.spot(345, 784, 1);
      const b = phone.spot(375, 520, 0);
      tagGlass.style.transform = `translate(${a[0].toFixed(1)}px, ${a[1].toFixed(1)}px)`;
      tagPage.style.transform = `translate(${b[0].toFixed(1)}px, ${b[1].toFixed(1)}px)`;
    };

    // 포인터를 따라 아주 조금 기웁니다
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      stage.addEventListener('pointermove', (e) => {
        if (phone.active || phone.grade || phone._grab || phone._run || reduced() || phone.isFlat || !phone.isFront) return;
        const r = stage.getBoundingClientRect();
        const i = phone.opts.idle;
        phone.pose({ yaw: i.yaw + ((e.clientX - r.left) / r.width - 0.6) * 9, pitch: i.pitch + ((e.clientY - r.top) / r.height - 0.5) * 5 });
      });
    }

    /* 단추 */
    const bDemo = $('#demo');
    const bQuit = $('#quit');
    const bTurn = $('#turn');
    const paint = () => {
      bDemo.setAttribute('aria-pressed', String(!auto));
      bDemo.lastElementChild.textContent = auto ? '시연 멈추기' : '시연 다시 보기';
      bDemo.hidden = phone.active || reduced();
      bTurn.hidden = phone.active || phone.isFlat;
      bQuit.hidden = !phone.active;
    };
    bDemo.addEventListener('click', () => {
      auto = !auto;
      if (auto) { place(); demo(200); } else { clearTimeout(timer); phone.stop(); }
      paint();
    });
    bTurn.addEventListener('click', () => { phone.stop(); phone.flip(); });
    bQuit.addEventListener('click', () => phone.setActive(false));
    host.addEventListener('phone-active', ({ detail }) => {
      tour.classList.toggle('is-using', detail.on);
      marks.classList.toggle('is-on', !detail.on && now === 'layers');
      clearTimeout(timer);
      app._hold = false;
      if (!detail.on && app.now) app.closeNow();
      paint();
      // 무대가 다 보이지 않는 자리에서 켰으면 화면에 맞춰 줍니다
      const top = stage.getBoundingClientRect().top - 52;
      if (detail.on && Math.abs(top) > 4) scrollBy({ top, behavior: reduced() ? 'auto' : 'smooth' });
    });
    host.addEventListener('phone-ready', paint);
    paint();

    // AR: 이 기능이 있는 iPhone · iPad에서만 보입니다
    const ar = $('#ar');
    if (ar && document.createElement('a').relList.supports('ar')) ar.hidden = false;

    /* ---------- 화면 아래의 미니 플레이어 ---------- */
    const dock = $('#dock');
    const mini = document.createElement('glass-mini-player');
    let heard = false;
    const show = () => {
      const on = heard && !seen;
      if (on && !mini.isConnected) dock.appendChild(mini);
      dock.hidden = !on;
    };
    host.addEventListener('app-play', ({ detail }) => {
      const t = Kit.data.TRACKS[detail.track];
      mini.setAttribute('song', t.short);
      mini.setAttribute('artist', t.artist);
      mini.setAttribute('art', t.album);
      mini.toggleAttribute('playing', detail.playing);
      if (detail.playing) heard = true;
      show();
    });
    new IntersectionObserver((l) => {
      seen = l[l.length - 1].isIntersecting;
      show();
      if (seen) demo(700);
      else { clearTimeout(timer); phone.stop(); }
    }, { threshold: 0.15 }).observe(stage);
    mini.addEventListener('player-toggle', () => app.toggle());
    mini.addEventListener('player-next', () => app.step(1));
    mini.addEventListener('player-open', () => {
      scrollTo({ top: tour.offsetTop + stage.offsetTop, behavior: reduced() ? 'auto' : 'smooth' });
      setTimeout(() => { phone.setActive(true); app.openNow(); }, reduced() ? 0 : 900);
    });
    return phone;
  }

  /* =====================================================================
     컴포넌트 미리보기: 시트(components.html)와 같은 부품과 속성 패널
     ===================================================================== */
  function initPeek() {
    const root = $('#peek');
    const frame = $('.set__frame', root);
    const panel = $('.insp', root);
    const set = (tag) => Sheet.SETS.find((s) => s.tag === tag);
    const go = (ref, s) => { location.href = 'components.html#' + s.tag; };
    const vars = [
      ['glass-tab-bar', { selected: 'home', state: 'regular' }],
      ['glass-mini-player', { song: 'Aria', artist: 'Kimiko Ishizaka', art: 'goldberg', placement: 'expanded', playing: true, bg: 'blue' }],
      ['glass-button-group', { icons: 'person-add:Add People, share:Share', bg: 'sand' }],
      ['glass-button', { icon: 'more', label: 'More', bg: 'olive' }],
    ].map(([tag, props]) => {
      const v = new Sheet.Variant(set(tag), props);
      frame.appendChild(v.el);
      return v;
    });
    const narrow = matchMedia('(max-width: 1099px)');
    let cur = null;
    const select = (v) => {
      if (cur === v) return;
      if (cur) cur.select(false);
      cur = v;
      v.select(true);
      Sheet.inspect(panel, v, { fold: narrow.matches, run: go, brief: true });
    };
    vars.forEach((v) => {
      v.el.addEventListener('pointerdown', () => select(v), true);
      v.el.addEventListener('focusin', () => select(v));
    });
    narrow.addEventListener('change', () => { const v = cur; cur = null; select(v); });
    select(vars[0]);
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

  /* ---------- 굴절: 재질 ----------
     꺾이는 정도는 1 − 1/n, 테두리 반사는 R₀ = ((n − 1)/(n + 1))²에 비례합니다.
     빛이 색으로 갈라지는 것은 다이아몬드에서만 눈에 띄므로 거기에만 넣습니다. */
  function material(n) {
    const r0 = ((n - 1) / (n + 1)) ** 2;
    return {
      refraction: Math.round((104 * (1 - 1 / n)) / (1 - 1 / 1.52)),
      dispersion: n > 2 ? 0.34 : 0,
      hi: +(0.6 * Math.sqrt(r0) / (0.52 / 2.52)).toFixed(2),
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
    // 앨범 커버로 벽을 채웁니다. 곧은 모서리가 많아 어디서든 휘는 것이 보입니다
    const cover = (id) => `<img src="${Kit.cover(id)}" alt="" width="600" height="600" loading="lazy" decoding="async" draggable="false">`;
    $('#wall').innerHTML = ['quiet', 'american', 'goldberg', 'hebrides', 'figaro', 'preludes', 'wtc', 'valses', 'nocturnes', 'peergynt', 'cabaret', 'impromptu', 'strings', 'mavlast', 'ballet', 'goldberg', 'quiet', 'hebrides', 'figaro', 'preludes', 'american', 'wtc', 'nocturnes', 'peergynt'].map(cover).join('');
    const lens = $('#bend-lens');
    const chips = $$('#bend [data-n]');
    const out = $('#bend-n');
    const note = $('#bend-note');
    const set = (key) => {
      const m = material(+key);
      lens.style.setProperty('--g-hi', String(m.hi));
      // 공기는 아무것도 없는 것과 같아야 하므로 흐림과 그림자도 뺍니다
      lens.style.setProperty('--g-blur', key === '1.000' ? '0px' : '2px');
      lens.style.setProperty('--g-sat', key === '1.000' ? '100%' : '140%');
      lens.style.setProperty('--g-shadow', key === '1.000' ? '0 0 #0000' : '');
      attach(lens, { refraction: m.refraction, dispersion: m.dispersion });
      out.textContent = (+key).toFixed(2);
      note.textContent = MATERIAL_NOTE[key];
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.n === key)));
    };
    attach(lens, Object.assign({ bezel: 42, blur: 0.4, saturation: 1.1, ripple: true, mirror: stage }, material(1.52)));
    movable(lens, stage, { at: [0.5, 0.5] });
    chips.forEach((c) => c.addEventListener('click', () => set(c.dataset.n)));
    set('1.520');
  }

  /* ---------- 유동성: 이어 붙는 유리 조각 ----------
     조각들을 흐리게 번진 뒤 알파를 다시 날카롭게 자르면(끈적이 필터) 가까운 조각끼리 한 덩어리가 됩니다.
     그 모양을 마스크로 써서, 안쪽에는 살짝 흐리고 확대한 배경과 테두리 빛을 그립니다. */
  function initMerge() {
    const stage = $('#merge-stage');
    if (!stage) return;
    const bg = stage.dataset.bg;
    const blobs = [
      { name: '재생', icon: 'play', fx: 0.3, fy: 0.62, k: 0.15 },
      { name: '다음 곡', icon: 'next', fx: 0.56, fy: 0.5, k: 0.115 },
      { name: '즐겨찾기', icon: 'star-fill', fx: 0.73, fy: 0.7, k: 0.095 },
    ];
    const matrix = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11';
    stage.innerHTML =
      '<svg aria-hidden="true">' +
      '<defs>' +
      `<filter id="mg-goo" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur class="mg-blur" in="SourceGraphic" stdDeviation="16"/><feColorMatrix type="matrix" values="${matrix}"/></filter>` +
      `<filter id="mg-rim" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur class="mg-blur" in="SourceGraphic" stdDeviation="16" result="b"/><feColorMatrix in="b" type="matrix" values="${matrix}" result="g"/><feMorphology in="g" operator="erode" radius="1.1" result="e"/><feComposite in="g" in2="e" operator="out"/></filter>` +
      '<filter id="mg-frost" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="2.5"/><feColorMatrix type="saturate" values="1.15"/></filter>' +
      `<g id="mg-shapes" fill="#fff">${blobs.map(() => '<circle/>').join('')}</g>` +
      '<mask id="mg-m" maskUnits="userSpaceOnUse"><g filter="url(#mg-goo)"><use href="#mg-shapes"/></g></mask>' +
      '<mask id="mg-r" maskUnits="userSpaceOnUse"><g filter="url(#mg-rim)"><use href="#mg-shapes"/></g></mask>' +
      '</defs>' +
      `<image class="mg-bg" href="${bg}" preserveAspectRatio="xMidYMid slice"/>` +
      '<g mask="url(#mg-m)">' +
      `<image class="mg-frost" href="${bg}" preserveAspectRatio="xMidYMid slice" filter="url(#mg-frost)"/>` +
      '<rect class="mg-tint" fill="#fff" fill-opacity=".1"/>' +
      '<g class="mg-waves" fill="none" stroke="#fff"></g>' +
      '</g>' +
      '<rect class="mg-rimfill" fill="#fff" fill-opacity=".6" mask="url(#mg-r)"/>' +
      `<g class="mg-icons">${blobs.map((b) => `<g color="#fff">${Kit.ICONS[b.icon]}</g>`).join('')}</g>` +
      '</svg>' +
      blobs.map((b) => `<button class="ov-blob-handle" type="button" aria-label="${b.name} 유리 조각. 끌거나 화살표 키로 옮길 수 있습니다."></button>`).join('');

    const svg = stage.querySelector('svg');
    const shapes = Array.from(svg.querySelectorAll('#mg-shapes circle'));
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
        const c = shapes[i];
        c.setAttribute('cx', x.toFixed(1));
        c.setAttribute('cy', y.toFixed(1));
        c.setAttribute('r', r.toFixed(1));
        const ic = r * 0.86;
        icons[i].setAttribute('transform', `translate(${(x - ic / 2).toFixed(1)} ${(y - ic / 2).toFixed(1)}) scale(${(ic / 30).toFixed(3)})`);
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

  /* ---------- 파동: 연못 ---------- */
  function initPond() {
    const stage = $('#pond-stage');
    const pond = $('#pond');
    const water = attach(pond, { refraction: 0, bezel: 1, blur: 0, dispersion: 0, saturation: 1, ripple: { slots: 4, bounce: false, strength: 1.6 }, mirror: $('#pond-scene') });
    const drop = (fx, fy) => {
      if (water) water.ripple(fx * pond.offsetWidth, fy * pond.offsetHeight);
    };
    pond.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      drop(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.5);
    });
    // 처음 화면에 들어오면 물방울 두 개를 떨어뜨려 무엇이 일어나는지 보여 줍니다
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      if (reduced()) return;
      setTimeout(() => drop(0.36, 0.42), 450);
      setTimeout(() => drop(0.66, 0.6), 1000);
    }, { threshold: 0.6 });
    io.observe(stage);
  }

  initTour();
  initPeek();
  initBend();
  initMerge();
  initPond();
})();
