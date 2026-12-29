(() => {
  const pages = Array.from(document.querySelectorAll('.mag-page'));
  const total = pages.length;
  const magazine = document.getElementById('magazine');
  const prevBtn = document.getElementById('nav-prev');
  const nextBtn = document.getElementById('nav-next');
  const counter = document.getElementById('nav-counter');
  const select = document.getElementById('nav-select');
  const tocBtn = document.getElementById('go-toc');
  const spreadBtn = document.getElementById('toggle-spread');
  const printBtn = document.getElementById('btn-print');

  let current = 1;
  let spreadMode = false;

  const pad = (n) => String(n).padStart(2, '0');

  function canSpread() {
    return window.innerWidth >= 1100;
  }

  function visibleIndices(pageNum) {
    if (!spreadMode || !canSpread()) return [pageNum];
    if (pageNum === 1 || pageNum === total) return [pageNum];
    const left = pageNum % 2 === 0 ? pageNum : pageNum - 1;
    const right = Math.min(left + 1, total);
    return left === right ? [left] : [left, right];
  }

  function render(scrollTop = true) {
    const active = visibleIndices(current);
    const activeSet = new Set(active);
    magazine.classList.toggle('is-spread', spreadMode && canSpread() && active.length === 2);

    pages.forEach((el, idx) => {
      const p = idx + 1;
      const show = activeSet.has(p);
      el.classList.toggle('is-visible', show);
      el.classList.toggle('is-left', active.length === 2 && p === active[0]);
      el.classList.toggle('is-right', active.length === 2 && p === active[1]);
    });

    counter.textContent = active.length === 2
      ? pad(active[0]) + '–' + pad(active[1]) + ' / ' + pad(total)
      : pad(active[0]) + ' / ' + pad(total);

    if (select) select.value = String(active[0]);
    if (prevBtn) prevBtn.disabled = active[0] <= 1;
    if (nextBtn) nextBtn.disabled = active[active.length - 1] >= total;
    if (spreadBtn) spreadBtn.classList.toggle('is-active', spreadMode && canSpread());

    const hash = '#p-' + pad(active[0]);
    if (window.location.hash !== hash) {
      history.replaceState(null, '', hash);
    }

    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function goTo(pageNum) {
    const clamped = Math.max(1, Math.min(total, Number(pageNum) || 1));
    current = clamped;
    render(true);
  }

  function step(dir) {
    const active = visibleIndices(current);
    if (dir > 0) {
      const next = active[active.length - 1] + 1;
      if (next <= total) goTo(next);
    } else {
      const prev = active[0] - 1;
      if (prev >= 1) goTo(prev);
    }
  }

  if (prevBtn) prevBtn.addEventListener('click', () => step(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => step(1));
  if (select) select.addEventListener('change', (e) => goTo(e.target.value));
  if (tocBtn) tocBtn.addEventListener('click', () => goTo(3));
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  if (spreadBtn) {
    spreadBtn.addEventListener('click', () => {
      spreadMode = !spreadMode;
      render(false);
    });
  }

  document.querySelectorAll('[data-goto]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(link.getAttribute('data-goto'));
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      step(-1);
    }
  });

  let touchX = 0;
  let touchY = 0;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (!touchX) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    touchX = 0;
    touchY = 0;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      step(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  window.addEventListener('resize', () => render(false));

  window.addEventListener('hashchange', () => {
    const match = window.location.hash.match(/^#p-([0-9]+)$/);
    if (match) goTo(parseInt(match[1], 10));
  });

  const m = window.location.hash.match(/^#p-([0-9]+)$/);
  if (m) current = Math.max(1, Math.min(total, parseInt(m[1], 10)));
  render(false);
})();
