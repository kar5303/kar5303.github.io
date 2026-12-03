{
  /* 目前頁面在選單上標示 */
  let here = (location.pathname.split('/').pop() || 'index.html'); if (/^index-/.test(here)) here = 'index.html';
  document.querySelectorAll('.nav a').forEach(a => {
    if (a.getAttribute('href') === here) a.classList.add('on');
  });

  /* 回到頂部 */
  const topBtn = document.getElementById('back-to-top');
  if (topBtn) {
    const onScroll = () => topBtn.classList.toggle('show', window.scrollY > 300);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* 進場淡入 */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* PDF 預覽視窗 */
  const modal = document.getElementById('pdf-modal');
  if (modal) {
    const frame = modal.querySelector('iframe');
    const title = modal.querySelector('.modal-bar b');
    const ext = modal.querySelector('.ext');
    const close = () => { modal.classList.remove('open'); frame.src = ''; document.body.style.overflow = ''; };
    document.querySelectorAll('[data-pdf]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault();
      frame.src = b.dataset.pdf;
      ext.href = b.dataset.pdf;
      title.textContent = b.dataset.title || '';
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    }));
    modal.querySelector('.close').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }


  /* 手機版獲獎紀錄：展開／收合 */
  document.querySelectorAll('.more[aria-controls]').forEach(b => {
    const list = document.getElementById(b.getAttribute('aria-controls'));
    const label = b.textContent;
    b.addEventListener('click', () => {
      const open = list.classList.toggle('open');
      b.setAttribute('aria-expanded', open);
      b.textContent = open ? '收合 ▴' : label;
    });
  });

  /* 圖片放大檢視（獎狀、成績單） */
  const lb = document.getElementById('lightbox');
  if (lb) {
    const im = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    const navs = lb.querySelectorAll('.lb-nav');
    let items = [], i = 0, opener = null;
    const show = n => {
      i = (n + items.length) % items.length;
      im.src = items[i].dataset.full; im.alt = items[i].dataset.cap;
      cap.textContent = items[i].dataset.cap + (items.length > 1 ? `（${i + 1} / ${items.length}）` : '');
      const a = document.createElement('a'); a.href = items[i].dataset.full; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '開啟原圖'; a.className = 'lb-open'; cap.append(' ', a);
    };
    const close = () => { lb.classList.remove('open'); document.body.style.overflow = ''; if (opener) opener.focus(); };
    document.querySelectorAll('[data-full]').forEach(b => b.addEventListener('click', () => {
      items = [...document.querySelectorAll(`[data-full][data-group="${b.dataset.group}"]`)];
      opener = b; navs.forEach(x => x.hidden = items.length < 2);
      show(items.indexOf(b)); lb.classList.add('open'); document.body.style.overflow = 'hidden';
    }));
    lb.querySelector('.prev').addEventListener('click', () => show(i - 1));
    lb.querySelector('.next').addEventListener('click', () => show(i + 1));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.addEventListener('click', e => { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
    document.addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (items.length > 1 && e.key === 'ArrowLeft') show(i - 1);
      else if (items.length > 1 && e.key === 'ArrowRight') show(i + 1);
    });
  }

  /* 深色區塊背景：單色三角網格，緩慢起伏 */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('canvas.mesh').forEach(cv => {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, base = [], cols = 0, visible = true, raf = 0;
    const build = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cell = W < 700 ? 34 : 44;
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
      base = []; cols = Math.ceil(W / cell) + 3;
      for (let j = -1; j * cell * .87 < H + cell; j++)
        for (let i = -1; i < cols - 1; i++)
          base.push([i * cell + (j & 1 ? cell / 2 : 0) + rnd() * cell * .4, j * cell * .87 + rnd() * cell * .35, rnd() * 6.28]);
    };
    const draw = t => {
      ctx.clearRect(0, 0, W, H);
      const p = base.map(([x, y, ph]) => [x + Math.sin(t * .0004 + ph) * 3, y + Math.cos(t * .00033 + ph) * 3]);
      ctx.beginPath();
      const rows = p.length / cols;
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = p[j * cols + i], b = p[j * cols + i + 1];
          const c = p[(j + 1) * cols + i], d = p[(j + 1) * cols + i + 1];
          ctx.moveTo(...a); ctx.lineTo(...b);
          ctx.moveTo(...a); ctx.lineTo(...c);
          if (j & 1) { ctx.moveTo(...a); ctx.lineTo(...d); } else { ctx.moveTo(...b); ctx.lineTo(...c); }
        }
      }
      ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = .8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      for (let k = 0; k < p.length; k += 3) ctx.fillRect(p[k][0] - 1, p[k][1] - 1, 2, 2);
      /* 中央柔光讓 Logo 清楚，四周漸暗收邊 */
      const R = Math.max(W, H) * .62;
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R);
      g.addColorStop(0, 'rgba(19,20,22,.92)'); g.addColorStop(.32, 'rgba(19,20,22,.55)');
      g.addColorStop(.62, 'rgba(19,20,22,.05)'); g.addColorStop(1, 'rgba(19,20,22,.7)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    };
    const loop = t => { draw(t); if (visible && !reduce) raf = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(() => { build(); draw(performance.now()); });
    ro.observe(cv);
    const vis = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting; cancelAnimationFrame(raf);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    });
    vis.observe(cv);
  });
}
