// Slide deck engine shared by every week.
// Markup: <div id="stage" data-stations="A|B|C"> <section class="slide" data-st="0"> ... <x class="fr"> ... </section> </div>
// Each slide receives an "enter" event when shown and a "step" event when a fragment appears.
//
// Keys:  → / space next · ← previous · Home / End · F fullscreen · O overview · P presenter view
//        B black screen · L laser pointer · Q live SQL (if the week has a lab) · ? help
// Speaker notes: <aside class="notes"> inside a slide, or window.DECK_NOTES = [{t, n}, …] in slide order.
// Code: <pre class="sql" data-steps="1-3|4|5-7"> highlights those lines one step at a time.
//       <pre class="sql" data-lab="example-id"> adds a button that runs that lab example live.
(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  const params = new URLSearchParams(location.search);
  const PRESENTER = params.has('presenter');
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel(`deck:${location.pathname}`) : null;
  let cur = 0, remote = false;
  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const textOf = (el) => { // a <br> inside a title counts as a space
    if (!el) return '';
    const c = el.cloneNode(true);
    c.querySelectorAll('br').forEach((b) => b.replaceWith(' '));
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const titleOf = (s) => textOf(s.querySelector('h1, h2')) || textOf(s.querySelector('.kicker'));

  // ---- Session route (the thread of the class) --------------------------------------------
  const names = (stage.dataset.stations || '').split('|').filter(Boolean);
  const route = $('<div id="route"></div>');
  route.innerHTML = names.map((n, i) => `<div class="st"><span class="dot">${i + 1}</span>${n}</div>`).join('');
  stage.appendChild(route);

  // ---- Controls and progress bar -----------------------------------------------------------
  const hasLab = !!(window.LAB && window.SQLLab);
  const bar = $('<div id="bar"><i></i></div>');
  const ctl = $(`<div id="ctl">
    <a href="../index.html">← Semana</a><span id="cnt"></span>
    <button id="bo" title="Vista general (O)" aria-label="Vista general">▦</button>
    ${hasLab ? '<button id="bq" title="SQL en vivo (Q)" aria-label="SQL en vivo">SQL</button>' : ''}
    ${PRESENTER ? '' : '<button id="bnt" title="Notas del docente (N). Con P se abren en otra ventana." aria-label="Notas del docente">Notas</button>'}
    <button id="bh" title="Atajos de teclado (?)" aria-label="Ayuda">?</button>
    <button id="bp" aria-label="Anterior">‹</button><button id="bn" aria-label="Siguiente">›</button>
    <button id="bf" title="Pantalla completa (F)" aria-label="Pantalla completa">⛶</button></div>`);
  const laser = $('<div id="laser"></div>');
  const black = $('<div id="black"></div>');
  stage.append(bar, ctl, laser, black);

  // ---- Code blocks: copy button, line steps, "run live" -------------------------------------
  function prepCode() {
    stage.querySelectorAll('pre.sql, pre.py, pre.yml').forEach((pre) => {
      if (pre.dataset.prep || !pre.textContent.trim()) return;
      pre.dataset.prep = '1';
      const src = pre.dataset.src || pre.textContent;
      if (pre.dataset.steps) {
        pre.innerHTML = pre.innerHTML.split('\n').map((l, k) => `<span class="ln" data-l="${k + 1}">${l || ' '}</span>`).join('\n');
        pre.classList.add('stepped');
        // One hidden fragment per step, right after the block, so arrows walk through the code.
        let after = pre;
        pre.dataset.steps.split('|').forEach((rng, k) => {
          const m = $(`<i class="fr step-mark" data-k="${k}"></i>`);
          m.stepFor = pre; m.lines = rng.split(',').flatMap((r) => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, j) => a + j); });
          after.after(m); after = m;
        });
      }
      const tools = $('<span class="codetools"></span>');
      const cp = $('<button class="codebtn" title="Copiar el código">Copiar</button>');
      cp.onclick = (e) => { e.stopPropagation(); navigator.clipboard?.writeText(src).then(() => { cp.textContent = '✓'; setTimeout(() => { cp.textContent = 'Copiar'; }, 1200); }); };
      tools.append(cp);
      if (pre.dataset.lab && hasLab) {
        const run = $('<button class="codebtn run" title="Ejecutar en vivo (Q)">▶ En vivo</button>');
        run.onclick = (e) => { e.stopPropagation(); openLab(pre.dataset.lab); };
        tools.append(run);
      }
      pre.classList.add('has-tools');
      pre.append(tools);
    });
  }
  // Teaching blocks: FAQ answers open one by one with the arrows; "Si ya lo sabías" opens with A.
  function prepTeach() {
    stage.querySelectorAll('details.faq').forEach((d) => {
      const m = $('<i class="fr step-mark"></i>');
      m.opens = d; d.after(m);
      d.addEventListener('toggle', () => { if (d.open) d.closest('.slide').querySelectorAll('details.faq').forEach((x) => { if (x !== d) x.open = false; }); });
    });
  }
  const togglePlus = () => { const d = slides[cur].querySelector('details.plus'); if (d) d.open = !d.open; };
  function syncSteps(s) {
    const fm = [...s.querySelectorAll('.step-mark')].filter((m) => m.opens);
    if (fm.length) { const on = fm.filter((m) => m.classList.contains('on')); fm.forEach((m) => { m.opens.open = m === on[on.length - 1]; }); }
    s.querySelectorAll('pre.stepped').forEach((pre) => {
      const marks = [...s.querySelectorAll('.step-mark')].filter((m) => m.stepFor === pre && m.classList.contains('on'));
      const lines = marks.length ? marks[marks.length - 1].lines : null;
      pre.classList.toggle('focus', !!lines);
      pre.querySelectorAll('.ln').forEach((ln) => ln.classList.toggle('hi', !!lines && lines.includes(+ln.dataset.l)));
      const cap = pre.id && s.querySelector(`[data-steps-for="${pre.id}"]`);
      if (cap) [...cap.children].forEach((li, k) => { li.classList.toggle('hi', k === marks.length - 1); li.classList.toggle('dim', !!lines && k !== marks.length - 1); });
    });
  }

  const frags = (s) => [...s.querySelectorAll('.fr')];
  const shownCount = () => frags(slides[cur]).filter((f) => f.classList.contains('on')).length;

  // ---- Navigation --------------------------------------------------------------------------
  function show(i, fromBack) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('back', k > i); });
    const s = slides[i];
    stage.querySelectorAll('details.plus[open]').forEach((d) => { d.open = false; });
    frags(s).forEach((f) => f.classList.toggle('on', !!fromBack));
    cur = i;
    const st = s.dataset.st;
    route.classList.toggle('hide', st === undefined || names.length === 0);
    route.classList.toggle('dark', s.classList.contains('dark') || s.classList.contains('break'));
    [...route.children].forEach((el, k) => { el.classList.toggle('done', k < +st); el.classList.toggle('now', k === +st); });
    bar.firstChild.style.width = `${((i + 1) / slides.length) * 100}%`;
    document.getElementById('cnt').textContent = `${i + 1} / ${slides.length}`;
    history.replaceState(null, '', `${location.search}#${i + 1}`);
    s.dispatchEvent(new CustomEvent('enter'));
    syncSteps(s);
    changed();
  }
  function next() {
    const pending = frags(slides[cur]).find((f) => !f.classList.contains('on'));
    if (pending) {
      pending.classList.add('on');
      slides[cur].dispatchEvent(new CustomEvent('step', { detail: pending }));
      syncSteps(slides[cur]); changed();
    } else if (cur < slides.length - 1) show(cur + 1);
  }
  function prev() {
    const shown = frags(slides[cur]).filter((f) => f.classList.contains('on'));
    if (shown.length) { shown[shown.length - 1].classList.remove('on'); syncSteps(slides[cur]); changed(); }
    else if (cur > 0) show(cur - 1, true);
  }
  // Go to slide i with exactly f fragments visible (used by the presenter sync).
  // It sets the fragments directly (never moves to another slide) and does not broadcast back:
  // an echo arriving late would pull the other window to an older position.
  function goTo(i, f) {
    remote = true;
    if (i !== cur) show(i);
    const s = slides[cur];
    frags(s).forEach((x, k) => {
      if (k < f && !x.classList.contains('on')) { x.classList.add('on'); s.dispatchEvent(new CustomEvent('step', { detail: x })); }
      else if (k >= f) x.classList.remove('on');
    });
    syncSteps(s);
    if (PRESENTER) updatePresenter(); else updateNotes();
    remote = false;
  }
  function changed() {
    if (!remote && chan) chan.postMessage({ i: cur, f: shownCount() });
    if (PRESENTER) updatePresenter(); else updateNotes();
  }
  chan && (chan.onmessage = (e) => { if (e.data && typeof e.data.i === 'number') goTo(e.data.i, e.data.f); });

  // ---- Overlays: overview, help ------------------------------------------------------------
  const overlay = $('<div id="overlay" hidden></div>');
  document.body.appendChild(overlay);
  function openOverview() {
    overlay.innerHTML = `<div class="ov-box"><div class="ov-head"><b>Vista general</b><span>Clic para saltar · Esc para cerrar</span></div><div class="ov-grid">${
      slides.map((s, k) => `<button class="ov-card${k === cur ? ' now' : ''}${s.classList.contains('break') || s.classList.contains('dark') ? ' dk' : ''}" data-k="${k}">
        <span class="ov-n">${k + 1}</span>${s.dataset.st !== undefined && names[s.dataset.st] ? `<span class="ov-st">${names[s.dataset.st]}</span>` : ''}
        <span class="ov-t">${titleOf(s) || '·'}</span></button>`).join('')
    }</div></div>`;
    overlay.hidden = false;
    overlay.querySelectorAll('.ov-card').forEach((b) => { b.onclick = () => { closeOverlay(); show(+b.dataset.k); }; });
    overlay.querySelector('.now')?.scrollIntoView({ block: 'center' });
  }
  function openHelp() {
    const keys = [['→ · Espacio', 'Siguiente paso o diapositiva'], ['←', 'Paso anterior'], ['Inicio · Fin', 'Primera · última'],
      ['O', 'Vista general de todas las diapositivas'], ['N', 'Notas del docente de esta diapositiva, aquí mismo (si compartes esta ventana, la clase también las ve)'],
      ['P', 'Notas del docente en otra ventana, con cronómetro y siguiente: compartes la de las slides y lees la otra'],
      ['A', 'Abrir «Si ya lo sabías»: el dato extra de la diapositiva, cuando lo tiene'], ['F', 'Pantalla completa'], ['B', 'Pantalla en negro (para hablar sin distraer)'], ['L', 'Puntero láser'],
      ...(hasLab ? [['Q', 'SQL en vivo: ejecuta los ejemplos de la semana sin salir de las slides']] : []), ['Esc', 'Cerrar paneles']];
    overlay.innerHTML = `<div class="ov-box help"><div class="ov-head"><b>Atajos de teclado</b><span>Esc para cerrar</span></div>
      <table>${keys.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</table>
      <p class="small muted">Las diapositivas con widgets también responden a clics. El número de la diapositiva queda en la dirección: puedes compartir un enlace directo.</p></div>`;
    overlay.hidden = false;
  }
  function closeOverlay() { overlay.hidden = true; overlay.innerHTML = ''; }
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeOverlay(); });

  // ---- Live SQL drawer ---------------------------------------------------------------------
  let drawer = null;
  function openLab(id) {
    if (!hasLab) return;
    const all = window.LAB.grupos.flatMap((g) => g.ejemplos.map((e) => ({ ...e, grupo: g.titulo })));
    if (!drawer) {
      drawer = $(`<div id="drawer"><div class="dr-head"><b>SQL en vivo</b>
        <select aria-label="Ejemplo">${window.LAB.grupos.map((g) => `<optgroup label="${g.titulo}">${g.ejemplos.map((e) => `<option value="${e.id}">${e.titulo}</option>`).join('')}</optgroup>`).join('')}</select>
        <a href="../laboratorio/index.html" target="_blank" rel="noopener" title="Abrir el laboratorio completo">↗</a>
        <button class="dr-x" aria-label="Cerrar">✕</button></div><div class="dr-body"></div></div>`);
      stage.appendChild(drawer);
      const sel = drawer.querySelector('select');
      sel.onchange = () => mountLab(all.find((e) => e.id === sel.value));
      drawer.querySelector('.dr-x').onclick = closeLab;
      ['keydown', 'wheel', 'touchstart', 'touchend'].forEach((ev) => drawer.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
      window.SQLLab.warm();
    }
    const ej = all.find((e) => e.id === id) || all.find((e) => e.id === drawer.querySelector('select').value) || all[0];
    drawer.querySelector('select').value = ej.id;
    mountLab(ej);
    drawer.classList.add('open');
  }
  function mountLab(ej) {
    const body = drawer.querySelector('.dr-body');
    body.innerHTML = '<div></div>';
    window.SQLLab.mount(body.firstChild, { sql: ej.sql, nota: ej.nota });
    setTimeout(() => body.querySelector('textarea')?.focus({ preventScroll: true }), 50);
  }
  // Focusing something inside the off-canvas drawer must never scroll the stage sideways.
  stage.addEventListener('scroll', () => { if (stage.scrollLeft || stage.scrollTop) stage.scrollTo(0, 0); });
  function closeLab() { drawer?.classList.remove('open'); stage.focus?.(); }
  const labOpen = () => drawer?.classList.contains('open');

  // ---- Keyboard ----------------------------------------------------------------------------
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable;
    if (e.key === 'Escape') { if (!overlay.hidden) closeOverlay(); else if (labOpen()) closeLab(); else if (notesOpen()) toggleNotes(); else stage.classList.remove('lasering'); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!overlay.hidden) return;
    const k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); next(); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); prev(); }
    else if (k === ' ' && !/^(BUTTON|A)$/.test(t.tagName)) { e.preventDefault(); next(); }
    else if (k === 'Home') show(0);
    else if (k === 'End') show(slides.length - 1);
    else if (k === 'f' || k === 'F') toggleFs();
    else if (k === 'o' || k === 'O') openOverview();
    else if (k === 'p' || k === 'P') openPresenter();
    else if ((k === 'n' || k === 'N') && !PRESENTER) toggleNotes();
    else if (k === 'b' || k === 'B' || k === '.') stage.classList.toggle('blacked');
    else if (k === 'l' || k === 'L') stage.classList.toggle('lasering');
    else if ((k === 'q' || k === 'Q') && hasLab) (labOpen() ? closeLab() : openLab());
    else if (k === 'a' || k === 'A') togglePlus();
    else if (k === '?' || k === 'h' || k === 'H') openHelp();
  });
  function toggleFs() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  document.getElementById('bn').onclick = next;
  document.getElementById('bp').onclick = prev;
  document.getElementById('bf').onclick = toggleFs;
  document.getElementById('bo').onclick = openOverview;
  document.getElementById('bh').onclick = openHelp;
  document.getElementById('bq')?.addEventListener('click', () => (labOpen() ? closeLab() : openLab()));
  black.onclick = () => stage.classList.remove('blacked');

  // Laser pointer follows the mouse inside the (scaled) stage
  stage.addEventListener('mousemove', (e) => {
    if (!stage.classList.contains('lasering')) return;
    const r = stage.getBoundingClientRect(), k = r.width / 1280;
    laser.style.transform = `translate(${(e.clientX - r.left) / k}px, ${(e.clientY - r.top) / k}px)`;
  });

  // Swipe on touch screens
  let x0 = null;
  stage.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
  });

  // ---- Presenter view ----------------------------------------------------------------------
  function openPresenter() {
    const url = `${location.pathname}?presenter#${cur + 1}`;
    window.open(url, `presenter:${location.pathname}`, 'width=1280,height=800');
  }
  const notesFor = (k) => {
    const aside = slides[k].querySelector('aside.notes');
    if (aside) return aside.innerHTML;
    const n = (window.DECK_NOTES || [])[k];
    if (!n) return '';
    // d: the idea in plain words («Dilo así») · n: the step-by-step script
    return (n.d ? `<div class="say"><span>Dilo así</span>${n.d}</div><span class="say-lbl">Paso a paso</span>` : '') + n.n;
  };
  // ---- Teacher notes in this same window (key N or the «Notas» button) ----------------------
  const npanel = $(`<aside id="npanel" hidden>
    <div class="np-head"><b>Notas del docente</b><span id="np-n"></span><button id="np-x" title="Cerrar (N o Esc)" aria-label="Cerrar las notas">✕</button></div>
    <p id="np-title"></p><div id="np-body"></div>
    <p class="np-foot"><kbd>N</kbd> cierra · <kbd>P</kbd> las abre en otra ventana, para que la clase no las vea</p></aside>`);
  const notesOpen = () => !npanel.hidden;
  function updateNotes() {
    if (npanel.hidden) return;
    document.getElementById('np-n').textContent = `${cur + 1} / ${slides.length}`;
    document.getElementById('np-title').textContent = titleOf(slides[cur]);
    document.getElementById('np-body').innerHTML = notesFor(cur) || '<p>Sin notas para esta diapositiva.</p>';
    document.getElementById('np-body').scrollTop = 0;
  }
  function toggleNotes() {
    npanel.hidden = !npanel.hidden;
    document.getElementById('bnt')?.classList.toggle('on', !npanel.hidden);
    updateNotes();
    fit();
  }
  if (!PRESENTER) {
    document.body.appendChild(npanel);
    document.getElementById('np-x').onclick = toggleNotes;
    document.getElementById('bnt').onclick = toggleNotes;
    // One-time reminder when the deck opens, so the keys do not have to be remembered.
    const tip = $('<div id="ntip"><kbd>N</kbd> notas del docente · <kbd>P</kbd> notas en otra ventana · <kbd>?</kbd> todos los atajos</div>');
    document.body.appendChild(tip);
    setTimeout(() => tip.classList.add('out'), 7000);
    setTimeout(() => tip.remove(), 8000);
  }
  let pres = null, t0 = null;
  if (PRESENTER) {
    document.body.classList.add('presenter');
    document.title = `Presentador · ${document.title}`;
    pres = $(`<aside id="pres">
      <div class="pr-top"><div><span class="pr-lbl">Tiempo de clase</span><b id="pr-timer">00:00</b></div>
        <div><span class="pr-lbl">Hora</span><b id="pr-clock">--:--</b></div>
        <button id="pr-reset" title="Reiniciar el cronómetro">↺</button></div>
      <div class="pr-now"><span class="pr-lbl">Ahora · <span id="pr-n"></span></span><b id="pr-title"></b><span id="pr-st"></span></div>
      <div class="pr-notes"><span class="pr-lbl">Notas</span><div id="pr-notes"></div></div>
      <div class="pr-next"><span class="pr-lbl">Siguiente</span><b id="pr-next"></b><span id="pr-frag"></span></div>
      <p class="pr-help">Esta ventana y la proyectada avanzan juntas. Usa las flechas aquí; proyecta la otra.</p>
    </aside>`);
    document.body.appendChild(pres);
    document.getElementById('pr-reset').onclick = () => { t0 = Date.now(); };
    setInterval(() => {
      const d = new Date();
      document.getElementById('pr-clock').textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      if (t0) { const s = Math.floor((Date.now() - t0) / 1000); document.getElementById('pr-timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
    }, 500);
  }
  function updatePresenter() {
    if (!pres) return;
    if (!t0 && (cur > 0 || shownCount() > 0)) t0 = Date.now();
    const s = slides[cur], total = frags(s).length, shown = shownCount();
    document.getElementById('pr-n').textContent = `${cur + 1} de ${slides.length}`;
    document.getElementById('pr-title').textContent = titleOf(s);
    document.getElementById('pr-st').textContent = s.dataset.st !== undefined && names[s.dataset.st] ? `Estación ${+s.dataset.st + 1}: ${names[s.dataset.st]}` : '';
    document.getElementById('pr-notes').innerHTML = notesFor(cur) || '<span class="muted">Sin notas para esta diapositiva.</span>';
    document.getElementById('pr-next').textContent = shown < total ? 'Sigue en esta misma diapositiva' : (slides[cur + 1] ? titleOf(slides[cur + 1]) : 'Fin de la presentación');
    document.getElementById('pr-frag').textContent = total ? `Pasos mostrados: ${shown} de ${total}` : '';
  }

  // ---- Scale the fixed-size stage to the window --------------------------------------------
  function fit() {
    // With the notes panel open the slide shrinks into the free space: the notes never cover it.
    const side = !PRESENTER && notesOpen() ? npanel.offsetWidth : 0;
    const w = PRESENTER ? innerWidth * 0.64 : innerWidth - side;
    const k = Math.min((w - (PRESENTER ? 32 : 0)) / 1280, (innerHeight - (PRESENTER ? 32 : 0)) / 720);
    stage.style.left = PRESENTER || side ? `${w / 2}px` : '50%';
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  }
  addEventListener('resize', fit); fit();

  window.HL?.run(); // colour the code first: prepCode splits the coloured HTML into lines
  prepCode();
  prepTeach();
  // Anything with data-go="slide-id" jumps to that slide (the branches of the topic mind maps).
  document.addEventListener('click', (e) => {
    const g = e.target.closest && e.target.closest('[data-go]');
    const i = g ? slides.indexOf(document.getElementById(g.dataset.go)) : -1;
    if (i >= 0) show(i);
  });
  window.Deck = { next, prev, show, goTo, openLab, get index() { return cur; } };
  show((parseInt(location.hash.slice(1), 10) || 1) - 1);
})();
