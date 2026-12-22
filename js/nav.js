/* 로컬 내비게이션: 좁은 화면에서 메뉴를 여닫습니다 */
(() => {
  'use strict';
  const nav = document.getElementById('localnav');
  const btn = nav && nav.querySelector('.localnav__chevron');
  if (!btn) return;
  const set = (open) => {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
  nav.querySelectorAll('.localnav__links a').forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  document.addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) set(false); });
})();
