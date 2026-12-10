// 圓山露營音樂節 × 94MONSTER｜提案網站互動：日期分頁、導覽列目前位置。
(() => {
  // 日期分頁（左右鍵也能切）
  const tabs = Array.from(document.querySelectorAll('.tab'));
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      select(tabs[n], true);
    });
  });

  // 導覽列：標出目前看到的區塊，手機版把它捲進可見範圍
  const links = Array.from(document.querySelectorAll('.nav a'));
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const nav = document.querySelector('.nav');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const a = byId.get(en.target.id);
      if (!a) return;
      links.forEach((l) => l.classList.toggle('is-on', l === a));
      if (nav.scrollWidth > nav.clientWidth) {
        nav.scrollTo({ left: a.offsetLeft - 12, behavior: 'smooth' });
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });

  window.__site = { ready: true };
})();
