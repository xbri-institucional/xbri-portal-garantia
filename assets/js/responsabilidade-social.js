/* =========================================================
   XBRI · Responsabilidade Social — página inicial (GAR-RSO-01.01_Inicio)
   Depende de main.js (window.XBRI: escala, Lenis, easings, quadro a quadro).
   - abertura com o título letra a letra (mesma do blog); rótulo e logos sobem em seguida
   - banner UNICEF: já chega em tela cheia, como o do McDia Feliz (sem o crescimento desde 28/12/2026),
     e prende no topo da tela
   - banner McDia Feliz: a UNICEF continua presa e o McDia Feliz sobe por cima
     dela (empilhamento). A foto da UNICEF sobe devagar por baixo (parallax de saída do blog, 18%) e a
     do McDia Feliz anda no parallax das imagens do blog e da UNICEF
   - nomes dos banners entram letra a letra quando o banner chega à tela
   Com movimento reduzido (ou sem JS) os banners ficam parados, como no Figma.
   Cada módulo lê as medidas (read) e depois escreve os estilos (write), quadro a quadro.
   ========================================================= */
(() => {
  'use strict';

  const X = window.XBRI;
  if (!X) return;

  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const vw = () => root.clientWidth;
  const vh = () => window.innerHeight;
  const u = () => X.unit;

  const modules = [];

  /* ---------------- abertura ---------------- */
  X.onReady(() => {
    document.querySelectorAll('[data-intro]').forEach((el) => el.classList.add('is-split-in'));
  });

  /* =========================================================
     NOMES DOS BANNERS: entram letra a letra (como os títulos do destaque do blog)
     quando o banner já mostra boa parte na tela
     ========================================================= */
  (() => {
    const groups = [...document.querySelectorAll('[data-rso-title]')];
    if (!groups.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const g = groups.find((x) => x.closest('[data-rso-watch]') === e.target);
        if (g) g.classList.add('is-split-in');
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -25% 0px' });
    groups.forEach((g) => { const w = g.closest('[data-rso-watch]'); if (w) io.observe(w); });
  })();

  /* =========================================================
     UNICEF EM TELA CHEIA + McDIA FELIZ EMPILHA (28/12/2026: sem o crescimento)
     O banner da UNICEF já chega em tela cheia, na largura da tela como o do McDia Feliz, e sobe com a
     página até o topo; ali fica preso e o McDia Feliz sobe por cima dele. Quando o McDia cobre a tela,
     o rodapé vem logo atrás e o palco solta.
     Montagem: o palco tem a altura do banner do McDia Feliz (794 no desktop, 720 no mobile) e prende no
     topo; a camada da UNICEF tem a altura da tela e, quando a tela é mais alta que o McDia, o espaço
     depois do palco completa a diferença, para o McDia começar na base da tela e terminar cobrindo a camada inteira.
     Parallax da foto: anda um pouco mais devagar que o banner na chegada (10%) e sobe devagar enquanto o
     McDia Feliz cobre (18%), como antes.
     ========================================================= */
  (() => {
    const sec = document.querySelector('[data-rso]');
    if (!sec || X.reduceMotion) return;
    const stage = sec.querySelector('[data-rso-stage]');
    const layer = sec.querySelector('[data-rso-layer]');
    const media = sec.querySelector('[data-rso-media]');
    const ui = sec.querySelector('[data-rso-ui]');
    const spacer = sec.querySelector('[data-rso-spacer]');
    const next = sec.querySelector('.rso-banner--mcdia');
    if (!stage || !layer || !media || !ui || !spacer || !next) return;
    sec.classList.add('is-motion');

    const APPROACH = 0.1; // parallax da foto na chegada
    const RELEASE = 0.18; // parallax da foto enquanto o McDia Feliz sobe
    const m = { H: 0, L: 0, S: 0 };
    let tr = 0;
    let visible = true;
    let last = '';

    modules.push({
      measure() {
        m.H = vh();
        m.S = next.offsetHeight; // altura do banner do McDia Feliz
        m.L = m.H; // tela cheia (altura da tela, mesmo quando o McDia Feliz é mais alto que ela)
        stage.style.height = `${m.S}px`;
        layer.style.height = `${m.L}px`;
        ui.style.height = `${m.L}px`;
        spacer.style.height = `${Math.max(0, m.L - m.S)}px`;
        last = '';
      },
      read() {
        const r = sec.getBoundingClientRect();
        tr = r.top;
        visible = r.bottom > 0 && r.top < m.H;
      },
      write() {
        if (!visible) return;
        const y = tr > 0 ? -Math.min(tr, m.H) * APPROACH : tr * RELEASE;
        const key = y.toFixed(1);
        if (key === last) return;
        last = key;
        media.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      },
    });
  })();

  /* =========================================================
     PARALLAX DAS IMAGENS (mesma regra do blog e da página UNICEF)
     deslocamento = A × altura × (2p − 1), p de 0 (entra por baixo) a 1 (sai por cima)
     ========================================================= */
  (() => {
    if (X.reduceMotion) return;
    const items = [...document.querySelectorAll('[data-parallax]')].map((el) => {
      const img = el.querySelector('img');
      return img ? { el, img, A: parseFloat(el.dataset.parallax) || 0, pt: 0, pb: 0, top: 0, h: 0 } : null;
    }).filter(Boolean);
    if (!items.length) return;
    modules.push({
      measure() {
        items.forEach((it) => {
          const cs = getComputedStyle(it.img);
          it.pt = parseFloat(cs.getPropertyValue('--pt')) || 0;
          it.pb = parseFloat(cs.getPropertyValue('--pb')) || 0;
          it.img.style.transformOrigin = `50% ${(((it.pt + 0.5) / (1 + it.pt + it.pb)) * 100).toFixed(3)}%`;
        });
      },
      read() {
        items.forEach((it) => { const r = it.el.getBoundingClientRect(); it.top = r.top; it.h = r.height; });
      },
      write() {
        const H = vh();
        items.forEach((it) => {
          if (it.top > H + 40 || it.top + it.h < -40 || !it.h) return;
          const A = it.A || (it.h / u() < 300 ? 0.12 : 0.2);
          const p = clamp((H - it.top) / (H + it.h));
          const ty = A * it.h * (2 * p - 1);
          const e = it.h < H ? (A * (H - it.h)) / (H + it.h) : 0;
          const s = Math.max(1, (e + 0.5) / (it.pt + 0.5), (e + 0.5) / (it.pb + 0.5));
          it.img.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        });
      },
    });
  })();

  /* ---------------- ciclo ---------------- */
  function measureAll() { modules.forEach((mod) => mod.measure && mod.measure()); }
  const tick = () => {
    modules.forEach((mod) => mod.read && mod.read());
    modules.forEach((mod) => mod.write && mod.write());
  };
  measureAll();
  X.onFrame(tick);
  let rz = 0;
  X.onResize(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { measureAll(); if (X.lenis && X.lenis.resize) X.lenis.resize(); }); });
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(measureAll);
  window.addEventListener('load', measureAll);
})();
