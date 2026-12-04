// SQL lab: real DuckDB running inside the browser (WebAssembly), no installation needed.
// Loads a small, deterministic copy of the Tiendas Killa data the first time someone presses "Ejecutar".
//   SQLLab.mount(el, {titulo, sql, nota})  → editable block with a Run button and a result table
//   SQLLab.run(sql)                         → {cols, rows, ms} (runs every statement, returns the last result)
// Week pages add their own tables through window.LAB.setup and their examples through window.LAB.ejemplos.
(() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.32.0/+esm';

  // Same shape as the notebooks (clientes, productos, pedidos), smaller: 2 000 clients, 60 000 orders.
  // hash() makes it deterministic: everyone in the class sees exactly the same numbers.
  const KILLA = `
CREATE TABLE clientes AS
SELECT i AS cliente_id,
       ['Quito','Quito','Quito','Guayaquil','Guayaquil','Guayaquil','Cuenca','Manta','Loja','Ambato'][1 + (hash(i * 31) % 10)::INTEGER] AS ciudad,
       DATE '2023-01-01' + (hash(i * 37) % 365)::INTEGER AS fecha_registro
FROM range(1, 2001) t(i);
CREATE TABLE productos AS
SELECT i AS producto_id,
       ['Abarrotes','Bebidas','Limpieza','Cuidado personal','Hogar','Mascotas'][((i - 1) // 10 + 1)::INTEGER] AS categoria,
       categoria || ' ' || lpad(((i - 1) % 10 + 1)::VARCHAR, 2, '0') AS producto,
       round(0.8 + (hash(i * 41) % 2420)::DOUBLE / 100, 2) AS precio
FROM range(1, 61) t(i);
CREATE TABLE pedidos AS
WITH u AS (
  SELECT i,
         (hash(i * 3)  % 1000003)::DOUBLE / 1000003 AS u_cli,
         (hash(i * 5)  % 1000003)::DOUBLE / 1000003 AS u_pro,
         (hash(i * 7)  % 1000003)::DOUBLE / 1000003 AS u_dia,
         (hash(i * 11) % 1000003)::DOUBLE / 1000003 AS u_dic,
         (hash(i * 13) % 1000003)::DOUBLE / 1000003 AS u_can,
         (hash(i * 17) % 5)::INTEGER + 1 AS cantidad,
         (hash(i * 19) % 46800)::INTEGER + 28800 AS segundos,
         (hash(i * 23) % 31)::INTEGER + 1 AS dia_dic
  FROM range(1, 60001) t(i)
), d AS (
  SELECT i AS pedido_id,
         1 + floor(pow(u_cli, 2.2) * 2000)::INTEGER AS cliente_id,
         1 + floor(pow(u_pro, 1.8) * 60)::INTEGER AS producto_id,
         CASE WHEN u_dic < 0.12 THEN make_date(2024 + floor(u_dia * 2)::INTEGER, 12, dia_dic)
              ELSE DATE '2024-01-01' + floor(pow(u_dia, 0.8) * 731)::INTEGER END::TIMESTAMP
           + to_seconds(segundos) AS fecha,
         CASE WHEN u_can < 0.55 THEN 'tienda' WHEN u_can < 0.85 THEN 'app' ELSE 'web' END AS canal,
         cantidad
  FROM u
)
SELECT d.pedido_id, d.cliente_id, d.producto_id, d.fecha, d.canal, d.cantidad,
       round(p.precio * d.cantidad, 2) AS total
FROM d JOIN productos p USING (producto_id)
ORDER BY d.pedido_id;`;

  // Split a script into statements on ';' at the end of a line (enough for teaching examples).
  const split = (s) => s.split(/;\s*(?:\n|$)/).map((x) => x.trim()).filter((x) => x && !/^(--[^\n]*\n?)+$/.test(x + '\n'));

  let ready = null, status = () => {};
  async function boot() {
    status('Cargando DuckDB en el navegador…');
    const duckdb = await import(CDN);
    const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
    const wurl = URL.createObjectURL(new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }));
    const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), new Worker(wurl));
    await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
    URL.revokeObjectURL(wurl);
    const conn = await db.connect();
    status('Creando los datos de Tiendas Killa…');
    for (const s of split(KILLA)) await conn.query(s);
    for (const s of split(window.LAB?.setup || '')) await conn.query(s);
    status('');
    return conn;
  }
  const conn = () => (ready ??= boot().catch((e) => { ready = null; throw e; }));

  // ---- Arrow values → readable text -------------------------------------------------------
  const pad = (n) => String(n).padStart(2, '0');
  function dec128(words, scale) { // DECIMAL arrives as four little-endian 32-bit words
    let v = 0n;
    for (let k = 3; k >= 0; k--) v = (v << 32n) | BigInt(words[k] >>> 0);
    if (v >= 1n << 127n) v -= 1n << 128n;
    const neg = v < 0n, s = (neg ? -v : v).toString().padStart(scale + 1, '0');
    return (neg ? '-' : '') + (scale ? `${s.slice(0, -scale)}.${s.slice(-scale)}` : s);
  }
  const nf = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 4 });
  const plain = new Intl.NumberFormat('es-EC', { useGrouping: false, maximumFractionDigits: 4 });
  function fmt(v, type, name = '') {
    if (v === null || v === undefined) return '<span class="lab-null">NULL</span>';
    const id = type?.typeId;
    if (id === 7 && v.length !== undefined) return dec128(v, type.scale);
    if (id === 10 && typeof v === 'bigint') v = Number(v) / [0.001, 1, 1000, 1e6][type.unit ?? 2];
    if ((id === 8 || id === 10) && typeof v === 'number') {
      const d = new Date(v);
      const day = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
      return id === 8 ? day : `${day} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
    }
    const f = /(^|_)(id|anio|year)(_|$)/i.test(name) ? plain : nf;   // keys and years without thousands separator
    if (typeof v === 'bigint') return f.format(v);
    if (typeof v === 'number') return Number.isInteger(v) ? f.format(v) : f.format(Math.round(v * 10000) / 10000);
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'object') return esc(JSON.stringify(v, (k, x) => (typeof x === 'bigint' ? Number(x) : x)));
    return esc(String(v));
  }
  const esc = (t) => t.replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));

  async function run(sql) {
    const c = await conn();
    const t0 = performance.now();
    let res = null;
    for (const s of split(sql)) res = await c.query(s);
    const ms = performance.now() - t0;
    if (!res) return { cols: [], rows: [], ms };
    const fields = res.schema.fields;
    const rows = [];
    const n = Math.min(res.numRows, 500);
    for (let r = 0; r < n; r++) {
      const row = res.get(r);
      rows.push(fields.map((f) => fmt(row[f.name], f.type, f.name)));
    }
    return { cols: fields.map((f) => f.name), rows, total: res.numRows, ms, num: fields.map((f) => [2, 3, 7].includes(f.type.typeId)) };
  }

  function table(r, max = 200) {
    if (!r.cols.length) return `<p class="lab-ok">Listo · sin filas que mostrar (${r.ms.toFixed(0)} ms)</p>`;
    const head = r.cols.map((c, k) => `<th class="${r.num[k] ? 'num' : ''}">${esc(c)}</th>`).join('');
    const body = r.rows.slice(0, max).map((row) => `<tr>${row.map((v, k) => `<td class="${r.num[k] ? 'num' : ''}">${v}</td>`).join('')}</tr>`).join('');
    const more = r.total > Math.min(max, r.rows.length) ? ` · se muestran ${Math.min(max, r.rows.length)}` : '';
    return `<div class="lab-meta">${nf.format(r.total)} ${r.total === 1 ? 'fila' : 'filas'}${more} · ${r.ms.toFixed(0)} ms</div><div class="lab-tbl"><table><tr>${head}</tr>${body}</table></div>`;
  }

  // ---- Editable block: a highlighted <pre> under a transparent <textarea> ------------------
  function mount(el, ej) {
    el.classList.add('lab');
    el.innerHTML = `
      <div class="lab-head">
        ${ej.titulo ? `<b class="lab-t">${esc(ej.titulo)}</b>` : ''}
        <span class="lab-sp"></span>
        <button class="lab-b lab-copy" title="Copiar el SQL">Copiar</button>
        <button class="lab-b lab-reset" title="Volver al SQL original">↺</button>
        <button class="lab-b lab-run" title="Ejecutar (Ctrl + Enter)">▶ Ejecutar</button>
      </div>
      <div class="lab-ed"><pre class="lab-hl" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="SQL editable"></textarea></div>
      ${ej.nota ? `<p class="lab-nota">${ej.nota}</p>` : ''}
      <div class="lab-out" aria-live="polite"></div>`;
    const ta = el.querySelector('textarea'), hl = el.querySelector('.lab-hl'), out = el.querySelector('.lab-out');
    const paint = () => {
      hl.innerHTML = (window.HL ? window.HL.paint(ta.value, 'sql') : esc(ta.value)) + '\n';
    };
    ta.value = ej.sql.trim();
    ta.addEventListener('input', paint);
    ta.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); go(); }
      else if (e.key === 'Tab') { e.preventDefault(); document.execCommand('insertText', false, '  '); }
      e.stopPropagation(); // keep slide shortcuts away while typing
    });
    async function go() {
      const b = el.querySelector('.lab-run');
      b.disabled = true; b.textContent = '… ejecutando';
      status = (m) => { if (m) out.innerHTML = `<p class="lab-wait">${m}</p>`; };
      try { out.innerHTML = table(await run(ta.value)); }
      catch (e) { out.innerHTML = `<p class="lab-err"><b>Error</b> ${esc(String(e.message || e))}</p>`; }
      finally { b.disabled = false; b.textContent = '▶ Ejecutar'; }
    }
    el.querySelector('.lab-run').onclick = go;
    el.querySelector('.lab-reset').onclick = () => { ta.value = ej.sql.trim(); paint(); out.innerHTML = ''; };
    el.querySelector('.lab-copy').onclick = (e) => copy(ta.value, e.currentTarget);
    requestAnimationFrame(paint);
    el.labRun = go;
    return el;
  }

  function copy(text, btn) {
    navigator.clipboard?.writeText(text).then(() => {
      const t = btn.textContent; btn.textContent = '✓ Copiado';
      setTimeout(() => { btn.textContent = t; }, 1400);
    });
  }

  window.SQLLab = { run, mount, copy, warm: () => conn().catch(() => {}) };
})();
