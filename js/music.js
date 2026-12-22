/* 음악 앱 페이지 */
(() => {
  'use strict';

  const { MusicApp, Phone3D } = window;
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const small = matchMedia('(max-width: 599px), (max-height: 480px)');
  const NAMES = {
    'glass-tab-bar': 'Tab Bar', 'glass-mini-player': 'Mini Player', 'glass-button': 'Button', 'glass-button-group': 'Button Group', 'glass-avatar': 'Avatar', 'glass-menu': 'Menu',
    'music-section': 'Section', 'music-search-field': 'Search Field', 'music-top-pick': 'Top Pick', 'music-cell': 'Cell', 'music-feature': 'Feature', 'music-live': 'Live', 'music-hero': 'Hero', 'music-episode': 'Episode', 'music-song': 'Song', 'music-tile': 'Tile', 'music-actions': 'Actions',
  };
  const PARTS = Object.keys(NAMES).join(',');
  let phone = null;
  let app = null;

  function mount() {
    const tab = app ? app.tab : 'home';
    if (app) app.destroy();
    const stage = document.createElement('div');
    stage.className = 'player__stage';
    stage.id = 'stage';
    $('stage').replaceWith(stage);
    root.classList.toggle('is-full', small.matches);
    if (small.matches) {
      phone = null;
      app = MusicApp.mount(stage, { full: true, start: tab });
    } else {
      // 앞면으로 세워 두고 처음부터 켜 둡니다. 몸체나 빈 곳을 끌면 돌아갑니다
      phone = Phone3D.mount(stage, { start: tab, eager: true, always: true, idle: { yaw: 0, pitch: 0 } });
      app = phone.app;
      const place = () => {
        const pose = Object.assign({}, Phone3D.REST, { zoom: phone.fit(phone.w * 0.9, phone.h - 44) });
        phone.opts.idle = phone.opts.front = pose;
        phone.pose({ zoom: pose.zoom }, true);
      };
      phone.host.addEventListener('phone-resize', place);
      phone.host.addEventListener('phone-ready', ({ detail }) => {
        $('turn').hidden = detail.flat;
        place();
        if (!detail.flat) { phone.pose({ yaw: -28, pitch: 4 }, true); phone.pose({ yaw: 0, pitch: 0 }); }
      });
      place();
      phone.setActive(true);
    }
    parts(false);
  }

  /* ---------- 컴포넌트 표시 ----------
     화면 속 부품에 점선을 두르고, 짚은 부품의 이름과 크기를 보여 줍니다. 누르면 시트의 그 자리로 갑니다 */
  const tag = document.createElement('span');
  tag.className = 'parts__tag';
  tag.hidden = true;
  let over = null;
  const live = (n) => (n && !n.closest('.lg-mirror') ? n.closest(PARTS) : null);
  // 큰 부품 안에 든 작은 부품부터 고릅니다
  const mark = () => app.el.querySelectorAll(PARTS).forEach((n) => { if (!n.closest('.lg-mirror')) n.setAttribute('data-part', ''); });
  const show = (n) => {
    if (over === n) return;
    if (over) over.classList.remove('is-over');
    over = n;
    tag.hidden = !n;
    if (!n) return;
    n.classList.add('is-over');
    tag.textContent = `${NAMES[n.localName]}  ${n.offsetWidth} × ${n.offsetHeight}`;
    // 기울어진 화면 안의 자리이므로, 요소에서 앱까지 거슬러 올라가며 더합니다
    let x = 0;
    let y = 0;
    for (let k = n; k && k !== app.el; k = k.offsetParent) { x += k.offsetLeft - (k === n ? 0 : k.scrollLeft); y += k.offsetTop - (k === n ? 0 : k.scrollTop); }
    app.el.appendChild(tag);
    x = Math.min(Math.max(6, x), app.el.clientWidth - tag.offsetWidth - 6);
    tag.style.transform = `translate(${x}px, ${y > 80 ? y - 25 : y + n.offsetHeight + 5}px)`;
  };
  function parts(on) {
    root.classList.toggle('is-parts', on);
    $('parts').setAttribute('aria-pressed', String(on));
    $('parts').lastElementChild.textContent = on ? '표시 끄기' : '컴포넌트 표시';
    $('hint').textContent = on ? '부품을 누르면 컴포넌트 시트에서\n그 부품이 열립니다.' : '';
    show(null);
    if (on) mark();
  }
  $('parts').addEventListener('click', () => parts(!root.classList.contains('is-parts')));
  const stageOn = (type, f, opts) => $('player').addEventListener(type, (e) => { if (root.classList.contains('is-parts') && app.el.contains(e.target)) f(e); }, opts);
  stageOn('pointermove', (e) => { mark(); show(live(e.target)); });
  stageOn('focusin', (e) => show(live(e.target)));
  stageOn('click', (e) => {
    const n = live(e.target);
    e.preventDefault();
    e.stopPropagation();
    if (n) location.href = 'components.html#' + n.localName;
  }, true);
  $('player').addEventListener('scroll', () => show(null), { capture: true, passive: true });
  $('turn').addEventListener('click', () => phone && phone.flip());

  small.addEventListener('change', mount);
  mount();
  // music.html#list:quiet 처럼 주소로 화면을 바로 엽니다
  const open = () => { if (location.hash.length > 1) app.go(decodeURIComponent(location.hash.slice(1)), true); };
  addEventListener('hashchange', open);
  open();
})();
