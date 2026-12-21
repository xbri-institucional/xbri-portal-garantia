/* =========================================================
   BLOG — Resultados da busca (GAR-BLG-05.01 a 05.03)
   Roda antes do main.js e do blog.js: monta os resultados a partir do índice das publicações (JSON dentro do
   conteúdo protegido), para o reveal, o parallax e o hover dos cards valerem como nas outras páginas.
   - Termo em ?q=. Sem termo, volta para a página inicial do blog.
   - Busca sem acento e sem diferença de maiúsculas, em título, assunto e palavras do texto de cada publicação.
     Termo de até 2 palavras: todas precisam aparecer; termo maior: pelo menos um terço. Título pesa mais na ordem.
   - Até 9 resultados: 6 em grade (2 linhas de 3) e 3 em lista; o resto entra de 6 em 6 em "Carregar mais".
   - Sem resultado: "Nenhum conteúdo encontrado." e o Explore por assunto.
   - O campo de busca volta vazio (o termo fica no título; título longo é cortado e mostra o termo inteiro na dica).
   ========================================================= */
(() => {
  const q = (new URLSearchParams(location.search).get('q') || '').trim().replace(/\s+/g, ' ');
  if (!q) { location.replace('../'); return; }

  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const STOP = new Set(['como', 'para', 'que', 'qual', 'quais', 'com', 'uma', 'umas', 'uns', 'das', 'dos', 'nas', 'nos', 'por', 'pelo', 'pela', 'sobre', 'mais', 'muito', 'quando', 'onde']);
  // palavras do termo com 3 letras ou mais, sem as de ligação; plural vira singular (pneus -> pneu)
  const words = [...new Set(norm(q).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP.has(w)).map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w)))];
  // até 2 palavras: todas precisam aparecer; mais que isso: pelo menos um terço delas
  const need = words.length <= 2 ? words.length : Math.ceil(words.length / 3);

  document.querySelectorAll('[data-search-term]').forEach((el) => { el.textContent = q; });
  const title = document.querySelector('[data-search-title]');
  if (title) title.title = `Resultados para “${q}”`;
  document.title = `XBRI | Blog · Resultados para “${q}”`;

  let index = [];
  try { index = JSON.parse(document.getElementById('search-index').textContent); } catch (e) { index = []; }

  const results = words.length ? index.map((p, order) => {
    const t = norm(p.t);
    const all = `${t} ${norm(p.c)} ${norm(p.k || '')}`;
    const hits = words.filter((w) => all.includes(w));
    if (!hits.length || hits.length < need) return null;
    const score = hits.reduce((n, w) => n + (t.includes(w) ? 2 : 1), 0);
    return { p, score, order };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.order - b.order).map((r) => r.p) : [];

  const grid = document.querySelector('[data-search-grid]');
  const listSec = document.querySelector('[data-search-list]');
  const empty = document.querySelector('[data-search-empty]');
  const topics = document.querySelector('[data-search-topics]');

  if (!results.length) {
    if (grid) grid.remove();
    if (listSec) listSec.remove();
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.remove();
  if (topics) topics.remove();

  const card = (p, layout, cls) => {
    const a = document.createElement('a');
    a.className = `post post--${layout} ${cls}`;
    a.href = p.h;
    a.innerHTML = '<figure class="post__media" data-parallax data-reveal><img class="post__img" alt="" loading="lazy" decoding="async"></figure>'
      + '<span class="post__text" data-reveal><span class="post__category"></span><span class="post__title"></span></span>';
    a.querySelector('.post__img').src = p.i;
    a.querySelector('.post__category').textContent = p.c;
    a.querySelector('.post__title').textContent = p.t;
    return a;
  };
  const row = (items) => {
    const r = document.createElement('div');
    r.className = 'see__cards';
    items.forEach((p) => r.appendChild(card(p, 'v', 'post--s')));
    return r;
  };

  // 6 em grade (linhas de 3)
  const first = results.slice(0, 6);
  for (let i = 0; i < first.length; i += 3) grid.appendChild(row(first.slice(i, i + 3)));

  // 3 em lista
  const listed = results.slice(6, 9);
  const list = listSec.querySelector('.latest__list');
  const actions = listSec.querySelector('.search__actions');
  if (!listed.length) { listSec.remove(); grid.classList.add('is-last'); return; }
  listed.forEach((p) => list.appendChild(card(p, 'h', 'post--l')));

  // o resto, de 6 em 6 (3 em grade e 3 em lista), escondido até "Carregar mais"
  const rest = results.slice(9);
  if (!rest.length) { actions.remove(); return; }
  const blocks = [];
  for (let i = 0; i < rest.length; i += 6) {
    const block = document.createElement('div');
    block.className = 'more';
    block.hidden = true;
    const part = rest.slice(i, i + 6);
    block.appendChild(row(part.slice(0, 3)));
    if (part.length > 3) {
      const hl = document.createElement('div');
      hl.className = 'latest__list more__list';
      part.slice(3).forEach((p) => hl.appendChild(card(p, 'h', 'post--l')));
      block.appendChild(hl);
    }
    block.querySelector('.see__cards').classList.add('more__row');
    listSec.insertBefore(block, actions);
    blocks.push(block);
  }
  const btn = actions.querySelector('[data-search-more]');
  btn.addEventListener('click', () => {
    const next = blocks.shift();
    if (next) next.hidden = false;
    if (!blocks.length) actions.remove();
    // o parallax e o scroll suave remedem as posições dos cards que acabaram de aparecer
    window.dispatchEvent(new Event('resize'));
  });
})();
