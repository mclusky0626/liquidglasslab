/* =====================================================================
   앱 아이콘 분해 (lab.html #icon)
   아이콘 하나를 배경 · 물결 · 큰 방울 · 작은 방울, 네 장의 판으로 나눠 WebGL(three.js)로 그립니다.

   · 판은 모두 x 하나에 아래 끝과 위 끝이 하나씩 있는 모양이라, slab() 하나로 테두리가 둥근 판을 만듭니다.
   · 방울의 굴절은 three.js의 transmission입니다. 불투명한 판(배경 · 물결)을 먼저 그려 두고, 그 그림을 꺾어 비춥니다.
   · 움직이거나 값이 바뀔 때만 그립니다. 화면에 가까이 왔을 때 처음 불러옵니다.
   · WebGL을 쓸 수 없으면 미리 그려 둔 그림(assets/icon-layers.webp)을 보여 줍니다.
   ===================================================================== */
(() => {
  'use strict';

  const stage = document.getElementById('icon-stage');
  if (!stage) return;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const canvas = $('#icon-canvas');
  const labelBox = $('#icon-labels');
  const range = $('#icon-explode');
  const out = $('#icon-explode-val');
  const root = document.documentElement;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const reduced = () => root.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 모양: x → [아래 끝, 위 끝]. 아이콘 한 변은 2입니다 ---------- */
  const squircle = (x) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 5)), 1 / 5);
  const END = 0.982; // 물결의 양 끝. 배경 판의 가장자리보다 조금 안쪽입니다
  const ROUND = 0.05; // 물결 끝 모서리의 반경. 테두리 폭보다 커야 테두리가 꼬이지 않습니다
  const wave = (y, h) => (x) => {
    const c = y + Math.sin(x * 2.7 + 0.5) * 0.17;
    const edge = squircle(x) * 0.985;
    const d = Math.min(ROUND, END - Math.abs(x));
    const cut = ROUND - Math.sqrt(Math.max(0, ROUND * ROUND - (ROUND - d) ** 2));
    return [Math.max(c - h / 2, -edge) + cut, Math.min(c + h / 2, edge) - cut];
  };
  const disc = (cx, cy, r) => (x) => {
    const d = Math.sqrt(Math.max(0, r * r - (x - cx) ** 2));
    return [cy - d, cy + d];
  };
  const SHAPES = {
    base: [{ f: (x) => [-squircle(x), squircle(x)], x0: -1, x1: 1 }],
    waves: [0.62, 0.02, -0.58].map((y) => ({ f: wave(y, 0.3), x0: -END, x1: END })),
    bead: [{ f: disc(-0.12, 0.08, 0.6), x0: -0.72, x1: 0.48 }],
    drop: [{ f: disc(0.46, -0.44, 0.27), x0: 0.19, x1: 0.73 }],
  };
  // 양 끝으로 갈수록 촘촘하게 나눠 둥근 끝을 매끈하게 잇습니다
  function outline({ f, x0, x1 }, n = 96) {
    const low = [];
    const high = [];
    for (let i = 0; i < n; i++) {
      const x = mix(x0, x1, (1 - Math.cos((Math.PI * (i + 0.5)) / n)) / 2);
      const [a, b] = f(x);
      if (b - a < 1e-4) continue;
      low.push([x, a]);
      high.push([x, b]);
    }
    return low.concat(high.reverse());
  }

  /* 둥근 테두리를 두른 판. depth 두께, bezel 테두리가 안으로 들어오는 폭, rise 테두리가 솟는 높이 */
  function slab(T, pts, depth, bezel, rise = Math.min(bezel, depth / 2)) {
    const n = pts.length;
    const normals = pts.map((p, i) => {
      const a = pts[(i + n - 1) % n];
      const b = pts[(i + 1) % n];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      return [dy / l, -dx / l];
    });
    const pos = [];
    const nor = [];
    const idx = [];
    const STEPS = 12;
    const ring = (inset, z, nz, nr) => {
      const at = pos.length / 3;
      pts.forEach((p, i) => {
        pos.push(p[0] - normals[i][0] * inset, p[1] - normals[i][1] * inset, z);
        nor.push(normals[i][0] * nr, normals[i][1] * nr, nz);
      });
      return at;
    };
    const rings = [];
    for (const side of [-1, 1]) {
      for (let s = 0; s <= STEPS; s++) {
        const t = ((side < 0 ? STEPS - s : s) / STEPS) * (Math.PI / 2);
        const nr = Math.cos(t) * rise;
        const nz = Math.sin(t) * bezel;
        const l = Math.hypot(nr, nz);
        rings.push(ring(bezel * (1 - Math.cos(t)), side * (depth / 2 - rise + rise * Math.sin(t)), (side * nz) / l, nr / l));
      }
    }
    for (let r = 1; r < rings.length; r++) {
      const a = rings[r - 1];
      const b = rings[r];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        idx.push(a + i, a + j, b + j, a + i, b + j, b + i);
      }
    }
    // 앞뒤 뚜껑: 아래 끝과 위 끝을 차례로 짝지어 띠로 메웁니다
    for (const [at, front] of [[rings[0], false], [rings[rings.length - 1], true]]) {
      for (let i = 0; i < n / 2 - 1; i++) {
        const [a, b, c, d] = [at + i, at + i + 1, at + n - 2 - i, at + n - 1 - i];
        if (front) idx.push(a, b, c, a, c, d);
        else idx.push(a, c, b, a, d, c);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    g.setIndex(idx);
    return g;
  }

  /* 위에 뜬 판(over)이 아래 판(onto)에 떨어뜨리는 그림자. 흐림은 한 번만 그려 둡니다 */
  function shadowURL(over, onto) {
    const N = 512;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d');
    const trace = (shapes, dx) => {
      x.beginPath();
      shapes.forEach((s) => {
        outline(s).forEach(([px, py], i) => x[i ? 'lineTo' : 'moveTo'](((px + 1) / 2) * N + dx, ((1 - py) / 2) * N));
        x.closePath();
      });
    };
    trace(onto, 0);
    x.clip();
    x.shadowColor = '#000';
    x.shadowBlur = 34;
    x.shadowOffsetX = N * 2;
    x.shadowOffsetY = 12;
    trace(over, -N * 2);
    x.fill();
    return c.toDataURL();
  }

  /* ---------- 모습: Apple이 나누는 네 가지 ---------- */
  const LOOKS = {
    default: { bg: '#e9e9eb', base: '#0071e3', waves: ['#ffffff', '#a9d6ff', '#ffffff'], bead: '#ffffff', drop: '#ffab1a' },
    dark: { bg: '#1c1c1e', base: '#26272c', waves: ['#2f8dff', '#1b5fc0', '#2f8dff'], bead: '#ffffff', drop: '#ffab1a', dark: true },
    clear: { bg: 'photo', base: null, waves: ['#ffffff', '#ffffff', '#ffffff'], bead: '#ffffff', drop: '#ffffff', dark: true },
    tinted: { bg: '#1c1c1e', base: '#16201a', waves: ['#4fd07a', '#2c8a4c', '#4fd07a'], bead: '#c9ffd9', drop: '#4fd07a', dark: true },
  };

  const FOV = 20;
  const DIST = 11;
  const GAP = 1.15; // 다 벌렸을 때 판 사이의 거리
  const REST = [0, 0.085, 0.2, 0.33]; // 붙어 있을 때 판이 놓이는 높이
  const NAMES = ['base', 'waves', 'bead', 'drop'];

  let S = null; // 장면
  let look = 'default';
  let effects = true;
  let bend = true;
  const off = new Set();
  const now = { open: 0, yaw: 0, pitch: 0 };
  let turn = { yaw: 0, pitch: 0 }; // 손으로 돌린 만큼
  let dragging = false;
  let raf = 0;
  let last = 0;

  const labels = Object.fromEntries($$('[data-icon-label]').map((n) => [n.dataset.iconLabel, n]));

  /* ---------- 장면 만들기 ---------- */
  // 회색 방에 흰 소프트박스 몇 장. 색이 있는 조명은 쓰지 않습니다
  function studio(T) {
    const s = new T.Scene();
    const add = (geo, side, light, at) => {
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ side }));
      m.material.color.setScalar(light);
      if (at) { m.position.set(...at); m.lookAt(0, 0, 0); }
      s.add(m);
    };
    add(new T.BoxGeometry(20, 14, 20), T.BackSide, 0.75);
    add(new T.PlaneGeometry(12, 4), T.DoubleSide, 9, [-1, 6.8, 3]);
    add(new T.PlaneGeometry(2, 10), T.DoubleSide, 7, [-9, 1, 3]);
    add(new T.PlaneGeometry(1.4, 9), T.DoubleSide, 6, [9, -1, 2]);
    add(new T.PlaneGeometry(8, 1.2), T.DoubleSide, 5, [1, -6.8, 3]);
    return s;
  }

  async function build() {
    const T = await import(new URL('vendor/three.min.js', document.baseURI).href);
    const gl = new T.WebGLRenderer({ canvas, antialias: true });
    gl.toneMapping = T.NeutralToneMapping;
    const scene = new T.Scene();
    const pm = new T.PMREMGenerator(gl);
    scene.environment = pm.fromScene(studio(T), 0.02).texture;
    pm.dispose();
    const cam = new T.PerspectiveCamera(FOV, 1, 1, 40);
    const rig = new T.Group();
    scene.add(rig);

    const loader = new T.TextureLoader();
    const load = (url) => loader.loadAsync(url).then((t) => { t.colorSpace = T.SRGBColorSpace; return t; });
    const planes = NAMES.map(() => rig.add(new T.Group()).children[rig.children.length - 1]);
    const meshes = {
      base: SHAPES.base.map((s) => new T.Mesh(slab(T, outline(s, 160), 0.12, 0.05))),
      waves: SHAPES.waves.map((s) => new T.Mesh(slab(T, outline(s, 160), 0.06, 0.028))),
      bead: SHAPES.bead.map((s) => new T.Mesh(slab(T, outline(s), 0.2, 0.24, 0.1))),
      drop: SHAPES.drop.map((s) => new T.Mesh(slab(T, outline(s), 0.16, 0.13, 0.08))),
    };
    NAMES.forEach((k, i) => meshes[k].forEach((m) => planes[i].add(m)));

    const cast = async (over, onto, plane, z) => {
      const map = await load(shadowURL(SHAPES[over], SHAPES[onto]));
      const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
      m.position.z = z;
      m.renderOrder = 1;
      planes[plane].add(m);
      return { m, over, onto };
    };
    const shadows = await Promise.all([
      cast('waves', 'base', 0, 0.062), cast('bead', 'base', 0, 0.063), cast('drop', 'base', 0, 0.064),
      cast('bead', 'waves', 1, 0.032), cast('drop', 'waves', 1, 0.033),
    ]);
    S = { T, gl, scene, cam, rig, planes, meshes, shadows, load, photo: null };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); flat(); });
  }

  /* ---------- 재질 ---------- */
  function dress() {
    if (!S) return;
    const { T, scene, meshes } = S;
    const c = LOOKS[look];
    const solid = (color) => (effects
      ? new T.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.85 })
      : new T.MeshBasicMaterial({ color, toneMapped: false }));
    // 굴절을 끄면 굴절률이 1인 유리, 곧 빛나는 테두리만 남은 투명한 판이 됩니다
    const glass = (color, deep, through = 1) => (effects
      ? new T.MeshPhysicalMaterial({ color, transmission: through, ior: bend ? 1.5 : 1.0001, thickness: bend ? deep : 0, roughness: 0.03, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.9 })
      : new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }));
    const put = (k, list) => meshes[k].forEach((m, i) => { m.material.dispose(); m.material = list[i % list.length]; });
    if (c.base) put('base', [solid(c.base)]);
    else {
      put('base', [effects
        ? new T.MeshPhysicalMaterial({ color: '#dfe6ee', transmission: 1, ior: 1.3, thickness: 0.4, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.6 })
        : new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })]);
    }
    put('waves', c.waves.map(solid));
    put('bead', [glass(c.bead, 1.1)]);
    put('drop', [glass(c.drop, 0.5, c.base ? 0.55 : 1)]);
    stage.classList.toggle('is-dark', !!c.dark);
    if (c.bg !== 'photo') scene.background = new T.Color(c.bg);
    else if (S.photo) scene.background = S.photo;
    else {
      scene.background = new T.Color('#5b7486');
      S.load('assets/art-water-lilies.jpg').then((t) => { S.photo = t; cover(); if (look === 'clear') { scene.background = t; draw(); } }).catch(() => {});
    }
    draw();
  }
  // 배경 사진을 무대에 꽉 채웁니다 (object-fit: cover)
  function cover() {
    const t = S.photo;
    if (!t) return;
    const a = canvas.clientWidth / canvas.clientHeight;
    const b = t.image.width / t.image.height;
    t.repeat.set(Math.min(1, a / b), Math.min(1, b / a));
    t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2);
  }

  /* ---------- 그리기 ---------- */
  function draw() {
    if (!S) return;
    const { T, gl, scene, cam, rig, planes, shadows } = S;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const e = now.open;
    const z = REST.map((r, i) => r + i * GAP * e);
    planes.forEach((p, i) => { p.position.z = z[i] - (z[3] / 2) * e; p.visible = !off.has(NAMES[i]); });
    shadows.forEach(({ m, over }) => {
      m.visible = effects && !off.has(over);
      m.material.opacity = mix(0.42, 0.13, Math.min(1, e * 1.6)); // 멀리 뜰수록 옅어집니다
    });
    rig.position.x = tall() ? -0.2 * e : 0;
    rig.position.y = mix(0.18, tall() ? 0.42 : 0.16, e); // 아래쪽 슬라이더 자리를 비웁니다
    rig.rotation.set(now.pitch, now.yaw, 0);
    // 좁은 무대에서도 벌린 판과 이름표가 모두 들어오도록 물러섭니다
    const half = Math.tan((FOV * Math.PI) / 360) * DIST;
    const needX = mix(1.25, tall() ? 2.15 : 2.75, e);
    const needY = mix(1.5, tall() ? 2.5 : 1.85, e);
    cam.position.z = DIST * Math.max(needY / half, needX / (half * (w / h)));
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    gl.render(scene, cam);

    const v = new T.Vector3();
    const at = { base: [0.98, -0.5], waves: [-0.98, 0.45], bead: [-0.72, 0.08], drop: [0.19, -0.44] };
    NAMES.forEach((k, i) => {
      v.set(at[k][0], at[k][1], 0).applyMatrix4(planes[i].matrixWorld).project(cam);
      labels[k].style.transform = `translate(${(((v.x + 1) / 2) * w).toFixed(1)}px, ${(((1 - v.y) / 2) * h).toFixed(1)}px)`;
      labels[k].classList.toggle('is-off', off.has(k));
    });
    labelBox.style.opacity = clamp((e - 0.35) * 5, 0, 1);
  }

  // 세로로 긴 무대(휴대폰)에서는 옆이 아니라 위아래로 벌어져 보이게 기울입니다
  const tall = () => canvas.clientWidth < canvas.clientHeight * 1.1;
  const goal = () => {
    const open = range.value / 100;
    const t = Math.min(1, open * 1.4);
    return { open, yaw: (tall() ? -0.5 : -0.86) * t + turn.yaw, pitch: (tall() ? 0.86 : 0.36) * t + turn.pitch };
  };
  function tick(t) {
    raf = 0;
    const dt = last ? Math.min(50, t - last) : 16;
    last = t;
    const g = goal();
    const k = reduced() ? 1 : 1 - Math.exp(-dt / (dragging ? 45 : 150));
    let far = 0;
    for (const key of ['open', 'yaw', 'pitch']) {
      now[key] += (g[key] - now[key]) * k;
      if (Math.abs(g[key] - now[key]) < 0.0006) now[key] = g[key];
      far = Math.max(far, Math.abs(g[key] - now[key]));
    }
    draw();
    if (far) raf = requestAnimationFrame(tick);
    else last = 0;
  }
  const wake = () => { if (S && !raf) raf = requestAnimationFrame(tick); };

  function resize() {
    if (!S) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    // 1배 화면에서는 유리 가장자리가 거칠어 1.5배로 그린 다음 줄입니다
    S.gl.setPixelRatio(Math.min(2, Math.max(1.5, devicePixelRatio || 1), Math.sqrt(3.2e6 / (w * h))));
    wake();
    S.gl.setSize(w, h, false);
    cover();
    draw();
  }

  // WebGL이 없을 때: 그려 둔 그림 한 장과 설명만 남깁니다
  function flat() {
    S = null;
    cancelAnimationFrame(raf);
    stage.classList.add('is-flat');
    $('#icon-poster').hidden = false;
    $$('.icon-only-3d').forEach((n) => { n.hidden = true; });
  }

  /* ---------- 조작 ---------- */
  range.addEventListener('input', () => { out.textContent = range.value + '%'; wake(); });
  $$('[data-icon-look]').forEach((b) => b.addEventListener('click', () => {
    $$('[data-icon-look]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    look = b.dataset.iconLook;
    dress();
  }));
  const bendBtn = $('#icon-bend');
  const fxBtn = $('#icon-fx');
  bendBtn.addEventListener('click', () => { bend = !bend; bendBtn.setAttribute('aria-pressed', String(bend)); dress(); });
  fxBtn.addEventListener('click', () => {
    effects = !effects;
    fxBtn.setAttribute('aria-pressed', String(effects));
    bendBtn.disabled = !effects; // 유리가 없으면 굴절도 없습니다
    dress();
  });
  $$('[data-icon-layer]').forEach((sw) => {
    const k = sw.dataset.iconLayer;
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      off[on ? 'delete' : 'add'](k);
      draw();
    });
    const tile = sw.closest('.tile');
    tile.addEventListener('pointerenter', () => labels[k].classList.add('is-hot'));
    tile.addEventListener('pointerleave', () => labels[k].classList.remove('is-hot'));
  });

  const rotate = (dx, dy) => {
    turn.yaw = clamp(turn.yaw + dx, -0.6, 1.7);
    turn.pitch = clamp(turn.pitch + dy, -0.8, 0.5);
    wake();
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || !S) return;
    let x = e.clientX;
    let y = e.clientY;
    dragging = true;
    stage.classList.add('is-dragging');
    const move = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      rotate((ev.clientX - x) * 0.007, (ev.clientY - y) * 0.005);
      x = ev.clientX;
      y = ev.clientY;
    };
    const up = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      dragging = false;
      stage.classList.remove('is-dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
  canvas.addEventListener('dblclick', () => { turn = { yaw: 0, pitch: 0 }; wake(); });
  canvas.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key];
    if (!d) return;
    e.preventDefault();
    rotate(...d);
  });

  /* ---------- 시작: 가까이 오면 불러오고, 보이면 펼칩니다 ---------- */
  let seen = false;
  const near = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    near.disconnect();
    build().then(() => {
      dress();
      resize();
      new ResizeObserver(resize).observe(canvas);
      stage.classList.add('is-ready');
      if (seen) wake();
    }).catch(flat);
  }, { rootMargin: '900px 0px' });
  near.observe(stage);
  const show = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return;
    seen = true;
    show.disconnect();
    wake();
  }, { threshold: 0.45 });
  show.observe(stage);
})();
