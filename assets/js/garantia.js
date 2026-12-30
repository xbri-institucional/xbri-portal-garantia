/* =========================================================
   XBRI · Garantia (GAR-GRT-01.01_Principal_V03) — movimento próprio da página
   Os módulos comuns (títulos em linhas, leitura das citações, parallax das imagens, letreiro,
   escada e linhas dos destaques, esfumaçado dos blocos de cor) vêm de mcdia-feliz.js.
   Aqui:
   - COMO SOLICITAR: empilhamento dos blocos 01/02/03: ao descer, o 02 sobe e cobre o 01 inteiro e o 03
     cobre o 02; o bloco coberto recua (escala até 0,92 no 01 e 0,96 no 02) e ganha um véu branco leve;
     a pilha para abaixo do submenu fixo (e do menu principal, quando à vista)
   - BLOCO VERMELHO: a imagem central cresce ~20% com o scroll (10% no mobile; nunca chega à largura da tela), com o
     parallax da foto por dentro; na saída, do botão ainda abaixo da dobra até o manual chegar à base da tela,
     o fundo troca de cor (vermelho → escuro do banner do manual) com curva suave e inércia, sem esfumaçado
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
     COMO SOLICITAR: empilhamento dos blocos (29/12/2026, cobertura total)
     Cada bloco é sticky no mesmo topo (garantia.css): ao descer, o 02 sobe e cobre o 01 inteiro,
     linha de cima inclusive; descendo mais, o 03 cobre o 02 (e o 01). Fica à vista só a linha do bloco
     que está por cima. Aqui se controla o recuo de quem está sendo coberto:
     - cobertura p do bloco j sobre o anterior: 0 quando o anterior acabou de parar (o j está logo
       abaixo dele) e 1 quando o j chega ao topo; linear com o scroll (a maciez vem do Lenis)
     - profundidade de cada bloco = soma das coberturas dos blocos seguintes (01: até 2; 02: até 1)
     - escala = 1 − 0,04 × profundidade (01 termina em 0,92, 02 em 0,96), com origem no topo: o bloco
       de trás fica mais estreito e com a linha na mesma altura da linha do de cima, então nada dele
       aparece acima nem dos lados
     - véu branco por cima do conteúdo = 0,35 × min(1, profundidade)
     - recorte (--stack-clip): se o bloco de trás for mais alto que os que o cobrem, a sobra embaixo
       é recortada; com a cobertura completa (o seguinte chegou ao topo) ele fica todo recortado, para
       não aparecer nada dele nem quando a pilha sai junta
     Topo comum: desktop 110 e mobile 80 (px do frame) abaixo da base do submenu fixo (29/12/2026). A base
     é lida a cada quadro (top calculado + altura do submenu), então acompanha a descida do submenu quando o
     menu principal reaparece e a subida quando ele some, na mesma curva. Se o bloco mais alto não couber
     entre o topo e a base da tela (20 de folga), o topo sobe o necessário para ele ser lido inteiro, mas
     nunca para cima da base do submenu (os blocos não passam por baixo dele nem do menu principal).
     Com movimento reduzido nada disso roda e o CSS deixa os blocos em fluxo normal.
     ========================================================= */
  (() => {
    const list = document.querySelector('[data-steps]');
    if (!list || X.reduceMotion) return;
    const steps = [...list.querySelectorAll('[data-step]')];
    if (!steps.length) return;
    const TOP = { desk: 110, mob: 80 }; // px do frame: topo da pilha
    const FIT = 20; // px do frame: folga embaixo quando o bloco é mais alto que o espaço até a base da tela
    const SCALE = 0.04; // recuo da escala por bloco que passa por cima
    const VEIL = 0.35; // opacidade máxima do véu branco
    const n = steps.length;
    const st = steps.map(() => ({ top: 0, h: 0, wTop: '', wScale: '', wVeil: '', wClip: '' }));
    const submenu = document.querySelector('[data-submenu]');
    let bar = 0; // px: base das barras fixas no topo (submenu e, quando à vista, o menu principal)
    const set = (el, o, key, prop, v) => { if (o[key] !== v) { o[key] = v; el.style.setProperty(prop, v); } };
    modules.push({
      read() {
        steps.forEach((s, i) => { st[i].top = s.getBoundingClientRect().top; st[i].h = s.offsetHeight; });
        // posição de fixo do submenu (o top em transição já vem interpolado), não a posição atual no fluxo
        if (submenu) bar = (parseFloat(getComputedStyle(submenu).top) || 0) + submenu.offsetHeight;
        else bar = X.nav && X.nav.shown ? X.nav.height : 0;
      },
      write() {
        const k = u();
        const H = vh();
        const maxH = Math.max(...st.map((o) => o.h));
        const stick = Math.max(bar, Math.min((X.mobile ? TOP.mob : TOP.desk) * k + bar, H - maxH - FIT * k));
        // cobertura de cada bloco sobre o anterior (o 1º não cobre ninguém)
        const cover = st.map((o, j) => (j ? clamp((stick + st[j - 1].h - o.top) / Math.max(1, st[j - 1].h)) : 0));
        const lastBottom = st[n - 1].top + st[n - 1].h; // os blocos que cobrem estão colados até o último
        steps.forEach((s, i) => {
          const o = st[i];
          let depth = 0;
          for (let j = i + 1; j < n; j++) depth += cover[j];
          const sc = 1 - SCALE * depth;
          let clip = '0px';
          if (i < n - 1) {
            if (cover[i + 1] >= 1) clip = '100%';
            else {
              const extra = o.top + o.h * sc - lastBottom; // sobra embaixo, além do último bloco
              if (extra > 0) clip = `${(extra / sc).toFixed(2)}px`;
            }
          }
          set(s, o, 'wTop', '--stack-top', `${stick.toFixed(2)}px`);
          set(s, o, 'wScale', '--stack-scale', sc.toFixed(4));
          set(s, o, 'wVeil', '--stack-veil', (VEIL * Math.min(1, depth)).toFixed(3));
          set(s, o, 'wClip', '--stack-clip', clip);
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
     SAÍDA DO BLOCO VERMELHO: troca de cor do fundo (29/12/2026, mais fluida)
     A camada escura (cor do banner do manual) vai de 0 a 100% num percurso longo: começa quando o
     botão ainda está abaixo da dobra, a 1,7 × a altura da tela do topo (enquanto as vantagens em escada
     são lidas), e termina quando o topo do manual chega à base da tela. O bloco vermelho e o manual
     são colados: assim o vermelho já está todo escuro quando o manual aparece, sem emenda de cor.
     Percurso de ~0,7 × a altura da tela + a distância do botão ao manual (~0,85 × a tela no desktop).
     O alvo segue o scroll numa curva sine in-out (sem arranque) e o valor exibido persegue o alvo
     com inércia exponencial (τ = 0,3 s): numa rolagem rápida a cor ainda escorre, sem ficar para trás
     quando o manual já está entrando. Com movimento reduzido, sem inércia.
     ========================================================= */
  (() => {
    const dark = document.querySelector('[data-benefits-dark]');
    const btn = document.querySelector('[data-benefits-btn]');
    if (!dark || !btn) return;
    const manual = document.querySelector('.manual') || document.querySelector('.manual__banner');
    const START = 1.7; // × altura da tela: topo do botão no início (abaixo da dobra)
    const END = 1; // × altura da tela: topo do manual no fim (na base da tela)
    const TAU = 0.3; // s, inércia da cor
    const curve = (t) => -(Math.cos(Math.PI * t) - 1) / 2; // sine in-out
    const st = { btn: 0, gap: 0, v: 0, first: true, last: -1 };
    modules.push({
      read() {
        st.btn = btn.getBoundingClientRect().top;
        // distância do botão ao topo do manual (constante com o scroll); sem o manual, a base do bloco vermelho
        const end = manual ? manual.getBoundingClientRect().top : dark.getBoundingClientRect().bottom;
        st.gap = Math.max(0, end - st.btn);
      },
      write() {
        const H = vh();
        const from = START * H; // topo do botão no início
        const to = END * H - st.gap; // topo do botão quando o manual chega à base da tela
        const target = curve(clamp((from - st.btn) / Math.max(1, from - to)));
        if (st.first || X.reduceMotion) { st.v = target; st.first = false; } // na carga, já na cor certa
        else {
          st.v += (target - st.v) * (1 - Math.exp(-dt / TAU));
          if (Math.abs(target - st.v) < 0.0005) st.v = target;
        }
        const v = Math.round(st.v * 1000) / 1000;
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

  /* =========================================================
     MENU PRINCIPAL + SUBMENU NUMA FAIXA SÓ (29/12/2026; estilos no fim de garantia.css)
     Com o submenu preso no topo (sticky ativo: posição na tela = top calculado, inclusive durante a
     transição), html.is-submenu-pinned: uma faixa só cobre o menu principal e o submenu, desenhada pelo
     próprio submenu (.submenu::before, subindo --nav-h acima dele; 30/12/2026), atrás dos links e sem
     borda; a nav fica sem fundo próprio. Até 30/12 a faixa era a da nav estendida para baixo, mas o
     submenu está dentro do main.page (z-index 1) e os links ficavam por baixo dela. Antes eram duas faixas translúcidas
     encostadas (a nav fixa e o submenu sticky, compostos em camadas diferentes); com escala fracionária
     (Windows 125%/150%, zoom do navegador) e conforme a posição da rolagem, a linha de pixel da emenda
     ficava meio coberta por cada uma e aparecia uma fresta clara/escura (medido no Playwright: até 1 px
     do aparelho, linha com 34 a 166 de brilho contra 210 da faixa; na transição em qualquer escala).
     --submenu-band: altura real do submenu (com a linha da borda, arredondada ao pixel do aparelho), para
     a faixa cobrir o submenu inteiro.
     ========================================================= */
  (() => {
    const submenu = document.querySelector('[data-submenu]');
    if (!submenu) return;
    let pinned = null;
    let band = '';
    let nextPinned = false;
    let nextBand = '';
    modules.push({
      read() {
        const top = parseFloat(getComputedStyle(submenu).top) || 0;
        const r = submenu.getBoundingClientRect();
        nextPinned = Math.abs(r.top - top) < 0.5; // preso no topo (e não saindo de cena no fim da seção)
        // arredondada ao pixel do aparelho, como --nav-h (main.js): a borda de 1px fica nítida numa linha só
        const dpr = window.devicePixelRatio || 1;
        nextBand = `${Math.round(r.height * dpr) / dpr}px`;
      },
      write() {
        if (nextBand !== band) { band = nextBand; root.style.setProperty('--submenu-band', band); }
        if (nextPinned !== pinned) { pinned = nextPinned; root.classList.toggle('is-submenu-pinned', pinned); }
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
