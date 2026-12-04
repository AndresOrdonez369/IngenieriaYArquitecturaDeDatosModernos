// Renders a week's SQL lab page from window.LAB (defined in laboratorio/ejemplos.js).
(() => {
  const L = window.LAB;
  const root = document.getElementById('lab');
  if (!L || !root) return;
  const esc = (t) => String(t).replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));

  // Data dictionary
  const dict = `<div class="scroll-x"><table><tr><th>Tabla</th><th>Filas</th><th>Qué contiene</th><th>Columnas</th></tr>${
    L.tablas.map((t) => `<tr><td><code>${esc(t.nombre)}</code></td><td class="num">${esc(t.filas)}</td><td>${esc(t.desc)}</td><td class="small"><code>${esc(t.cols)}</code></td></tr>`).join('')
  }</table></div>`;

  // Index of examples
  let n = 0;
  const idx = L.grupos.map((g) => `<div><h3>${esc(g.titulo)}</h3><ol start="${n + 1}">${
    g.ejemplos.map((e) => { n++; return `<li><a href="#${e.id}">${esc(e.titulo)}</a></li>`; }).join('')
  }</ol></div>`).join('');

  n = 0;
  const groups = L.grupos.map((g) => `<section><div class="wrap"><p class="kicker">${esc(g.titulo)}</p>${
    g.ejemplos.map((e) => `<div class="lab-slot" id="${e.id}" data-n="${++n}"></div>`).join('')
  }</div></section>`).join('');

  root.innerHTML = `
    <section><div class="wrap">
      <div class="grid g2">
        <div><p class="kicker">Los datos</p><h2>Tiendas Killa, en tu navegador</h2>
          <p>Las mismas tablas de los notebooks, en versión pequeña y con números fijos: todos ven exactamente lo mismo. Se cargan la primera vez que pulsas <b>Ejecutar</b> (tarda unos segundos) y viven solo en esta pestaña: puedes crear, borrar y romper lo que quieras.</p></div>
        <div class="card"><h3>Cómo se usa</h3><ul>
          <li>Edita el SQL directamente en el recuadro oscuro.</li>
          <li><kbd>Ctrl</kbd> + <kbd>Enter</kbd> o <b>▶ Ejecutar</b> para correrlo.</li>
          <li><b>↺</b> devuelve el ejemplo original. <b>Copiar</b> lo lleva a tu notebook.</li>
          <li>Si escribes varias sentencias separadas por <code>;</code>, se ven los resultados de la última.</li>
        </ul></div>
      </div>
      ${dict}
    </div></section>
    <section><div class="wrap"><p class="kicker">Los ejemplos</p><div class="grid g2 lab-idx">${idx}</div></div></section>
    ${groups}
    <section><div class="wrap"><p class="kicker">Hoja libre</p><h2>Tu propia consulta</h2><div class="lab-slot" id="libre"></div></div></section>`;

  L.grupos.flatMap((g) => g.ejemplos).forEach((e) => {
    const slot = document.getElementById(e.id);
    SQLLab.mount(slot, { ...e, titulo: `${slot.dataset.n}. ${e.titulo}` });
  });
  SQLLab.mount(document.getElementById('libre'), {
    titulo: 'Hoja libre',
    sql: '-- Escribe aquí tu consulta. Las tablas están descritas arriba.\nSELECT *\nFROM pedidos\nLIMIT 10;',
  });
})();
