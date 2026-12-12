/* =========================================================
   XBRI · Políticas — sumário "Nesta página" (desktop)
   - o item da seção em leitura fica ativo (vermelho): a última seção cujo título já passou
     do topo da tela, na mesma altura em que o sumário fica preso (30)
   - clicar num item rola até a seção e já o deixa ativo
   ========================================================= */
(() => {
  'use strict';
  const X = window.XBRI;
  if (!X) return;
  const links = [...document.querySelectorAll('[data-doc-link]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (!links.length || links.length !== sections.length) return;

  const OFFSET = 30; // px do Figma: altura em que o sumário fica preso
  let current = -1;
  let locked = false; // depois do clique, o item clicado fica ativo até a próxima rolagem do usuário

  const setActive = (i) => {
    if (i === current) return;
    current = i;
    links.forEach((a, k) => {
      a.classList.toggle('is-active', k === i);
      if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  };

  const update = () => {
    if (locked) return;
    const line = OFFSET * X.unit + 1;
    let i = -1;
    sections.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) i = k; });
    // no fim da página as últimas seções não chegam ao topo: vale a última que já está na tela
    const doc = document.documentElement;
    if (X.scrollY() >= doc.scrollHeight - window.innerHeight - 2) {
      sections.forEach((s, k) => { if (s.getBoundingClientRect().top < window.innerHeight * 0.6) i = Math.max(i, k); });
    }
    setActive(i);
  };
  const unlock = () => { if (locked) { locked = false; update(); } };
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

  links.forEach((a, k) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const target = sections[k];
      setActive(k);
      locked = true;
      if (X.lenis) {
        X.lenis.scrollTo(target, { offset: -OFFSET * X.unit, duration: 1.2 });
      } else {
        target.scrollIntoView({ behavior: X.reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
      try { history.replaceState(null, '', a.getAttribute('href')); } catch (err) { /* sem histórico */ }
    });
  });

  X.onScroll(update);
  X.onResize(update);
  X.onReady(update);
  update();
})();
