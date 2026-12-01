// Minimal slide deck engine shared by every week.
// Markup: <div id="stage" data-stations="A|B|C"> <section class="slide" data-st="0"> ... <x class="fr"> ... </section> </div>
// Keys: → / space next · ← previous · Home / End · F fullscreen. Each slide receives an "enter" event when shown.
(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  let cur = 0;

  // Session route (the thread of the class)
  const names = (stage.dataset.stations || '').split('|').filter(Boolean);
  const route = document.createElement('div');
  route.id = 'route';
  route.innerHTML = names.map((n, i) => `<div class="st"><span class="dot">${i + 1}</span>${n}</div>`).join('');
  stage.appendChild(route);

  // Controls and progress bar
  const bar = document.createElement('div'); bar.id = 'bar'; bar.innerHTML = '<i></i>';
  const ctl = document.createElement('div'); ctl.id = 'ctl';
  ctl.innerHTML = '<a href="../">← Semana</a><span id="cnt"></span><button id="bp" aria-label="Anterior">‹</button><button id="bn" aria-label="Siguiente">›</button><button id="bf" aria-label="Pantalla completa">⛶</button>';
  stage.append(bar, ctl);

  const frags = (s) => [...s.querySelectorAll('.fr')];

  function show(i, fromBack) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('back', k > i); });
    const s = slides[i];
    frags(s).forEach((f) => f.classList.toggle('on', !!fromBack));
    cur = i;
    const st = s.dataset.st;
    route.classList.toggle('hide', st === undefined || names.length === 0);
    route.classList.toggle('dark', s.classList.contains('dark') || s.classList.contains('break'));
    [...route.children].forEach((el, k) => { el.classList.toggle('done', k < +st); el.classList.toggle('now', k === +st); });
    bar.firstChild.style.width = `${((i + 1) / slides.length) * 100}%`;
    document.getElementById('cnt').textContent = `${i + 1} / ${slides.length}`;
    history.replaceState(null, '', `#${i + 1}`);
    s.dispatchEvent(new CustomEvent('enter'));
  }

  function next() {
    const pending = frags(slides[cur]).find((f) => !f.classList.contains('on'));
    if (pending) { pending.classList.add('on'); slides[cur].dispatchEvent(new CustomEvent('step', { detail: pending })); }
    else if (cur < slides.length - 1) show(cur + 1);
  }
  function prev() {
    const shown = frags(slides[cur]).filter((f) => f.classList.contains('on'));
    if (shown.length) shown[shown.length - 1].classList.remove('on');
    else if (cur > 0) show(cur - 1, true);
  }

  document.addEventListener('keydown', (e) => {
    const t = e.target, interactive = /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(t.tagName);
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { if (t.type !== 'range') { e.preventDefault(); next(); } }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { if (t.type !== 'range') { e.preventDefault(); prev(); } }
    else if (e.key === ' ' && !interactive) { e.preventDefault(); next(); }
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
    else if ((e.key === 'f' || e.key === 'F') && !interactive) toggleFs();
  });
  function toggleFs() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  document.getElementById('bn').onclick = next;
  document.getElementById('bp').onclick = prev;
  document.getElementById('bf').onclick = toggleFs;

  // Swipe on touch screens
  let x0 = null;
  stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
  });

  // Scale the fixed-size stage to the window
  function fit() {
    const k = Math.min(innerWidth / 1280, innerHeight / 720);
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  window.Deck = { next, prev, show, get index() { return cur; } };
  show((parseInt(location.hash.slice(1), 10) || 1) - 1);
})();
