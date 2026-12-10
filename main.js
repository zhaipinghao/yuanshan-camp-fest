// 圓山露營音樂節 × 94MONSTER｜提案網站互動
// 1. 開場動畫：白天→夜晚播一次，接著換成夜晚氛圍循環；頁面的天空顏色逐格跟著動畫變。
// 2. 夜晚區燈串：捲到 94MONSTER 區時一顆顆亮起來。
// 3. 日期分頁、導覽列目前位置。
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = navigator.connection && navigator.connection.saveData;

  // ── 1. 開場動畫 ──
  const hero = document.querySelector('.hero');
  const dayV = hero && hero.querySelector('.hero__v--day');
  const nightV = hero && hero.querySelector('.hero__v--night');
  const toggle = hero && hero.querySelector('.hero__toggle');
  if (hero && dayV && nightV && toggle) {
    const mobile = window.matchMedia('(max-width: 700px)').matches;
    const pick = (v) => (mobile ? v.dataset.srcM : v.dataset.srcDesk);
    if (mobile && dayV.dataset.posterM) dayV.poster = dayV.dataset.posterM;

    // 取樣：把畫面最上緣（天空）縮成幾個像素，取右半邊平均色
    const cv = document.createElement('canvas');
    cv.width = 16; cv.height = 2;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    let canSample = true;
    const paint = (v) => {
      if (!canSample || !v.videoWidth) return;
      try {
        cx.drawImage(v, 0, 0, v.videoWidth, Math.max(2, v.videoHeight * 0.035), 0, 0, 16, 2);
        const d = cx.getImageData(8, 0, 8, 2).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
        const n = d.length / 4;
        r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
        hero.style.setProperty('--sky', `rgb(${r} ${g} ${b})`);
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        hero.classList.toggle('is-night', lum < 0.42);
      } catch (e) { canSample = false; }
    };

    let active = dayV;
    let userPaused = false;
    let visible = true;
    const loop = (v) => {
      const step = () => {
        if (v !== active || v.paused) return;
        paint(v);
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(step);
        else requestAnimationFrame(step);
      };
      step();
    };
    const setPressed = (paused) => {
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', paused ? '播放動畫' : '暫停動畫');
    };
    const play = (v) => v.play().then(() => { setPressed(false); loop(v); }).catch(() => setPressed(true));

    const startNight = () => {
      if (!nightV.src) { nightV.src = pick(nightV); nightV.preload = 'auto'; }
      active = nightV;
      // 夜晚影片真的開始播才換過去；還沒下載好就先停在白天最後一格（已經是夜景），不會出現空白
      const reveal = () => hero.classList.add('is-looping');
      if (nightV.readyState >= 3 && !nightV.paused) reveal();
      else nightV.addEventListener('playing', reveal, { once: true });
      if (!userPaused && visible) play(nightV);
    };
    dayV.addEventListener('timeupdate', () => {
      // 白天那段播到一半就先載夜晚循環，接的時候不會卡
      if (!nightV.src && dayV.currentTime > 3) { nightV.src = pick(nightV); nightV.preload = 'auto'; nightV.load(); }
    });
    dayV.addEventListener('ended', startNight);
    nightV.addEventListener('playing', () => loop(nightV));

    toggle.addEventListener('click', () => {
      if (!dayV.src) dayV.src = pick(dayV);
      if (active.paused) { userPaused = false; play(active); }
      else { userPaused = true; active.pause(); setPressed(true); }
    });

    // 畫面外就暫停，省電；回來再播（使用者自己按暫停的不動）
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (!dayV.src || userPaused) return;
      if (visible) play(active); else active.pause();
    }, { threshold: 0.05 }).observe(hero);

    if (reduce.matches || saveData) {
      // 減少動態／省流量：不自動播放，按鈕顯示「播放」
      setPressed(true);
      userPaused = true;
    } else {
      dayV.src = pick(dayV);
      dayV.preload = 'auto';
      play(dayV);
    }
    window.__hero = { dayV, nightV, get active() { return active; } };
  }

  // ── 2. 燈串 ──
  const lights = document.querySelector('.lights');
  if (lights) {
    const bulbs = Array.from(lights.querySelectorAll('.lights__bulbs circle'));
    const on = () => {
      if (reduce.matches) { lights.classList.add('is-on'); return; }
      bulbs.forEach((b, i) => { b.style.transitionDelay = `${i * 70}ms`; });
      lights.classList.add('is-on');
    };
    new IntersectionObserver((entries, io) => {
      if (entries.some((e) => e.isIntersecting)) { on(); io.disconnect(); }
    }, { rootMargin: '0px 0px -25% 0px' }).observe(lights);
  }

  // ── 3. 日期分頁（左右鍵也能切） ──
  const tabs = Array.from(document.querySelectorAll('.tab'));
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const sel = t === tab;
      t.setAttribute('aria-selected', String(sel));
      t.tabIndex = sel ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !sel;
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
        nav.scrollTo({ left: a.offsetLeft - 12, behavior: reduce.matches ? 'auto' : 'smooth' });
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });

  window.__site = { ready: true };
})();
