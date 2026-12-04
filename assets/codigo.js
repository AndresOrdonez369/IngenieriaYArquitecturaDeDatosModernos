// "Código comentado" pages: read and present a notebook without running it.
//   J / K  next / previous code cell      + / −  font size      S  hide outputs
//   T  only code                           C  copy current cell   ?  help
// Preferences (font size, outputs, only code) are remembered in this browser.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;
  const cells = $$('.cell.code');
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('nb.' + k)) ?? d; } catch { return d; } },
                  set: (k, v) => { try { localStorage.setItem('nb.' + k, JSON.stringify(v)); } catch {} } };

  // ---- font size (for projecting) ----
  const SIZES = [14, 15, 16, 18, 20, 23, 26, 30];
  let size = store.get('size', 2);
  const applySize = () => { body.style.setProperty('--nbfs', SIZES[size] + 'px'); body.classList.toggle('nbbig', size >= 4); store.set('size', size); };

  // ---- toggles ----
  const toggles = { outputs: 'nb-hide-out', onlycode: 'nb-only-code' };
  const labels = { outputs: ['Ocultar salidas', 'Mostrar salidas'], onlycode: ['Solo código', 'Ver todo'] };
  function setToggle(name, on) {
    body.classList.toggle(toggles[name], on);
    const b = $(`[data-act="${name}"]`);
    if (b) { b.setAttribute('aria-pressed', on); b.textContent = labels[name][on ? 1 : 0]; }
    store.set(name, on);
  }

  // ---- current cell ----
  let cur = -1;
  function go(i) {
    if (!cells.length) return;
    cur = Math.max(0, Math.min(cells.length - 1, i));
    cells.forEach((c, k) => c.classList.toggle('cur', k === cur));
    const c = cells[cur];
    c.focus({ preventScroll: true });
    const r = c.getBoundingClientRect();
    const top = window.scrollY + r.top - (r.height < innerHeight * 0.7 ? (innerHeight - r.height) / 2 : 120);
    window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + c.id);
  }
  // the cell nearest the middle of the screen (so J/K continue from where you scrolled)
  function nearest() {
    let best = 0, bd = Infinity;
    cells.forEach((c, k) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.top + Math.min(r.height, innerHeight) / 2 - innerHeight / 2); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  // keep going from the current cell; once the reader scrolls by hand, start again from what is on screen
  let free = true;
  const step = (d) => { const i = cur >= 0 && !free ? cur + d : nearest(); free = false; go(i); };
  addEventListener('wheel', () => { free = true; }, { passive: true });
  addEventListener('touchmove', () => { free = true; }, { passive: true });
  addEventListener('keydown', (e) => { if (/^(Page|Arrow(Up|Down)|Home|End| )/.test(e.key)) free = true; });

  function copy(text, btn) {
    navigator.clipboard?.writeText(text).then(() => {
      const t = btn.textContent; btn.textContent = '✓ Copiado';
      setTimeout(() => { btn.textContent = t; }, 1400);
    });
  }
  const cellText = (c) => $('pre', c).textContent.replace(/\n$/, '');

  // ---- help ----
  const help = $('#nbhelp');
  const toggleHelp = (on = help.hidden) => { help.hidden = !on; };
  help?.addEventListener('click', (e) => { if (e.target === help) toggleHelp(false); });

  // ---- wire buttons ----
  const acts = {
    prev: () => step(-1), next: () => step(1),
    smaller: () => { size = Math.max(0, size - 1); applySize(); },
    bigger: () => { size = Math.min(SIZES.length - 1, size + 1); applySize(); },
    outputs: () => setToggle('outputs', !body.classList.contains(toggles.outputs)),
    onlycode: () => setToggle('onlycode', !body.classList.contains(toggles.onlycode)),
    help: () => toggleHelp(),
  };
  $$('[data-act]').forEach((b) => b.addEventListener('click', () => acts[b.dataset.act]()));
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(cellText(b.closest('.cell')), b)));
  cells.forEach((c, k) => c.addEventListener('click', (e) => {
    const l = e.target.closest('.l');
    if (l && !getSelection().toString()) l.classList.toggle('mark');   // click a line to highlight it
    cur = k; free = false; cells.forEach((x, j) => x.classList.toggle('cur', j === k));
  }));
  // copy buttons for code shown inside the explanations
  $$('.cell.md .codebox').forEach((box) => {
    const b = document.createElement('button');
    b.className = 'copybtn'; b.textContent = 'Copiar';
    b.onclick = () => copy($('pre', box).textContent, b);
    box.append(b);
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
    const k = e.key;
    if (k === 'Escape') { toggleHelp(false); return; }
    const map = { j: 'next', J: 'next', k: 'prev', K: 'prev', '+': 'bigger', '=': 'bigger', '-': 'smaller', '_': 'smaller',
                  s: 'outputs', S: 'outputs', t: 'onlycode', T: 'onlycode', '?': 'help', h: 'help', H: 'help' };
    if (map[k]) { e.preventDefault(); acts[map[k]](); }
    else if ((k === 'c' || k === 'C') && cells[cur]) copy(cellText(cells[cur]), $('[data-copy]', cells[cur]));
  });

  // ---- table of contents: highlight the section on screen ----
  const links = $$('.nbtoc a');
  const heads = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  if ('IntersectionObserver' in window && heads.length) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-15% 0px -70% 0px' });
    heads.forEach((h) => io.observe(h));
  }

  applySize();
  setToggle('outputs', store.get('outputs', false));
  setToggle('onlycode', store.get('onlycode', false));
  const m = location.hash.match(/^#celda-(\d+)$/);
  if (m) requestAnimationFrame(() => { free = false; go(+m[1] - 1); });
})();
