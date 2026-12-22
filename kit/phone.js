/* =====================================================================
   3D iPhone. 몸체는 WebGL(three.js)로 그리고, 화면 자리에는 실제 앱(DOM)을 그대로 얹습니다.

     const phone = Phone3D.mount(el, { start: 'home' });
     phone.pose({ yaw: -20, zoom: 1.4, focus: [187, 700], x: 0, y: 40 });
     phone.pose({ lift: 1 });          유리 층만 들어 올리기
     phone.app.go('list:quiet');       화면 속 앱 다루기
     { always: true }                  처음부터 끝까지 앱을 켜 두기 (music.html)
     { flat: true }                    3D 없이 정면 그림만 쓰기 (guide/)

   화면을 그림으로 굽지 않으므로 글자가 선명하고, 기울어진 채로도 눌립니다.
   카메라 행렬 하나를 three.js와 CSS matrix3d가 함께 써서 둘이 어긋나지 않습니다.
   WebGL을 쓸 수 없으면 미리 그려 둔 몸체 그림 위에서 앱만 움직입니다.
   ===================================================================== */
(function (global) {
  'use strict';

  const Kit = global.Kit;
  const { clamp, reduced } = Kit.util;
  const RAD = Math.PI / 180;

  // 모델에서 잰 값 (미터). 원점은 화면 한가운데입니다
  const SCREEN = { w: 0.0666807, h: 0.1444882, z: 0.00443 };
  const BODY = { w: 0.0719, h: 0.15 };
  const PT = { w: 375, h: 812 };
  const FOV = 22;
  const DIST = 0.52;
  const VIEW = 2 * DIST * Math.tan((FOV * RAD) / 2); // 배율 1일 때 화면 높이에 담기는 길이 (약 20cm)
  const APART = 0.034; // 층을 다 벌렸을 때 유리 층이 뜨는 높이 (미터)
  /* yaw · pitch · roll  도
     zoom                배율. 1이면 휴대폰 높이가 무대 높이의 74%
     focus               붙잡을 화면 위의 점 (pt). 확대하거나 돌려도 이 점은 제자리에 있습니다
     x · y               그 점을 무대 한가운데에서 얼마나 옮길지 (px)
     lift                유리 층을 들어 올린 정도 (0 – 1) */
  const REST = { yaw: 0, pitch: 0, roll: 0, zoom: 1, fx: PT.w / 2, fy: PT.h / 2, x: 0, y: 0, lift: 0 };
  const IDLE = Object.assign({}, REST, { yaw: -24, pitch: 5 });
  // 스프링이 멈췄다고 볼 거리
  const EPS = { yaw: 0.02, pitch: 0.02, roll: 0.02, zoom: 0.0004, fx: 0.05, fy: 0.05, x: 0.05, y: 0.05, lift: 0.0006 };

  /* ---------- 행렬 (열 우선 4×4) ---------- */
  function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
    }
    return o;
  }
  const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const scale = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
  function perspective(aspect, zoom) {
    const f = zoom / Math.tan((FOV * RAD) / 2);
    const n = 0.05;
    const far = 4;
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, (2 * far * n) / (n - far), 0];
  }
  /** 자세 → 화면 요소(375 × 812px)를 휴대폰 화면에서 depth만큼 뜬 자리에 겹치는 행렬 */
  function planeMatrix(p, w, h, depth) {
    const model = mul(rotX(p.pitch * RAD), mul(rotY(p.yaw * RAD), rotZ(p.roll * RAD)));
    const local = mul(move(-SCREEN.w / 2, SCREEN.h / 2, SCREEN.z + depth), scale(SCREEN.w / PT.w, -SCREEN.h / PT.h, 1));
    const port = [w / 2, 0, 0, 0, 0, -h / 2, 0, 0, 0, 0, 1, 0, w / 2, h / 2, 0, 1];
    return mul(port, mul(perspective(w / h, p.zoom), mul(move(0, 0, -DIST), mul(model, local))));
  }
  const project = (m, x, y) => { const w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; };
  function shifted(m, sx, sy) {
    const o = m.slice();
    for (let c = 0; c < 4; c++) { o[c * 4] += sx * m[c * 4 + 3]; o[c * 4 + 1] += sy * m[c * 4 + 3]; }
    return o;
  }
  function css(m) {
    // 깊이는 쓰지 않으므로 z 행과 열을 비우고, 전체를 m44로 나눠 숫자를 고르게 맞춥니다
    const o = m.slice();
    o[2] = o[6] = o[14] = o[8] = o[9] = o[11] = 0;
    const k = 1 / o[15];
    for (let i = 0; i < 16; i++) o[i] *= k;
    o[10] = 1;
    return `matrix3d(${o.map((v) => (Math.abs(v) < 1e-9 ? 0 : +v.toPrecision(8))).join(',')})`;
  }

  /* ---------- three.js 장면 (필요할 때 한 번만 불러옵니다) ---------- */
  let loading = null;
  function loadBody() {
    if (!loading) {
      loading = import(new URL('vendor/three.min.js', new URL(Kit.base || '.', document.baseURI)).href).then(async (T) => {
        const gltf = await new T.GLTFLoader().loadAsync(Kit.base + 'assets/phone/iphone-18-pro.glb');
        return { T, body: gltf.scene };
      });
    }
    return loading;
  }
  // 회색 방에 흰 소프트박스 몇 장. 색이 있는 조명은 쓰지 않습니다
  function studio(T) {
    const s = new T.Scene();
    const room = new T.Mesh(new T.BoxGeometry(20, 14, 20), new T.MeshBasicMaterial({ side: T.BackSide }));
    room.material.color.setScalar(0.42);
    s.add(room);
    const panel = (w, h, x, y, z, light) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide }));
      m.material.color.setScalar(light);
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    panel(9, 6, 0, 6.8, 1.5, 6);
    panel(2.4, 11, -9, 1, 3.4, 9);
    panel(1.6, 11, 9, 1, 2.4, 10);
    panel(5, 2.4, 1.5, 3.5, 9, 2.4);
    panel(9, 5, 0, 1, -9, 3.4);
    return s;
  }

  // 뒤쪽 벽에 지는 그림자. 흐림은 비싸므로 매 프레임 걸지 않고 작은 그림에 한 번만 그려 둡니다
  function drawShadow(canvas) {
    const k = 0.25;
    const pad = 132;
    const w = (canvas.width = (PT.w + pad * 2) * k);
    const h = (canvas.height = (PT.h + pad * 2) * k);
    const c = canvas.getContext('2d');
    const [x, y, bw, bh, r] = [pad * k, pad * k, PT.w * k, PT.h * k, 74 * k];
    // 도형은 그림 밖에 두고 흐린 그림자만 안으로 들입니다
    c.shadowColor = '#000';
    c.shadowBlur = 88 * k;
    c.shadowOffsetX = w * 2;
    c.beginPath();
    c.moveTo(x + r - w * 2, y);
    c.arcTo(x + bw - w * 2, y, x + bw - w * 2, y + bh, r);
    c.arcTo(x + bw - w * 2, y + bh, x - w * 2, y + bh, r);
    c.arcTo(x - w * 2, y + bh, x - w * 2, y, r);
    c.arcTo(x - w * 2, y, x + bw - w * 2, y, r);
    c.fill();
  }

  class Phone {
    constructor(host, opts) {
      this.host = host;
      this.opts = Object.assign({ start: 'home', idle: IDLE, front: REST, wake: '화면을 눌러 앱 써 보기' }, opts);
      this.opts.idle = Object.assign({}, IDLE, this.opts.idle);
      this.opts.front = Object.assign({}, REST, this.opts.front);
      this.now = Object.assign({}, this.opts.idle);
      this.to = Object.assign({}, this.opts.idle);
      this.vel = {};
      this.grade = 0;  // 이 기기에서 낮춘 품질: 0 그대로 · 1과 2는 몸체 해상도를 낮춤
      this._late = 0;
      this.active = false;
      host.classList.add('p3d');
      host.innerHTML = `
        <div class="p3d__shadow"><canvas></canvas></div>
        <img class="p3d__poster" alt="" draggable="false" src="${Kit.base}assets/phone/poster-${this.opts.idle.yaw ? 'idle' : 'front'}.webp">
        <canvas class="p3d__gl" aria-hidden="true"></canvas>
        <div class="p3d__plane"><div class="p3d__app"></div><div class="p3d__casts" hidden></div><i class="p3d__touch"></i><button class="p3d__wake" type="button" aria-label="${this.opts.wake}"></button></div>`;
      const $ = (s) => host.querySelector(s);
      this.canvas = $('.p3d__gl');
      this.poster = $('.p3d__poster');
      this.shadow = $('.p3d__shadow');
      drawShadow(this.shadow.firstElementChild);
      this.plane = $('.p3d__plane');
      this.casts = $('.p3d__casts');
      this.finger = $('.p3d__touch');
      this.wake = $('.p3d__wake');
      this.app = global.MusicApp.mount($('.p3d__app'), { start: this.opts.start });
      this.app.el.inert = true;
      this.bind();
      this.measure();
      new ResizeObserver(() => this.measure()).observe(host);
      if (this.opts.flat) this.flat();
      else if (this.opts.eager) this.load();
      else {
        const io = new IntersectionObserver((list) => {
          if (!list.some((e) => e.isIntersecting)) return;
          io.disconnect();
          this.load();
        }, { rootMargin: '400px' });
        io.observe(host);
      }
    }
    emit(type, detail) { this.host.dispatchEvent(new CustomEvent(type, { detail })); }

    /* ---------- 불러오기 ---------- */
    async load() {
      try {
        const { T, body } = await loadBody();
        const gl = new T.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
        gl.toneMapping = T.NeutralToneMapping;
        gl.toneMappingExposure = 1.3;
        const scene = new T.Scene();
        const pm = new T.PMREMGenerator(gl);
        scene.environment = pm.fromScene(studio(T), 0.015).texture;
        pm.dispose();
        this.body = body.clone();
        this.body.traverse((o) => {
          if (!o.isMesh) return;
          // 앱에 덮이는 화면과 그 밑의 판: 보이지 않는 넓은 면이므로 조명을 계산하지 않습니다
          if (/^(screen|black)$/.test(o.material.name)) {
            o.material = new T.MeshBasicMaterial({ color: 0 });
            return;
          }
          // 앞면 유리의 검은 테두리: 조명이 비쳐 회색으로 뜨지 않게 반사를 낮춥니다
          if (/^(bezel|island)$/.test(o.material.name)) {
            const m = (o.material = o.material.clone());
            m.color.set(0);
            m.roughness = 0.6;
            if ('clearcoat' in m) { m.clearcoat = 0.06; m.specularIntensity = 0.35; }
          }
        });
        scene.add(this.body);
        this.cam = new T.PerspectiveCamera(FOV, 1, 0.05, 4);
        this.cam.position.z = DIST;
        if (gl.compileAsync) await gl.compileAsync(scene, this.cam); // 첫 장면에서 멈칫하지 않게 셰이더를 먼저 만듭니다
        this.scene = scene;
        this.gl = gl;
        this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; this.flat(); });
        this.measure();
        this.host.classList.add('is-3d');
        this.emit('phone-ready', { flat: false });
      } catch (e) {
        this.flat();
      }
    }
    // WebGL이 없을 때: 정면 그림 위에 앱을 얹고, 돌리기는 끕니다
    flat() {
      this.isFlat = true;
      this.host.classList.remove('is-3d');
      this.host.classList.add('is-flat');
      this.poster.src = Kit.base + 'assets/phone/poster-front.webp';
      this.pose({}, true);
      this.emit('phone-ready', { flat: true });
    }

    measure() {
      const w = this.host.clientWidth;
      const h = this.host.clientHeight;
      if (!w || !h) return;
      const first = !this.w;
      const same = w === this.w && h === this.h;
      this.w = w;
      this.h = h;
      if (this.gl) this.resolve(true);
      if (!same && !first) this.emit('phone-resize');
      this.paint();
    }

    /* ---------- 느린 기기 ----------
       움직이는 동안 프레임이 자꾸 늦으면 한 단계씩 가볍게 그립니다. 앱 화면은 DOM이라 언제나 선명합니다.
       캔버스 크기를 바꾸는 순간 WebKit은 몸체를 한 장면 비우므로, 낮춘 해상도는 되돌리지 않습니다. */
    resolve(force) {
      const full = Math.min(2, global.devicePixelRatio || 1, Math.sqrt(5e6 / (this.w * this.h)));
      const k = Math.min(full, [2, 1.25, 1][this.grade]);
      if (!force && k === this._ratio) return;
      this._ratio = k;
      this.gl.setPixelRatio(k);
      this.gl.setSize(this.w, this.h, false);
    }
    beat() {
      const t = performance.now();
      const gap = t - (this._beat || 0);
      this._beat = t;
      if (gap < 1) return; // 같은 프레임에 두 번 그린 경우
      if (gap < 1200 && !document.hidden) {
        this._moving = true;
        // 초당 38장보다 느린 프레임이 이어질 때만 단계를 내립니다. 어쩌다 한 번 늦은 것은 넘어갑니다
        this._late = Math.max(0, this._late + (gap > 26 ? 1 : -0.5));
        if (this._late >= 8 && this.grade < 2) { this.grade++; this._late = 0; }
      }
      // 기울기가 바뀔 때마다 유리 뒤를 다시 굴절시키는 것이 가장 비쌉니다. 움직이는 동안에는 필터를 끄고, 멈추면 되돌립니다.
      // 거울 방식(Safari · Firefox)의 유리는 돌아가는 동안 다시 계산되지 않으므로 그대로 둡니다
      this.host.classList.toggle('is-moving', !!this._moving && global.LiquidGlass.supported);
      this.resolve();
      clearTimeout(this._rest);
      this._rest = setTimeout(() => {
        if (!this._moving) return;
        this._moving = false;
        this._beat = 0;
        this.host.classList.remove('is-moving');
      }, clamp(gap * 2.5, 300, 1200)); // 프레임이 느릴수록 멈췄는지 더 기다려 봅니다
    }

    /* ---------- 자세 ---------- */
    /** 몸체가 이 크기(px) 안에 꼭 맞는 배율 */
    fit(w, h = Infinity) { return (Math.min(w / BODY.w, h / BODY.h) * VIEW) / this.h; }
    /** 화면 위의 한 점(pt)이 놓이는 무대 좌표(px). depth는 화면에서 뜬 정도 (0 = 화면, 1 = 유리 층) */
    spot(x, y, depth = 0) {
      const m = shifted(planeMatrix(this.now, this.w, this.h, depth * APART * this.now.lift), this.sx || 0, this.sy || 0);
      return project(m, x, y);
    }

    /** 바꿀 값만 줍니다. 나머지는 지금 값 그대로입니다. */
    pose(next, jump) {
      const n = Object.assign({}, next);
      if (n.focus) { n.fx = n.focus[0]; n.fy = n.focus[1]; delete n.focus; }
      if (this.isFlat) Object.assign(n, { yaw: 0, pitch: 0, roll: 0, lift: 0 });
      Object.assign(this.to, n);
      // 여러 바퀴 돌던 중이어도 가까운 쪽으로 돌아오게 합니다
      this.now.yaw -= Math.round((this.now.yaw - this.to.yaw) / 360) * 360;
      if (jump || reduced()) {
        Object.assign(this.now, this.to);
        this.vel = {};
        this.paint();
      } else this.run();
      return this;
    }

    run() {
      if (this._raf) return;
      this._beat = performance.now(); // 첫 프레임부터 움직이는 것으로 칩니다
      let last = 0;
      const step = (t) => {
        const dt = last ? Math.min(0.034, (t - last) / 1000) : 1 / 60;
        last = t;
        let live = !!this._grab;
        for (const k of Object.keys(REST)) {
          let v = this.vel[k] || 0;
          const hand = this._grab && (k === 'yaw' || k === 'pitch'); // 손으로 돌리는 동안에는 바로 따라옵니다
          const stiff = hand ? 420 : 58;
          const damp = hand ? 40 : 14.2;
          for (let i = 0; i < 4; i++) {
            v += ((this.to[k] - this.now[k]) * stiff - v * damp) * (dt / 4);
            this.now[k] += v * (dt / 4);
          }
          this.vel[k] = v;
          if (Math.abs(this.to[k] - this.now[k]) > EPS[k] || Math.abs(v) > EPS[k] * 8) live = true;
        }
        if (!live) Object.assign(this.now, this.to);
        this.paint();
        this._raf = live ? requestAnimationFrame(step) : 0;
      };
      this._raf = requestAnimationFrame(step);
    }

    paint() {
      if (!this.w) return;
      // 몸체를 불러오는 동안에는 미리 그려 둔 그림과 같은 각도를 지킵니다
      const still = this.opts.idle.yaw ? IDLE : REST;
      const p = this.gl || this.isFlat ? this.now : Object.assign({}, this.now, { yaw: still.yaw, pitch: still.pitch, roll: 0, lift: 0 });
      const { w, h } = this;
      const flat = planeMatrix(p, w, h, 0);
      // 붙잡은 점이 (x, y)에 오도록 화면 전체를 밉니다. 원근은 그대로라 어디에 두어도 같은 모양입니다
      const [px, py] = project(flat, p.fx, p.fy);
      const sx = (this.sx = w / 2 + p.x - px);
      const sy = (this.sy = h / 2 + p.y - py);
      const m = shifted(flat, sx, sy);
      this.plane.style.transform = css(m);
      // 화면이 뒤를 향하면 DOM을 숨깁니다: 변환된 세 꼭짓점이 도는 방향으로 압니다
      const [a, b, c] = [project(m, 0, 0), project(m, PT.w, 0), project(m, 0, PT.h)];
      this.isFront = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      // 거울 방식의 유리는 visibility만 꺼서는 필터 자국이 남으므로 투명도도 함께 내립니다
      // Chromium에서는 visibility를 끄면 앞으로 돌아올 때 앱을 통째로 다시 그리느라 멈칫합니다. 투명하게만 두고 누를 수 없게 합니다
      if (global.LiquidGlass.supported) {
        if (this.plane.inert === this.isFront) this.plane.inert = !this.isFront;
      } else this.plane.style.visibility = this.isFront ? '' : 'hidden';
      this.plane.style.opacity = this.isFront ? '' : '0';
      this.shadow.style.transform = css(shifted(planeMatrix(p, w, h, -0.035), sx, sy + 0.012 * (h / VIEW) * p.zoom));
      this.paintFloat(p, sx, sy);
      if (this.gl) {
        this.beat();
        this.cam.aspect = w / h;
        this.cam.zoom = p.zoom;
        this.cam.setViewOffset(w, h, -sx, -sy, w, h);
        this.body.rotation.set(p.pitch * RAD, p.yaw * RAD, p.roll * RAD);
        this.gl.render(this.scene, this.cam);
      } else {
        this.poster.style.transform = `translate(-50%, 0) translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px) scale(${p.zoom.toFixed(4)})`;
      }
      if (this.onframe) this.onframe(this);
    }

    /* ---------- 층 나누기: 유리(조작 층)만 화면 위로 떠오릅니다 ---------- */
    paintFloat(p, sx, sy) {
      const on = p.lift > 0.002 && this.isFront && !this.app.now; // ‘지금 재생 중’은 조작 층까지 덮는 화면입니다
      if (on && !this.float) this.split();
      if (!on && this.float) this.join();
      if (!this.float) return;
      this.float.style.transform = css(shifted(planeMatrix(p, this.w, this.h, APART * p.lift), sx, sy));
      this.casts.style.opacity = clamp(p.lift, 0, 1);
      this.casts.style.setProperty('--drop', `${(26 * p.lift).toFixed(1)}px`);
    }
    split() {
      const { app, host } = this;
      const f = document.createElement('div');
      f.className = 'p3d__float';
      f.inert = true;
      f.setAttribute('aria-hidden', 'true');
      f.setAttribute('data-kit', '');
      f.setAttribute('data-glass-root', '');
      f.__behind = () => app.screen;
      f.__frame = host;
      const look = app.screen.__look;
      if (look) {
        f.dataset.tone = look.tone;
        f.style.setProperty('--tint', look.tint);
        f.style.setProperty('--accent', look.accent);
      }
      app.chrome.querySelectorAll('.mapp__nav, .mapp__bars').forEach((n) => {
        const c = n.cloneNode(true);
        c.querySelectorAll('.lg-mirror').forEach((k) => k.remove());
        f.appendChild(c);
      });
      this.float = f;
      host.insertBefore(f, this.plane.nextSibling);
      // 떠오른 유리가 화면에 드리우는 그림자. 유리와 같은 모양, 색은 검정 하나
      const at = (el) => { let x = 0; let y = 0; for (let n = el; n && n !== f; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
      this.casts.innerHTML = Array.from(f.querySelectorAll('.gk')).filter((g) => g.offsetWidth && !g.closest('.tb__lens') && getComputedStyle(g).visibility !== 'hidden' && getComputedStyle(g).opacity !== '0').map((g) => {
        const [x, y] = at(g);
        return `<i style="left:${x}px;top:${y}px;width:${g.offsetWidth}px;height:${g.offsetHeight}px"></i>`;
      }).join('');
      this.casts.hidden = false;
      host.classList.add('is-apart');
    }
    join() {
      this.float.querySelectorAll('.gk').forEach((g) => { if (g.__glass) g.__glass.destroy(); });
      this.float.remove();
      this.float = null;
      this.casts.hidden = true;
      this.host.classList.remove('is-apart');
    }

    /** 뒷면을 잠깐 보이고 한 바퀴를 돌아 제자리로 옵니다. act() 안에서 씁니다. */
    async spin(f) {
      if (this.isFlat || reduced()) return;
      const from = this.now.yaw;
      this._beat = performance.now();
      const turn = (a, b, ms) => f.tween(ms, (t) => {
        this.now.yaw = this.to.yaw = from + a + (b - a) * t;
        this.vel.yaw = 0;
        this.paint();
      });
      await turn(0, 222, 1800);
      await turn(222, 246, 1500);
      await turn(246, 360, 1300);
      this.now.yaw = this.to.yaw = from;
    }

    /** 앞면과 뒷면을 바꿉니다. */
    flip() {
      if (this.isFlat) return;
      const rest = this.active ? this.opts.front : this.opts.idle;
      this.pose(this.isFront ? { yaw: 180 - rest.yaw } : { yaw: rest.yaw });
    }

    /* ---------- 켜고 끄기 ---------- */
    // 처음에는 화면이 꺼진 유리판처럼 스크롤을 지나 보냅니다. 한 번 누르면 앱이 켜져 진짜처럼 쓸 수 있습니다
    setActive(on, x, y) {
      if (on === this.active || (!on && this.opts.always)) return;
      this.active = on;
      this.host.classList.toggle('is-active', on);
      this.stop();
      this.app.el.inert = !on;
      this.wake.hidden = on;
      this.pose(on ? this.opts.front : this.opts.idle);
      this.emit('phone-active', { on });
      // 켜는 데 쓴 첫 누름도 그 자리의 버튼에 그대로 전합니다
      if (on && x != null) {
        const t = document.elementFromPoint(x, y);
        const b = t && this.app.el.contains(t) && t.closest('button, input');
        if (b) b.click();
      }
    }

    bind() {
      const { host, wake } = this;
      let tap = null;
      wake.addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY }; });
      wake.addEventListener('click', (e) => {
        if (this._moved) return;
        if (e.detail === 0) {
          this.setActive(true);
          const f = this.app.el.querySelector('button.tb__tab.is-on');
          if (f) f.focus({ preventScroll: true });
        } else if (tap) this.setActive(true, tap.x, tap.y);
      });
      document.addEventListener('pointerdown', (e) => { if (this.active && !host.contains(e.target) && !e.target.closest('[data-keep-phone]')) this.setActive(false); });
      // 메뉴나 ‘지금 재생 중’이 열려 있으면 앱이 먼저 닫고, 여기까지 오지 않습니다
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !this.active) return;
        this.setActive(false);
        wake.focus({ preventScroll: true });
      });
      new IntersectionObserver((list) => { if (!list[list.length - 1].isIntersecting) this.setActive(false); }).observe(host);

      // 몸체나 빈 곳을 끌면 돌아갑니다. 앱을 쓰는 동안에는 화면 안의 손짓을 가로채지 않습니다
      let g = null;
      host.addEventListener('pointerdown', (e) => {
        this._moved = false;
        if (e.button > 0 || this.isFlat || this.opts.fixed || (this.active && this.plane.contains(e.target))) return;
        g = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.to.yaw, pitch: this.to.pitch, on: false };
      });
      host.addEventListener('pointermove', (e) => {
        if (!g || g.id !== e.pointerId) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;
        if (!g.on) {
          if (Math.hypot(dx, dy) < 7) return;
          if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) { g = null; return; } // 세로로 끌면 페이지 스크롤
          g.on = true;
          this._moved = true;
          this._grab = true;
          this.stop();
          host.classList.add('is-turning');
          this.emit('phone-turn');
          try { host.setPointerCapture(e.pointerId); } catch (_) { /* 합성 이벤트 */ }
          this.run();
        }
        const k = 200 / Math.max(260, this.h * 0.5);
        this.to.yaw = g.yaw + dx * k;
        this.to.pitch = clamp(g.pitch + dy * k * 0.5, -32, 32);
      });
      const end = () => {
        if (!g) return;
        const on = g.on;
        g = null;
        if (!on) {
          // 뒷면을 누르면 앞으로 돌아옵니다. 스스로 돌던 중이었으면 멈추고 바로 켭니다
          if (!this.isFront) { if (this._run) this.setActive(true); else this.flip(); }
          return;
        }
        this._grab = false;
        host.classList.remove('is-turning');
        // 놓으면 앞면이나 뒷면 가운데 가까운 쪽으로 천천히 자리를 잡습니다
        const spin = clamp((this.vel.yaw || 0) * 0.12, -120, 120);
        const rest = this.active ? this.opts.front : this.opts.idle;
        const turn = Math.round((this.to.yaw + spin) / 180);
        this.to.yaw = turn * 180 + (turn % 2 ? -rest.yaw : rest.yaw);
        this.to.pitch = rest.pitch;
        // 여러 바퀴 돌린 뒤에도 되감기지 않도록 각도를 한 바퀴 안으로 접어 둡니다
        const wrap = Math.round(this.to.yaw / 360) * 360;
        this.to.yaw -= wrap;
        this.now.yaw -= wrap;
        this.run();
        setTimeout(() => { this._moved = false; }, 60);
      };
      host.addEventListener('pointerup', end);
      host.addEventListener('pointercancel', end);
    }

    /* ---------- 스스로 써 보이기 ----------
       phone.act(async (f) => { await f.scroll(300); await f.tap('button.tb__tab[data-id="new"]'); });
       손가락 자국이 실제로 누르는 자리를 따라다닙니다. 사용자가 만지면 바로 멈춥니다. */
    act(script, times = 1) {
      this.stop();
      const run = { on: true };
      this._run = run;
      const { app, finger } = this;
      const check = () => { if (!run.on) throw run; };
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)).then(check);
      const smooth = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const tween = (ms, f) => new Promise((ok) => {
        const t0 = performance.now();
        const step = (now) => {
          if (!run.on) { ok(); return; }
          const t = clamp((now - t0) / ms, 0, 1);
          f(smooth(t));
          if (t < 1) requestAnimationFrame(step); else ok();
        };
        requestAnimationFrame(step);
      }).then(check);
      // 앱 좌표에서 요소의 가운데
      const spot = (el) => {
        let x = el.offsetWidth / 2;
        let y = el.offsetHeight / 2;
        for (let n = el; n && n !== app.el; n = n.offsetParent) {
          x += n.offsetLeft - (n === el ? 0 : n.scrollLeft);
          y += n.offsetTop - (n === el ? 0 : n.scrollTop);
        }
        return [x, y];
      };
      const put = (x, y) => { finger.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
      const down = async (x, y) => { put(x, y); finger.classList.add('is-on'); await wait(180); };
      const up = async () => { finger.classList.remove('is-on'); await wait(60); };
      const find = (s) => Array.from(app.el.querySelectorAll(s)).find((n) => !n.closest('.lg-mirror, [hidden]') && n.offsetWidth);
      const f = {
        app, phone: this, wait, tween, put, down, up,
        async tap(s) {
          const el = typeof s === 'string' ? find(s) : s;
          if (!el) return;
          const press = el.closest('.press') || el;
          await down(...spot(el));
          press.classList.add('is-down');
          await wait(140);
          press.classList.remove('is-down');
          el.click();
          await up();
        },
        async scroll(by, ms = 1100) {
          const sc = app.screen.firstElementChild;
          const from = sc.scrollTop;
          const to = clamp(from + by, 0, sc.scrollHeight - sc.clientHeight);
          const y0 = by > 0 ? 540 : 250;
          await down(300, y0);
          await tween(ms, (t) => {
            sc.scrollTop = from + (to - from) * t;
            put(300, y0 - clamp((to - from) * t, -290, 290));
          });
          await up();
        },
      };
      this.emit('phone-act', { on: true });
      (async () => {
        try {
          for (let i = 0; i < times; i++) await script(f);
          if (this._run === run) this.stop();
        } catch (e) {
          if (e !== run) throw e;
        }
      })();
      return run;
    }
    stop() {
      if (!this._run) return;
      this._run.on = false;
      this._run = null;
      this.finger.classList.remove('is-on');
      this.app.el.querySelectorAll('.is-down').forEach((n) => n.classList.remove('is-down'));
      this.emit('phone-act', { on: false });
    }
  }

  global.Phone3D = { Phone, REST, IDLE, PT, mount: (el, opts) => new Phone(el, opts || {}) };
})(window);
