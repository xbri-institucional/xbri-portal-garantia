/* =========================================================
   XBRI · Garantia (GAR-GRT-01.01_Principal_V03) — movimento próprio da página
   Os módulos comuns (títulos em linhas, leitura das citações, parallax das imagens, letreiro,
   escada e linhas dos destaques, esfumaçado dos blocos de cor) vêm de mcdia-feliz.js.
   Aqui:
   - COMO SOLICITAR: sanfona entre os blocos 01/02/03: cada divisória entra aberta pela base da tela
     e fecha ao subir, sem um bloco cobrir o outro
   - BLOCO VERMELHO: a imagem central cresce ~20% com o scroll (10% no mobile; nunca chega à largura da tela), com o
     parallax da foto por dentro; na saída, quando o botão sobe pela tela, o fundo troca de cor
     (vermelho → escuro do banner do manual), sem esfumaçado
   - MANUAL: parallax com o mouse entre a luz de fundo, o X e o título (suavizado)
   Depende de main.js (window.XBRI) e roda depois de mcdia-feliz.js.
   ========================================================= */
(() => {
  'use strict';

  const X = window.XBRI;
  if (!X) return;

  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const vh = () => window.innerHeight;
  const u = () => X.unit;
  const modules = [];
  let dt = 1 / 60;
  X.onFrame((d) => { dt = d || 1 / 60; });

  /* =========================================================
     COMO SOLICITAR: efeito sanfona entre os blocos (29/12/2026, mais perceptível)
     Cada divisória (01→02 e 02→03) tem a própria abertura, ligada à posição dela na tela: entra pela
     base aberta (+120 do frame de 1640) e, enquanto sobe até 35% da altura da tela, fecha até −40
     (curva suave). O bloco 01 e o título ficam no lugar; o 02 anda com a primeira abertura e o 03
     soma as duas, então os blocos se afastam e se aproximam de forma visível ao rolar. O fechamento
     (−40) é menor que o respiro de baixo de cada bloco (50): um bloco nunca cobre o conteúdo do outro.
     ========================================================= */
  (() => {
    const list = document.querySelector('[data-steps]');
    if (!list) return;
    const steps = [...list.querySelectorAll('[data-step]')];
    const title = list.parentElement.querySelector('.steps__title');
    if (title) title.style.transform = '';
    const OPEN = 120; // px do frame de 1640: abertura extra quando a divisória entra pela base
    const CLOSE = 40; // px do frame: aproximação quando ela chega a 35% da tela (< 50 de respiro)
    const TOP = 0.35;
    const curve = X.ease.cubicInOut;
    const st = { y: steps.map(() => 0), off: steps.map(() => 0), flat: false };
    modules.push({
      read() {
        // posição de cada bloco sem o deslocamento aplicado (a abertura não muda o próprio cálculo)
        steps.forEach((s, i) => { st.y[i] = s.getBoundingClientRect().top - st.off[i]; });
      },
      write() {
        if (X.mobile || X.reduceMotion) {
          if (!st.flat) { steps.forEach((s, i) => { s.style.transform = ''; st.off[i] = 0; }); st.flat = true; }
          return;
        }
        st.flat = false;
        const H = vh();
        const k = u();
        let acc = 0;
        steps.forEach((s, i) => {
          if (i > 0) {
            const t = curve(clamp((H - st.y[i]) / ((1 - TOP) * H)));
            acc += (OPEN - (OPEN + CLOSE) * t) * k;
          }
          if (Math.abs(acc - st.off[i]) < 0.01) return;
          st.off[i] = acc;
          s.style.transform = `translate3d(0, ${acc.toFixed(2)}px, 0)`;
        });
      },
    });
  })();

  /* =========================================================
     BLOCO VERMELHO: imagem que cresce
     Da entrada pela base da tela até o centro da imagem chegar a 20% da altura da tela, a escala vai
     de 1 a 1,2 (curva suave, sem arranque); depois fica em 1,2. A foto anda por dentro (parallax de mcdia-feliz.js).
     ========================================================= */
  (() => {
    const grow = document.querySelector('[data-grow]');
    if (!grow) return;
    const scale = () => (X.mobile ? 0.1 : 0.2); // no mobile a imagem já ocupa a coluna: cresce 10% e não chega à largura da tela
    const curve = (t) => t * t * (3 - 2 * t);
    const st = { vtop: 0, h: 0, last: -1 };
    modules.push({
      read() { st.h = grow.offsetHeight; const r = grow.getBoundingClientRect(); st.vtop = r.top - (r.height - st.h) / 2; }, // topo sem a escala
      write() {
        const H = vh();
        if (st.vtop > H + 100 || st.vtop + st.h < -H) return;
        const center = st.vtop + st.h / 2;
        const p = X.reduceMotion ? 1 : clamp((H + st.h / 2 - center) / (H + st.h / 2 - 0.2 * H));
        const s = Math.round((1 + scale() * curve(p)) * 10000) / 10000;
        if (s === st.last) return;
        st.last = s;
        grow.style.transform = `scale(${s})`;
      },
    });
  })();

  /* =========================================================
     SAÍDA DO BLOCO VERMELHO: troca de cor do fundo
     Quando o botão sobe de 55% para 15% da altura da tela, a camada escura (cor do banner do manual)
     vai de 0 a 100%: o bloco termina na mesma cor do banner, sem corte.
     ========================================================= */
  (() => {
    const dark = document.querySelector('[data-benefits-dark]');
    const btn = document.querySelector('[data-benefits-btn]');
    if (!dark || !btn) return;
    const curve = X.ease.cubicInOut;
    const st = { top: 0, last: -1 };
    modules.push({
      read() { st.top = btn.getBoundingClientRect().top; },
      write() {
        const H = vh();
        const v = Math.round(curve(clamp((0.55 * H - st.top) / (0.4 * H))) * 1000) / 1000;
        if (v === st.last) return;
        st.last = v;
        dark.style.opacity = String(v);
      },
    });
  })();

  /* =========================================================
     MANUAL: parallax com o mouse
     O X segue o mouse, o título vai no sentido contrário e a luz de fundo acompanha de leve;
     a posição é suavizada (lerp) e volta ao centro quando o mouse sai do banner.
     Só em telas com mouse (no toque, o banner fica parado).
     ========================================================= */
  (() => {
    const banner = document.querySelector('[data-manual]');
    if (!banner) return;
    const xEl = banner.querySelector('[data-manual-x]');
    const title = banner.querySelector('[data-manual-title]');
    const bg = banner.querySelector('.manual__bg img');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const TAU = 0.35; // s, suavização
    const m = { tx: 0, ty: 0, x: 0, y: 0, active: false, idle: true };
    banner.addEventListener('pointermove', (e) => {
      if (!fine.matches || X.reduceMotion) return;
      const r = banner.getBoundingClientRect();
      m.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      m.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      m.idle = false;
    });
    banner.addEventListener('pointerleave', () => { m.tx = 0; m.ty = 0; });
    modules.push({
      write() {
        if (m.idle) return;
        const a = 1 - Math.exp(-dt / TAU);
        m.x += (m.tx - m.x) * a;
        m.y += (m.ty - m.y) * a;
        if (Math.abs(m.x) < 0.0005 && Math.abs(m.y) < 0.0005 && !m.tx && !m.ty) { m.x = 0; m.y = 0; m.idle = true; }
        const k = u();
        if (xEl) xEl.style.transform = `translate3d(${(m.x * 36 * k).toFixed(2)}px, ${(m.y * 22 * k).toFixed(2)}px, 0)`;
        if (title) title.style.transform = `translate3d(${(-m.x * 18 * k).toFixed(2)}px, ${(-m.y * 10 * k).toFixed(2)}px, 0)`;
        if (bg) bg.style.transform = `translate3d(${(m.x * 14 * k).toFixed(2)}px, ${(m.y * 10 * k).toFixed(2)}px, 0)`;
      },
    });
  })();

  /* ---------------- ciclo ---------------- */
  const tick = () => {
    modules.forEach((mod) => mod.read && mod.read());
    modules.forEach((mod) => mod.write && mod.write());
  };
  X.onFrame(tick);
  root.classList.add('has-garantia');
})();
