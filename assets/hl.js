// Tiny syntax highlighter for <pre class="sql">, <pre class="py"> and <pre class="yml"> blocks.
// Also exposed as window.HL.paint(text, lang) so the SQL lab can colour what the user types.
(() => {
  const KW = {
    sql: 'select|from|where|group by|order by|with recursive|with|as|left join|inner join|cross join|asof join|join|using|on|over|partition by|rows between|range between|unbounded preceding|unbounded following|preceding|following|current row|and|or|desc|asc|limit|insert into|insert or replace into|on conflict|do update set|do nothing|create or replace|create|replace|table|view|primary key|values|case|when|then|else|end|distinct|not|null|is|in|exists|between|like|ilike|having|union all|union|except|intersect|copy|to|explain analyze|explain|qualify|merge into|when matched|when not matched|matched|update|set|delete|drop|if exists|alter|add|column|describe|summarize|cast|interval|filter|window|exclude|returning|true|false|nulls first|nulls last|by|all|any',
    py: 'def|return|import|from|for|in|if|elif|else|try|except|finally|raise|with|as|lambda|None|True|False|while|not|and|or|class|yield|assert|pass|break|continue|global|is',
    yml: 'models|columns|tests|name|tabla|version|dominio|responsable|esquema|volumen|frescura',
  };
  const esc = (t) => t.replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const RE = {};
  function re(lang) {
    if (RE[lang]) return RE[lang];
    const kw = KW[lang].replace(/ /g, '\\s+');
    const comment = lang === 'sql' ? '--[^\\n]*' : '#[^\\n]*';
    const str = lang === 'py' ? `"""[\\s\\S]*?"""|'''[\\s\\S]*?'''|[rfb]?'[^'\\n]*'|[rfb]?"[^"\\n]*"` : `'[^'\\n]*'|"[^"\\n]*"`;
    RE[lang] = new RegExp(`(${comment})|(${str})|\\b(${kw})\\b|\\b([A-Za-z_][A-Za-z0-9_]*)(?=\\()|\\b(\\d[\\d_.]*)\\b`, lang === 'sql' ? 'gi' : 'g');
    return RE[lang];
  }
  function paint(text, lang) {
    if (!KW[lang]) return esc(text);
    // Strings may span lines (Python docstrings): close and reopen spans per line so the
    // result can still be split line by line by the deck's step highlighter.
    return esc(text).replace(re(lang), (m, c, s, k, f) => {
      const cls = c ? 'c' : s ? 's' : k ? 'k' : f ? 'f' : 'n';
      return m.split('\n').map((part) => `<span class="${cls}">${part}</span>`).join('\n');
    });
  }
  window.HL = { paint };
  const run = () => ['sql', 'py', 'yml'].forEach((l) => document.querySelectorAll(`pre.${l}:not([data-hl])`).forEach((el) => {
    el.dataset.src = el.textContent;
    el.innerHTML = paint(el.textContent, l);
    el.dataset.hl = '1';
  }));
  window.HL.run = run;
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run();
})();
