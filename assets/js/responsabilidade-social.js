/* =========================================================
   XBRI · Responsabilidade Social — página inicial (GAR-RSO-01.01_Inicio)
   Depende de main.js (window.XBRI: escala, Lenis, easings, quadro a quadro).
   - abertura com o título letra a letra (mesma do blog); rótulo e logos sobem em seguida
   - banner UNICEF: mesma técnica e mesmas curvas do destaque do blog. Nasce no quadro do destaque
     (1460 × 670 no desktop, 330 × 550 no mobile), prende no meio da tela e o recorte cresce até a
     tela inteira; segura um instante
   - banner McDia Feliz: em vez de soltar, a UNICEF continua presa e o McDia Feliz sobe por cima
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
     UNICEF CRESCE + McDIA FELIZ EMPILHA
     1. aproximação: o quadro sobe com a página e a foto anda um pouco mais devagar dentro dele;
     2. com o quadro no meio da tela, o palco prende e o recorte cresce até a tela inteira (curva suave);
        o nome e o crédito acompanham o recorte; na horizontal o nome não sai do lugar (no mobile ele
        sai dos 30 do quadro e chega aos 30 da tela);
     3. a tela inteira segura um instante (como no blog);
     4. o McDia Feliz sobe por cima da UNICEF, que segue presa com a foto subindo devagar;
        quando o McDia cobre a tela, o rodapé vem logo atrás e o palco solta.
     Medidas e percurso iguais aos do destaque do blog (GROW, HOLD, APPROACH, RELEASE e cubicInOut).
     ========================================================= */
  (() => {
    const sec = document.querySelector('[data-rso]');
    if (!sec || X.reduceMotion) return;
    const frame = sec.querySelector('[data-rso-frame]');
    const stage = sec.querySelector('[data-rso-stage]');
    const layer = sec.querySelector('[data-rso-layer]');
    const media = sec.querySelector('[data-rso-media]');
    const ui = sec.querySelector('[data-rso-ui]');
    const title = ui.querySelector('.rso-banner__text') || ui.querySelector('.rso-banner__title'); // bloco do rótulo + frase (Figma 23/12)
    const credit = ui.querySelector('.rso-banner__credit');
    const spacer = sec.querySelector('[data-rso-spacer]');
    if (!frame || !stage || !layer || !media || !ui || !spacer) return;
    sec.classList.add('is-motion');

    const GROW = 0.85; // rolagem do crescimento (fração da altura da tela)
    const HOLD = 0.3; // rolagem com a tela inteira parada antes do McDia Feliz subir
    const APPROACH = 0.1; // parallax da foto na aproximação
    const RELEASE = 0.18; // parallax da foto enquanto o McDia Feliz sobe
    const curve = X.ease.cubicInOut;
    const m = { T: 0, H: 0, W: 0, bx: 0, bw: 0, bh: 0, G: 1, D: 0, tl: 140, tlMin: 0, cr: 140, cl: 30, cb: 54 };
    let tr = 0;
    let visible = true;
    let last = '';

    modules.push({
      measure() {
        m.H = vh();
        m.W = vw();
        m.bx = frame.offsetLeft;
        m.bw = frame.offsetWidth;
        m.bh = frame.offsetHeight;
        m.T = Math.max(0, (m.H - m.bh) / 2);
        m.G = GROW * m.H;
        m.D = m.G + HOLD * m.H;
        const gx = parseFloat(getComputedStyle(root).getPropertyValue('--gx')) || 0;
        // posição final do nome (Figma: 140 no desktop, 30 no mobile) e o mínimo de 30 dentro do quadro
        m.tl = (X.mobile ? 30 : 140) * u() + (X.mobile ? gx : 0);
        m.tlMin = m.bx + 30 * u();
        m.cr = 140 * u(); // crédito: 140 da direita (desktop)
        m.cl = 30 * u() + gx; // crédito: 30 da esquerda (mobile)
        m.cb = (X.mobile ? 52 : 54) * u();
        stage.style.top = `${m.T.toFixed(1)}px`;
        layer.style.top = `${(-m.T).toFixed(1)}px`;
        layer.style.height = `${m.H}px`;
        // segura o crescimento e a pausa e deixa o McDia Feliz começar na base da tela inteira
        spacer.style.height = `${(m.D + m.T).toFixed(1)}px`;
        title.style.transform = X.mobile ? 'none' : 'translateY(-50%)'; // no mobile o bloco fica preso à base (Figma 23/12)
        last = '';
      },
      read() {
        const r = sec.getBoundingClientRect();
        tr = r.top;
        visible = r.bottom + m.H > 0 && r.top - m.T < m.H;
      },
      write() {
        if (!visible) return;
        const { T, H, W, bx, bw, bh, G, D } = m;
        // 0 → 1 enquanto o palco está preso no meio da tela
        const g = G ? curve(clamp((T - tr) / G)) : 0;
        const right = W - bx - bw;
        const bottom = H - T - bh;
        const ct = T * (1 - g);
        const cr = right * (1 - g);
        const cb = bottom * (1 - g);
        const cl = bx * (1 - g);
        // parallax da foto: mais devagar que o quadro na aproximação; sobe devagar enquanto o McDia cobre
        let y = 0;
        if (tr > T) y = -(tr - T) * APPROACH;
        else if (tr < T - D) y = -(T - D - tr) * RELEASE;
        const key = `${g.toFixed(4)}|${y.toFixed(1)}`;
        if (key === last) return;
        last = key;
        layer.style.clipPath = `inset(${ct.toFixed(2)}px ${cr.toFixed(2)}px ${cb.toFixed(2)}px ${cl.toFixed(2)}px)`;
        media.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        // o nome e o crédito ficam dentro do recorte
        ui.style.left = `${cl.toFixed(2)}px`;
        ui.style.top = `${ct.toFixed(2)}px`;
        ui.style.width = `${(W - cl - cr).toFixed(2)}px`;
        ui.style.height = `${(H - ct - cb).toFixed(2)}px`;
        const tx = Math.max(m.tl, m.tlMin * (1 - g) + m.tl * g);
        title.style.left = `${(tx - cl).toFixed(2)}px`;
        if (credit) {
          credit.style.bottom = `${m.cb.toFixed(2)}px`;
          if (X.mobile) { credit.style.left = `${(tx - cl).toFixed(2)}px`; credit.style.right = 'auto'; }
          else { credit.style.right = `${(Math.max(m.cr, (right + 30 * u()) * (1 - g) + m.cr * g) - cr).toFixed(2)}px`; credit.style.left = 'auto'; }
        }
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
