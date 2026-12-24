/* =========================================================
   XBRI · Banners cruzados de Responsabilidade Social (rso-banner.css)
   Carregado pelas páginas unicef/ e mcdia-feliz/ depois de main.js (que já quebrou os
   [data-split] em letras) e do script da página (que faz o parallax das [data-parallax]).
   Entradas iguais às do banner da Página Inicial de Responsabilidade Social:
   - a chamada sobe e aparece quando chega à tela;
   - quando o banner já mostra boa parte na tela, a frase entra letra a letra e o logo e o
     crédito aparecem (classe .is-in no banner, .is-split-in na frase).
   Com movimento reduzido as transições do CSS ficam instantâneas.
   ========================================================= */
(() => {
  'use strict';

  const sections = [...document.querySelectorAll('.rso-cross')];
  if (!sections.length || !('IntersectionObserver' in window)) {
    sections.forEach((s) => s.querySelectorAll('[data-rso-cross-label], [data-rso-watch], [data-rso-title]').forEach((el) => el.classList.add('is-in', 'is-split-in')));
    return;
  }

  // chamada: entra um pouco antes do banner
  const labelIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      labelIO.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  // banner: mesma regra do banner da Responsabilidade Social (25% acima da base da tela)
  const bannerIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const title = e.target.querySelector('[data-rso-title]');
      if (title) title.classList.add('is-split-in');
      e.target.classList.add('is-in');
      bannerIO.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -25% 0px' });

  // o banner inteiro é o link para a página da parceria; nome do link para leitores de tela (24/12)
  const LABELS = { 'rso-banner--unicef': 'Conheça o apoio da XBRI ao UNICEF', 'rso-banner--mcdia': 'Conheça o apoio da XBRI ao McDia Feliz' };
  sections.forEach((s) => s.querySelectorAll('a.rso-banner').forEach((a) => {
    const k = Object.keys(LABELS).find((c) => a.classList.contains(c));
    if (k) a.setAttribute('aria-label', LABELS[k]);
  }));

  sections.forEach((s) => {
    s.querySelectorAll('[data-rso-cross-label]').forEach((el) => labelIO.observe(el));
    s.querySelectorAll('[data-rso-watch]').forEach((el) => bannerIO.observe(el));
  });
})();
