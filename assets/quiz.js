// Kahoot-style quiz shared by every week.
// Page provides: window.QUIZ = { semana: 1, pre: [...], final: [...] }
// Question: { q, o: [4 options], a: correct index, ex: [explanation for each option], idea?: n }
// URL: ?pre or ?final · add &proyector for the teacher mode (no score, "show answer" button).
(() => {
  const params = new URLSearchParams(location.search);
  const mode = params.has('final') ? 'final' : 'pre';
  const projector = params.has('proyector');
  const { semana } = window.QUIZ, qs = window.QUIZ[mode];
  const root = document.getElementById('quiz');
  const T = 30, READ = 3, COLORS = ['a', 'b', 'c', 'd'], SHAPES = ['▲', '◆', '●', '■'];
  const store = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } },
  };
  const key = (m) => `datosmodernos-s${semana}-${m}`;
  const label = mode === 'pre' ? 'Pre-quiz' : 'Quiz final';
  let name = '', i = 0, score = 0, streak = 0, right = 0, timer = null, left = T, locked = true, hits = [], ord = [0, 1, 2, 3];

  const h = (html) => { root.innerHTML = html; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));

  function intro() {
    h(`<div class="qcard qintro">
      <p class="kicker">Semana ${semana} · ${label}${projector ? ' · modo proyector' : ''}</p>
      <h1>${mode === 'pre' ? '¿De dónde partes?' : '¿Cuánto avanzaste?'}</h1>
      <p class="lead">${mode === 'pre'
        ? `${qs.length} preguntas. No es nota: es tu punto de partida. Responde lo que creas, sin buscar.`
        : `${qs.length} preguntas. Las cinco ideas clave vuelven con otra forma: compara con tu pre-quiz.`}</p>
      <ul class="qrules"><li>3 segundos para leer, ${T} para responder.</li><li>Hasta 1 000 puntos por pregunta según la rapidez, y 100 más por racha.</li><li>Después de cada respuesta verás por qué es correcta y por qué las otras no.</li><li>Teclas 1 a 4 para responder, Enter para seguir.</li></ul>
      ${projector ? '' : '<label class="qname">Tu nombre<input id="nm" maxlength="30" autocomplete="name" placeholder="Nombre y apellido"></label>'}
      <div class="btns"><button class="btn teal" id="go">Empezar</button>
      <a class="btn alt" href="?${mode}${projector ? '' : '&proyector'}">${projector ? 'Modo estudiante' : 'Modo proyector (docente)'}</a></div>
    </div>`);
    const nm = document.getElementById('nm');
    if (nm) { nm.value = (store.get('datosmodernos-nombre') || ''); nm.focus(); }
    document.getElementById('go').onclick = () => {
      if (nm) { name = nm.value.trim(); if (!name) { nm.focus(); nm.classList.add('bad'); return; } store.set('datosmodernos-nombre', name); }
      i = 0; score = 0; streak = 0; right = 0; hits = []; ask();
    };
  }

  function ask() {
    const q = qs[i]; locked = true; left = T;
    ord = [0, 1, 2, 3].map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);   // shuffle options
    h(`<div class="qtop"><span>${label} · ${i + 1} de ${qs.length}</span>${projector ? '' : `<span class="qscore">${score.toLocaleString('es')} pts${streak > 1 ? ` · racha ${streak}` : ''}</span>`}</div>
      <div class="qbar"><i id="tb"></i></div>
      <div class="qcard"><h2 class="qq">${q.q}</h2></div>
      <div class="qopts wait" id="opts">${ord.map((k, pos) => `<button class="qo ${COLORS[pos]}" data-k="${k}"><span class="sh">${SHAPES[pos]}</span><span>${q.o[k]}</span><kbd>${pos + 1}</kbd></button>`).join('')}</div>
      <div id="after"></div>`);
    document.querySelectorAll('.qo').forEach((b) => { b.onclick = () => answer(+b.dataset.k); });
    const tb = document.getElementById('tb');
    let read = READ; tb.style.width = '100%';
    clearInterval(timer);
    timer = setInterval(() => {
      if (read > 0) { read -= 0.1; if (read <= 0) { locked = false; document.getElementById('opts').classList.remove('wait'); } return; }
      left -= 0.1; tb.style.width = `${Math.max(0, (left / T) * 100)}%`;
      if (left <= 0) { projector ? clearInterval(timer) : answer(-1); }
    }, 100);
    if (projector) document.getElementById('after').innerHTML = '<div class="btns"><button class="btn" id="rev">Mostrar respuesta</button></div>', document.getElementById('rev').onclick = () => answer(-2);
  }

  function answer(k) {
    if (locked && k !== -2) return;
    locked = true; clearInterval(timer);
    const q = qs[i], ok = k === q.a;
    let gained = 0;
    if (!projector) {
      if (ok) { streak++; right++; gained = Math.round(1000 * (0.5 + 0.5 * Math.max(0, left) / T)) + (streak > 1 ? 100 : 0); score += gained; } else streak = 0;
      hits.push(ok ? 1 : 0);
    }
    document.querySelectorAll('.qo').forEach((b) => {
      const n = +b.dataset.k; b.disabled = true;
      b.classList.add(n === q.a ? 'ok' : 'no'); if (n === k) b.classList.add('pick');
    });
    const head = projector ? 'La respuesta' : ok ? `Correcto · +${gained}` : k === -1 ? 'Se acabó el tiempo' : 'No esta vez';
    document.getElementById('after').innerHTML = `<div class="qcard qex ${projector || ok ? 'good' : 'bad'}">
      <h3>${head}</h3>
      <ul>${ord.map((n, pos) => `<li class="${n === q.a ? 'r' : ''}"><b>${SHAPES[pos]} ${esc(q.o[n].replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>'))}</b><br>${q.ex[n]}</li>`).join('')}</ul>
      <div class="btns"><button class="btn teal" id="nx">${i < qs.length - 1 ? 'Siguiente' : 'Ver resultado'} ↵</button></div></div>`;
    document.getElementById('nx').onclick = next;
    document.getElementById('nx').focus();
  }

  function next() { if (i < qs.length - 1) { i++; ask(); scrollTo(0, 0); } else finish(); }

  function finish() {
    if (projector) return h(`<div class="qcard qintro"><h1>Fin del ${label.toLowerCase()}</h1><div class="btns"><a class="btn" href="../index.html">Volver a la semana</a><button class="btn alt" onclick="location.reload()">Repetir</button></div></div>`);
    const ini = name.normalize('NFD').replace(/[^A-Za-z ]/g, '').split(/\s+/).map((w) => w[0] || '').join('').toUpperCase().slice(0, 3) || 'X';
    const sum = (score * 7 + right * 13 + semana * 31 + (mode === 'pre' ? 3 : 5)) % 97;
    const code = `S${semana}-${mode === 'pre' ? 'PRE' : 'FIN'}-${ini}-${right}de${qs.length}-${score}-${String(sum).padStart(2, '0')}`;
    store.set(key(mode), { right, total: qs.length, score });
    const pre = mode === 'final' ? store.get(key('pre')) : null;
    const pct = Math.round((100 * right) / qs.length);
    h(`<div class="qcard qintro">
      <p class="kicker">Semana ${semana} · ${label} · ${esc(name)}</p>
      <h1>${right} de ${qs.length}</h1>
      <p class="lead">${score.toLocaleString('es')} puntos · ${pct} % de aciertos</p>
      ${pre ? `<div class="note gold"><p><b>Tu avance.</b> Pre-quiz: ${pre.right} de ${pre.total} (${Math.round((100 * pre.right) / pre.total)} %) → Quiz final: ${right} de ${qs.length} (${pct} %).</p></div>` : ''}
      ${mode === 'pre' ? '<p>Este número no es una nota. Guárdalo: al final de la clase lo comparas.</p>' : ''}
      <p><b>Tu código de resultado.</b> Cópialo y pégalo en el chat de la clase:</p>
      <div class="qcode"><code id="cd">${code}</code><button class="btn" id="cp">Copiar</button></div>
      <div class="btns"><a class="btn alt" href="../index.html">Volver a la semana</a><button class="btn alt" onclick="location.reload()">Intentar otra vez</button></div>
    </div>`);
    document.getElementById('cp').onclick = async (e) => {
      try { await navigator.clipboard.writeText(code); e.target.textContent = 'Copiado'; } catch (err) { getSelection().selectAllChildren(document.getElementById('cd')); }
    };
  }

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') document.getElementById('go')?.click(); return; }
    if (['1', '2', '3', '4'].includes(e.key) && !locked && !projector) answer(ord[+e.key - 1]);
  });
  intro();
})();
