// Tiny syntax highlighter for <pre class="sql">, <pre class="py"> and <pre class="yml"> blocks.
(() => {
  const KW = {
    sql: 'select|from|where|group by|order by|with|as|join|using|on|over|partition by|rows between|unbounded preceding|preceding|current row|and|or|desc|asc|limit|insert into|on conflict|do update set|create|replace|table|primary key|values|case|when|then|end|distinct|not|null|is|in|having|union all|copy|to|explain|qualify|merge into|matched|update|set',
    py: 'def|return|import|from|for|in|if|else|try|except|raise|with|as|lambda|None|True|False|while|not|and|or',
    yml: 'models|columns|tests|name',
  };
  const esc = (t) => t.replace(/[&<>]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  function paint(el, lang) {
    const kw = KW[lang].replace(/ /g, '\\s+');
    const comment = lang === 'sql' ? '--[^\\n]*' : '#[^\\n]*';
    const re = new RegExp(`(${comment})|('[^'\\n]*'|"[^"\\n]*")|\\b(${kw})\\b|\\b([A-Za-z_]+)(?=\\()|\\b(\\d[\\d_.]*)\\b`, lang === 'sql' ? 'gi' : 'g');
    el.innerHTML = esc(el.textContent).replace(re, (m, c, s, k, f) =>
      `<span class="${c ? 'c' : s ? 's' : k ? 'k' : f ? 'f' : 'n'}">${m}</span>`);
  }
  const run = () => ['sql', 'py', 'yml'].forEach((l) => document.querySelectorAll(`pre.${l}`).forEach((el) => paint(el, l)));
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run();
})();
