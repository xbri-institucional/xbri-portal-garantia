/* =========================================================
   XBRI · Sobre a XBRI (GAR-SOB-01.01_Principal_V03) — movimento próprio da página
   Os módulos comuns (títulos em linhas, parallax das imagens, letreiro, números em escada, palavra grande
   do banner, esfumaçado dos blocos de cor) vêm de mcdia-feliz.js; escala, Lenis, nav e menu, de main.js.
   Aqui:
   - hero: parallax do prédio Sunset e do fundo em ritmos diferentes, com o scroll e com o mouse
   - chamada da origem: preenchimento branco palavra por palavra com o scroll (como o depoimento do McDia Feliz)
   - 1988: contagem em rolos curtos ligada ao scroll, vai e volta com a rolagem; "Desde" medido na fonte
   - esfumaçados brancos de apoio (saída da origem e entrada do Robustez) ligados ao scroll
   - números da Presença: escada com o scroll (mesma lógica da fábrica) que assenta no Figma sem aproximar os degraus
   - Presença: parallax de profundidade (marca-d'água, título, globo e números em ritmos diferentes)
   - foto da fábrica: cresce de 820 até o grid (1364) com o scroll, no mesmo recorte
   - globo (d3-geo em canvas): arrastar gira com inércia; o scroll soma um giro leve
   - faixa das 3 fotos da fábrica: anda para a esquerda ao descer e volta ao subir
   - destaque do esporte: mesmo comportamento do destaque do Blog (cresce até a tela inteira, troca as fotos
     a cada 5 s com a barra vermelha, clique nas barras, pausa no hover, arrastar para trocar)
   - Nossos modelos: carrossel infinito (arrastar com inércia e encaixe, setas e teclado)
   - banners de Responsabilidade social: parallax leve da foto (o zoom out do hover é CSS)
   Depende de main.js (window.XBRI) e roda depois de mcdia-feliz.js e das bibliotecas em assets/js/vendor
   (d3-array, d3-geo, topojson-client), usadas só pelo globo.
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
  const sine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t); // sine in-out: começa e termina macio
  const modules = [];
  let dt = 1 / 60;
  X.onFrame((d) => { dt = d || 1 / 60; });
  // persegue o alvo com inércia exponencial (tau em segundos)
  const follow = (cur, target, tau) => (X.reduceMotion ? target : cur + (target - cur) * (1 - Math.exp(-dt / tau)));

  /* =========================================================
     HERO — PARALLAX DO PRÉDIO SUNSET: SCROLL + MOUSE (30/12)
     A foto tem duas camadas no mesmo enquadramento: o fundo (céu e prédios ao longe) e o prédio Sunset recortado.
     O deslocamento de cada camada é a soma de duas partes:
     - scroll: enquanto o hero sai da tela (p de 0, no topo da página, a 1, com o hero inteiro rolado), as duas andam
       para a esquerda em ritmos diferentes: o prédio até 60 px e o fundo até 18 px (data-hero-layer = fração do
       curso: 1 no prédio, 0,3 no fundo), com inércia leve (0,25 s). No topo da página fica o enquadramento do Figma.
     - mouse (só com mouse: hover + pointer fine): com o cursor sobre o hero, as camadas andam no sentido oposto ao
       do cursor, o prédio mais (até ±40 px na horizontal e ±6 px na vertical) e o fundo menos (até ±14 px e ±2 px),
       o que separa os planos e dá profundidade. O valor persegue o cursor com interpolação de 0,07 por quadro (a
       60 fps; corrigida pelo tempo do quadro) e volta ao centro quando o mouse sai do hero ou da janela.
     Borda: o conjunto é 2% maior e o fundo mais 3% (sobre.css), sobra de ~41 px de cada lado em 1640, acima do
     máximo do fundo (18 + 14 px). O prédio é um recorte, não tem borda à vista. Movimento reduzido: parado.
     ========================================================= */
  (() => {
    const hero = document.querySelector('.hero--sobre');
    if (!hero || X.reduceMotion) return;
    const layers = [...hero.querySelectorAll('[data-hero-layer]')].map((el) => ({ el, k: parseFloat(el.dataset.heroLayer) || 0, last: '' }));
    if (!layers.length) return;
    const TRAVEL = 60; // px do Figma: curso do prédio com o scroll (o fundo anda 0,3 disso)
    const MOUSE_X = 40; // px do Figma: curso do prédio com o mouse, de cada lado (o fundo anda 0,35 disso)
    const MOUSE_Y = 6; // idem, na vertical
    const MOUSE_BG = 0.35; // fração do curso do mouse no fundo (o prédio anda o curso inteiro)
    const LERP = 0.07; // por quadro a 60 fps
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const st = { h: 1, p: 0, shown: 0, top: 0, left: 0, w: 1, tx: 0, ty: 0, mx: 0, my: 0 };
    const ptr = { x: 0, y: 0, in: false };
    layers.forEach((l) => { l.m = l.k >= 1 ? 1 : MOUSE_BG; });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !fine.matches) return;
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.in = true;
    }, { passive: true });
    const out = () => { ptr.in = false; };
    document.documentElement.addEventListener('mouseleave', out);
    window.addEventListener('blur', out);
    modules.push({
      measure() { st.h = Math.max(1, hero.offsetHeight); layers.forEach((l) => { l.last = ''; }); },
      read() {
        const r = hero.getBoundingClientRect();
        st.p = clamp(-r.top / st.h);
        // alvo do mouse: -1 a 1 dentro do hero (centro = 0); fora dele, volta ao centro
        const inside = ptr.in && fine.matches && ptr.y >= r.top && ptr.y <= r.bottom && ptr.x >= r.left && ptr.x <= r.right;
        if (inside) {
          st.tx = clamp(((ptr.x - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1);
          const vy = Math.min(r.bottom, vh()) - Math.max(r.top, 0); // parte visível do hero
          st.ty = clamp(((ptr.y - Math.max(r.top, 0)) / Math.max(1, vy)) * 2 - 1, -1, 1);
        } else { st.tx = 0; st.ty = 0; }
      },
      write() {
        st.shown = follow(st.shown, st.p, 0.25);
        if (Math.abs(st.p - st.shown) < 0.0005) st.shown = st.p;
        const a = 1 - Math.pow(1 - LERP, dt * 60);
        st.mx += (st.tx - st.mx) * a;
        st.my += (st.ty - st.my) * a;
        if (Math.abs(st.tx - st.mx) < 0.0005) st.mx = st.tx;
        if (Math.abs(st.ty - st.my) < 0.0005) st.my = st.ty;
        if (st.shown >= 1 && st.p >= 1 && !st.mx && !st.my && layers[0].last) return;
        const sx = -TRAVEL * u() * sine(st.shown);
        const mx = -MOUSE_X * u() * st.mx;
        const my = -MOUSE_Y * u() * st.my;
        layers.forEach((l) => {
          const key = `${(sx * l.k + mx * l.m).toFixed(2)}px, ${(my * l.m).toFixed(2)}px`;
          if (key === l.last) return;
          l.last = key;
          l.el.style.transform = `translate3d(${key}, 0)`;
        });
      },
    });
  })();

  /* =========================================================
     CHAMADA DA ORIGEM — preenchimento branco com o scroll (30/12)
     Mesma lógica do depoimento do McDia Feliz (mcdia-feliz.js, [data-fill]), com as cores desta página: a chamada
     começa toda em cinza (o branco 40% do Figma sobre o preto) e a cor branca preenche como uma máscara em Z,
     acompanhando a leitura: varre cada linha da esquerda para a direita, com borda suave, e desce para a linha de
     baixo, até "tradição". Começa com o topo da chamada a 78% da tela e termina quando o fim dela passa por 42%,
     seguindo a rolagem com um leve atraso (0,2 s). Subindo, volta. Movimento reduzido: já branca.
     ========================================================= */
  (() => {
    const FROM = [102, 102, 102]; // branco 40% sobre o preto
    const TO = [255, 255, 255];
    const EDGE = 90; // largura da borda suave da máscara, em px do Figma
    const START = 0.78;
    const END = 0.42;
    const LAG = 0.2;
    const quotes = [...document.querySelectorAll('[data-sb-fill]')].map((p) => {
      const text = p.textContent.replace(/\s+/g, ' ').trim();
      p.setAttribute('aria-label', text);
      const nodes = [...p.childNodes];
      p.textContent = '';
      const chars = [];
      // palavras inteiras sem quebra; cada letra num span para receber a cor; as quebras <br> do HTML ficam
      nodes.forEach((node) => {
        if (node.nodeType === 1) { p.appendChild(node.cloneNode(false)); return; }
        if (node.nodeType !== 3) return;
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { p.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span');
          w.className = 'sb-fill__word';
          w.setAttribute('aria-hidden', 'true');
          [...part].forEach((ch) => {
            const c = document.createElement('span');
            c.textContent = ch;
            w.appendChild(c);
            chars.push({ el: c, pos: 0, t: -1 });
          });
          p.appendChild(w);
        });
      });
      p.classList.add('is-filling');
      return { p, chars, total: 1, top: 0, h: 0, last: -1, shown: X.reduceMotion ? 1 : 0 };
    });
    if (!quotes.length) return;
    const mix = (t) => `rgb(${FROM.map((f, i) => Math.round(f + (TO[i] - f) * t)).join(',')})`;
    modules.push({
      measure() {
        quotes.forEach((q) => {
          const lines = [];
          q.chars.forEach((c) => {
            const top = c.el.offsetTop;
            let line = lines.find((l) => Math.abs(l.top - top) < 4);
            if (!line) { line = { top, left: Infinity, right: -Infinity }; lines.push(line); }
            line.left = Math.min(line.left, c.el.offsetLeft);
            line.right = Math.max(line.right, c.el.offsetLeft + c.el.offsetWidth);
            c.line = line;
          });
          lines.sort((a, b) => a.top - b.top);
          let acc = 0;
          lines.forEach((l) => { l.offset = acc; acc += l.right - l.left; });
          q.total = Math.max(1, acc);
          q.chars.forEach((c) => { c.pos = c.line.offset + (c.el.offsetLeft - c.line.left) + c.el.offsetWidth / 2; });
          q.last = -1;
        });
      },
      read() { quotes.forEach((q) => { const r = q.p.getBoundingClientRect(); q.top = r.top; q.h = r.height; }); },
      write() {
        const H = vh();
        const edge = EDGE * u();
        quotes.forEach((q) => {
          const span = Math.max(H * 0.25, H * START - (H * END - q.h));
          const target = X.reduceMotion ? 1 : clamp((H * START - q.top) / span);
          if (q.top > H + 40 || q.top + q.h < -40) q.shown = target; // fora da tela já fica no ponto da rolagem
          else {
            q.shown += (target - q.shown) * (1 - Math.exp(-dt / LAG));
            if (Math.abs(target - q.shown) < 0.002) q.shown = target;
          }
          const front = (q.total + edge) * q.shown;
          const key = Math.round(front);
          if (key === q.last) return;
          q.last = key;
          q.chars.forEach((c) => {
            const t = clamp((front - c.pos) / edge);
            const tq = Math.round(t * 50) / 50;
            if (tq === c.t) return;
            c.t = tq;
            c.el.style.color = tq >= 1 ? 'var(--white)' : (tq <= 0 ? '' : mix(tq));
          });
        });
      },
    });
  })();

  /* =========================================================
     ESFUMAÇADOS BRANCOS DE APOIO, ligados ao scroll (30/12, pedido do Wesley: nenhum esfumaçado parado)
     - saída da origem (.sb-origem::after e a linha da emenda no topo da Presença, --smoke-out): nasce quando a base
       da seção entra pela tela e chega a 100% depois de 240 px de rolagem (o véu .smoke--bottom de mcdia-feliz.js
       completa em 320): a emenda com o branco fecha um pouco antes do véu, sem borda dura no fim
     - entrada do Robustez (.banner--robustez::before, --smoke-in): a mesma curva do véu .smoke--top dos banners em
       mcdia-feliz.js (30/12: ainda ~87% com o topo do banner no meio da tela, some do meio para cima e zera com o
       topo a ~15% do alto da tela)
     ========================================================= */
  (() => {
    const out = document.querySelector('.sb-origem');
    const seam = document.querySelector('.sb-presenca');
    const inn = document.querySelector('.banner--robustez');
    const smooth = (v) => v * v * (3 - 2 * v);
    const st = { ob: 0, it: 0, lo: '', li: '' };
    if (!out && !inn) return;
    modules.push({
      measure() { st.lo = ''; st.li = ''; },
      read() {
        if (out) st.ob = out.getBoundingClientRect().bottom;
        if (inn) st.it = inn.getBoundingClientRect().top;
      },
      write() {
        const H = vh();
        if (out) {
          const o = smooth(clamp((H - st.ob) / (240 * u()))).toFixed(3);
          if (o !== st.lo) { st.lo = o; out.style.setProperty('--smoke-out', o); if (seam) seam.style.setProperty('--smoke-out', o); }
        }
        if (inn) {
          const t = H - st.it; // quanto do banner já entrou na tela
          const o = (1 - smooth(clamp((t - 0.4 * H) / (0.45 * H)))).toFixed(3);
          if (o !== st.li) { st.li = o; inn.style.setProperty('--smoke-in', o); }
        }
      },
    });
  })();

  /* =========================================================
     1988 — CONTAGEM EM ROLOS (caça-níquel), ligada ao scroll
     O "1" fica parado. Cada um dos outros dígitos é um rolo vertical com a sequência do número de partida
     (data-from) até o dígito final (data-turns soma voltas inteiras, não usado). 30/12 (pedido do Wesley: muito
     movimento): curso curto, 8→9, 6→7→8 e 5→6→7→8 (antes 7→9, 2→8 e 0→…→8 com uma volta inteira).
     O rolo anda em posição contínua (não troca o dígito de uma vez): entre dois números os dois aparecem
     passando, com as bordas do rolo dissolvidas (máscara no CSS). A janela de cada rolo recorta só a altura do
     desenho dos dígitos na linha do 1988 (medida na fonte, folga de 6% e fade de 12% nas bordas): nenhum número
     aparece fora da linha.
     Percurso: começa quando o topo do 1988 está a 95% da altura da tela e termina quando o meio dele chega a
     42% da tela. Os rolos terminam em cascata (o segundo dígito primeiro, o último por último) e desaceleram
     no fim (cubic out). A posição exibida persegue a do scroll com uma leve inércia (0,22 s), para a
     rolagem rápida continuar mostrando os números passando. Subindo a página, os rolos voltam.
     ========================================================= */
  (() => {
    const el = document.querySelector('[data-year]');
    if (!el) return;
    const START = 0.9; // topo do bloco (fração da tela) no começo
    const END = 0.45; // meio do bloco (fração da tela) no fim
    const ENDS = [0, 0.8, 0.9, 1]; // fim de cada rolo no percurso (o 1º não roda)
    const since = document.querySelector('[data-year-since]');
    const TAU = 0.22;
    const rolls = [...el.querySelectorAll('.sb-year__col')].map((col, i) => {
      const finalDigit = parseInt(col.textContent.trim(), 10);
      const from = col.dataset.from != null ? parseInt(col.dataset.from, 10) : finalDigit;
      const turns = parseInt(col.dataset.turns || '0', 10);
      const steps = ((finalDigit - from + 10) % 10) + 10 * turns;
      // a coluna guarda a largura do dígito final; o rolo fica por cima, sem mudar a largura do número
      col.textContent = '';
      const sizer = document.createElement('span');
      sizer.className = 'sb-year__sizer';
      sizer.textContent = String(finalDigit);
      const strip = document.createElement('span');
      strip.className = 'sb-year__strip';
      for (let k = 0; k <= steps; k += 1) {
        const cell = document.createElement('span');
        cell.className = 'sb-year__cell';
        cell.textContent = String((from + k) % 10);
        strip.appendChild(cell);
      }
      col.append(sizer, strip);
      return { col, strip, steps, end: ENDS[i] || 1, pos: X.reduceMotion ? steps : 0, last: -1 };
    });
    el.classList.add('is-rolling');
    const st = { top: 0, h: 0, cell: 0, visible: true };

    modules.push({
      measure() {
        // degradê: o mesmo do número inteiro (da primeira à última coluna), posicionado em cada coluna
        const boxes = rolls.map((r) => r.col.getBoundingClientRect());
        const pad = parseFloat(getComputedStyle(rolls[0].col).paddingLeft) || 0;
        const left = boxes[0].left + pad;
        const width = Math.max(1, boxes[boxes.length - 1].right - pad - left);
        rolls.forEach((r, i) => {
          r.col.style.setProperty('--yw', `${width.toFixed(2)}px`);
          r.col.style.setProperty('--yx', `${(boxes[i].left - left).toFixed(2)}px`);
          r.last = -1;
        });
        st.cell = el.offsetHeight;
        // janela do rolo: a caixa do desenho dos dígitos na linha (medida na própria fonte) + folga de 6%
        try {
          const cell = rolls[rolls.length - 1].strip.firstChild;
          const cs = getComputedStyle(cell);
          const c2 = document.createElement('canvas').getContext('2d');
          c2.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          const m = c2.measureText('0123456789');
          const fa = m.fontBoundingBoxAscent;
          const fd = m.fontBoundingBoxDescent;
          if (fa > 0 && m.actualBoundingBoxAscent > 0) {
            const base = (st.cell - (fa + fd)) / 2 + fa; // linha de base dentro da linha de 507
            const top = base - m.actualBoundingBoxAscent;
            const bottom = base + m.actualBoundingBoxDescent;
            const pad = 0.06 * (bottom - top);
            const wt = Math.max(0, top - pad);
            const wh = Math.min(st.cell - wt, bottom - top + 2 * pad);
            el.style.setProperty('--win-top', `${wt.toFixed(2)}px`);
            el.style.setProperty('--win-h', `${wh.toFixed(2)}px`);
            // "Desde" (caixa de 32): a base da caixa fica 26 acima do topo do desenho do "1". No Figma (30/12) o
            // desenho do 1988 começa em 314,8 no frame "ano" e a caixa do Desde vai de 257 a 289 (25,8 de folga)
            if (since) {
              const m1 = c2.measureText('1');
              const top1 = base - (m1.actualBoundingBoxAscent || m.actualBoundingBoxAscent);
              since.style.setProperty('--since-top', `${(top1 - 26 * u() - since.offsetHeight).toFixed(2)}px`);
            }
          }
        } catch (e) { /* fica a estimativa do CSS */ }
      },
      read() {
        const r = el.getBoundingClientRect();
        st.top = r.top;
        st.h = r.height;
        st.visible = r.bottom > -100 && r.top < vh() + 100;
      },
      write() {
        const H = vh();
        const from = START * H;
        const to = END * H - st.h / 2;
        const p = clamp((from - st.top) / Math.max(1, from - to));
        rolls.forEach((r) => {
          if (!r.steps) return;
          const t = X.ease.cubicOut(clamp(p / r.end));
          const target = X.reduceMotion ? r.steps : r.steps * t; // movimento reduzido: o 1988 já parado
          r.pos = st.visible ? follow(r.pos, target, TAU) : target; // fora da tela já fica no ponto do scroll
          if (Math.abs(target - r.pos) < 0.001) r.pos = target;
          const y = Math.round(-r.pos * st.cell * 100) / 100;
          if (y === r.last) return;
          r.last = y;
          r.strip.style.transform = `translate3d(0, ${y}px, 0)`;
        });
      },
    });
  })();

  /* =========================================================
     FOTO DA FÁBRICA — cresce até o grid com o scroll
     O espaço da foto já é o do tamanho final (1364 de largura, mesmo recorte do Figma). Ela começa reduzida
     a 820/1364, presa ao topo (140 abaixo do 1988, como no Figma), e os textos de baixo sobem o que falta.
     Do topo da foto a 90% da altura da tela até ele chegar a 22%, a escala vai a 1 (sine in-out) e os textos
     descem junto até o lugar deles; por dentro, a foto faz um zoom out leve (1,08 → 1). Subindo, ela encolhe.
     ========================================================= */
  (() => {
    const box = document.querySelector('[data-grow-photo]');
    if (!box) return;
    const frame = box.querySelector('[data-grow-frame]');
    const img = frame.querySelector('img');
    const after = document.querySelector('[data-grow-after]');
    const S0 = 820 / 1364;
    const START = 0.9;
    const END = 0.22;
    const st = { top: 0, h: 0, last: '' };
    modules.push({
      measure() { st.last = ''; },
      read() { const r = box.getBoundingClientRect(); st.top = r.top; st.h = box.offsetHeight; },
      write() {
        const H = vh();
        if (st.top > H + 200 || st.top + st.h < -H) return;
        const g = X.reduceMotion ? 1 : sine(clamp((START * H - st.top) / ((START - END) * H)));
        const s = S0 + (1 - S0) * g;
        const key = s.toFixed(4);
        if (key === st.last) return;
        st.last = key;
        frame.style.transform = `scale(${key})`;
        img.style.transform = `scale(${(1 + 0.08 * (1 - g)).toFixed(4)})`;
        if (after) after.style.transform = `translate3d(0, ${(-(1 - s) * st.h).toFixed(2)}px, 0)`;
      },
    });
  })();

  /* =========================================================
     GLOBO (imagem/globo do Figma, 12093:585) — canvas, dados preparados com d3-geo e topojson
     Camadas como no Figma: esfera (degradê radial #F8F8F8 → #F2F2F2 → #EAEAEA, sombra no CSS), grade a cada
     10° (preto 5%), países em vermelho #B90004 a 18% e os com presença a 75%, divisas brancas finas (80%),
     vinheta na borda e brilho branco no alto à esquerda. Projeção ortográfica com centro em 40° O e 8° N
     (o mesmo que d3.geoOrthographic().rotate([40, −8])).
     - arrastar (mouse e toque) para os lados gira o globo, com inércia ao soltar; no toque, a rolagem vertical
       continua nativa (o gesto só gira quando é mais lateral que vertical)
     - teclado: com o foco no globo, setas para os lados giram ~15°
     - scroll: descendo a página o globo gira para a esquerda e, subindo, volta para a direita (até 22° para cada
       lado, o dobro de antes, a pedido do Wesley em 30/12; com o globo no meio da tela fica no enquadramento do
       Figma); o giro se soma ao do arraste e segue a rolagem com inércia (0,45 s)
     Desempenho: os contornos (world-atlas 1:50m simplificado, ~26 mil pontos) viram vetores 3D uma vez só; a
     cada quadro em que o giro muda, cada ponto é girado com 10 multiplicações (sem a reamostragem do d3.geoPath,
     que custava ~6× mais), o que fica atrás do horizonte é rebatido na borda da esfera e as linhas (grade e
     divisas) são cortadas no horizonte. Só redesenha quando a rotação ou o tamanho mudam; nada roda com o globo
     fora da tela; canvas na densidade da tela (até 2×).
     PINS (30/12): um por país com presença (lista ilustrativa abaixo, lat/long em graus). Cada pin é um elemento por cima do canvas
     (componente Pin/Location: ponto com o pulso da tag "Em análise" e pop-up com o nome no hover, sobre.css),
     reposicionado a cada giro; com o país indo para trás da esfera ele some em dissolve (pela profundidade do ponto).
     ========================================================= */
  // LISTA ILUSTRATIVA (30/12), provisória até a lista oficial dos países com presença. Cada linha é um país: nome no
  // pop-up, latitude e longitude do pin (em graus) e o código ISO 3166 numérico, que pinta o país de vermelho forte no
  // mapa. Para editar, basta incluir, tirar ou mudar linhas aqui. Os pins ficam num ponto do país escolhido para
  // espaçar uns dos outros (não necessariamente a capital). Todos existem no globo inteiro: os do verso (Europa,
  // África, Oriente Médio e Ásia) aparecem quando ele é girado, com o mesmo dissolve ao passar para trás da esfera.
  const PINS = [
    { nome: 'Brasil', lat: -15.79, lon: -47.88, iso: '076' },
    { nome: 'Estados Unidos', lat: 38.5, lon: -97.0, iso: '840' },
    { nome: 'Canadá', lat: 55.0, lon: -105.0, iso: '124' },
    { nome: 'México', lat: 23.6, lon: -102.5, iso: '484' },
    { nome: 'Guatemala', lat: 14.6, lon: -90.5, iso: '320' },
    { nome: 'Costa Rica', lat: 9.93, lon: -84.08, iso: '188' },
    { nome: 'Panamá', lat: 8.6, lon: -80.1, iso: '591' },
    { nome: 'República Dominicana', lat: 18.7, lon: -70.2, iso: '214' },
    { nome: 'Venezuela', lat: 7.5, lon: -66.0, iso: '862' },
    { nome: 'Colômbia', lat: 4.0, lon: -73.5, iso: '170' },
    { nome: 'Equador', lat: -1.5, lon: -78.3, iso: '218' },
    { nome: 'Peru', lat: -9.5, lon: -75.5, iso: '604' },
    { nome: 'Bolívia', lat: -16.5, lon: -64.5, iso: '068' },
    { nome: 'Paraguai', lat: -23.4, lon: -58.4, iso: '600' },
    { nome: 'Uruguai', lat: -32.8, lon: -56.0, iso: '858' },
    { nome: 'Argentina', lat: -36.0, lon: -64.5, iso: '032' },
    { nome: 'Chile', lat: -31.0, lon: -71.0, iso: '152' },
    { nome: 'Portugal', lat: 39.5, lon: -8.2, iso: '620' },
    { nome: 'Espanha', lat: 40.5, lon: -2.5, iso: '724' },
    { nome: 'França', lat: 46.6, lon: 2.4, iso: '250' },
    { nome: 'Reino Unido', lat: 52.5, lon: -1.5, iso: '826' },
    { nome: 'Alemanha', lat: 51.0, lon: 10.4, iso: '276' },
    { nome: 'Itália', lat: 42.8, lon: 12.6, iso: '380' },
    { nome: 'Sérvia', lat: 44.0, lon: 20.9, iso: '688' },
    { nome: 'Nigéria', lat: 9.1, lon: 8.7, iso: '566' },
    { nome: 'Angola', lat: -12.3, lon: 17.5, iso: '024' },
    { nome: 'Moçambique', lat: -17.5, lon: 35.5, iso: '508' },
    { nome: 'África do Sul', lat: -29.0, lon: 25.0, iso: '710' },
    { nome: 'Arábia Saudita', lat: 24.0, lon: 45.0, iso: '682' },
    { nome: 'Emirados Árabes Unidos', lat: 24.0, lon: 54.0, iso: '784' },
    { nome: 'China', lat: 35.0, lon: 104.0, iso: '156' },
    { nome: 'Vietnã', lat: 21.03, lon: 105.85, iso: '704' },
    { nome: 'Tailândia', lat: 15.8, lon: 100.9, iso: '764' },
    { nome: 'Camboja', lat: 11.56, lon: 104.92, iso: '116' },
    { nome: 'Malásia', lat: 3.14, lon: 101.69, iso: '458' },
  ];
  // países pintados de vermelho forte: exatamente os da lista acima
  const PRESENCE = PINS.map((p) => p.iso);

  (() => {
    const wrap = document.querySelector('[data-globe]');
    if (!wrap) return;
    const canvas = wrap.querySelector('[data-globe-canvas]');
    const sphere = wrap.querySelector('[data-globe-sphere]') || canvas;
    const pinsBox = wrap.querySelector('[data-globe-pins]');
    const d3 = window.d3;
    const topo = window.topojson;
    // entrada (o globo sobe e aparece quando chega à tela)
    new IntersectionObserver((entries, obs) => {
      entries.forEach((e) => { if (e.isIntersecting) { wrap.classList.add('is-in'); obs.unobserve(wrap); } });
    }, { threshold: 0.12 }).observe(wrap);
    if (!canvas || !canvas.getContext || !topo) return;

    const ctx = canvas.getContext('2d');
    const RAD = Math.PI / 180;
    const BASE = [40, -8]; // rotate([λ, φ]): centro em 40° O e 8° N, como no Figma
    const SPIN = 44; // graus de giro com o scroll (de ponta a ponta da passagem pela tela; 30/12: o dobro, antes 22)
    const FRICTION = 0.55; // s: desaceleração da inércia depois do arraste
    const st = {
      size: 0, dpr: 1, drag: 0, vel: 0, spin: 0, spinTarget: 0,
      visible: false, dragging: false, dirty: true, lastKey: '',
      geo: null, grads: null,
    };

    // ---- geometria: cada ponto vira (cos φ·cos λ, cos φ·sin λ, sin φ) uma vez só ----
    const toVec = (coords) => {
      const v = new Float32Array(coords.length * 3);
      coords.forEach(([lon, lat], i) => {
        const cl = Math.cos(lat * RAD);
        v[i * 3] = cl * Math.cos(lon * RAD);
        v[i * 3 + 1] = cl * Math.sin(lon * RAD);
        v[i * 3 + 2] = Math.sin(lat * RAD);
      });
      return v;
    };
    const ringsOf = (features) => {
      const rings = [];
      features.forEach((f) => {
        const g = f.geometry;
        if (!g) return;
        const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
        polys.forEach((poly) => poly.forEach((ring) => rings.push(toVec(ring))));
      });
      return rings;
    };
    const linesOf = (geom) => (geom.type === 'LineString' ? [geom.coordinates] : geom.coordinates).map(toVec);
    // grade de 10° (d3.geoGraticule10 já vem com pontos a cada 2,5°); sem d3, fica só sem a grade
    const gratLines = d3 && d3.geoGraticule10 ? linesOf(d3.geoGraticule10()) : [];

    // pins: ponto (pulso em dois anéis) + pop-up com o nome; atraso próprio no pulso para não baterem juntos
    const pins = pinsBox ? PINS.map((pin, i) => {
      const el = document.createElement('span');
      el.className = 'sb-pin is-hidden';
      el.style.setProperty('--pin-delay', `${(-((i * 0.618034) % 1) * 1.8).toFixed(2)}s`);
      el.innerHTML = '<span class="sb-pin__pulse"></span><span class="sb-pin__pulse"></span><span class="sb-pin__dot"></span><span class="sb-pin__tip"></span>';
      el.querySelector('.sb-pin__tip').textContent = pin.nome;
      pinsBox.appendChild(el);
      return { el, v: toVec([[pin.lon, pin.lat]]), key: '' };
    }) : [];

    // ---- projeção ortográfica a cada quadro ----
    const P = { cl: 1, sl: 0, cd: 1, sd: 0, r: 1, c: 0 };
    const setRotation = (lambda, phi) => {
      P.cl = Math.cos(lambda * RAD); P.sl = Math.sin(lambda * RAD);
      P.cd = Math.cos(phi * RAD); P.sd = Math.sin(phi * RAD);
    };
    // devolve [X, Y, profundidade] (X/Y no círculo unitário; profundidade > 0 = lado visível)
    const proj = (v, i, out) => {
      const a = v[i]; const b = v[i + 1]; const z = v[i + 2];
      const x = a * P.cl - b * P.sl;
      out[0] = a * P.sl + b * P.cl;
      out[1] = z * P.cd + x * P.sd;
      out[2] = x * P.cd - z * P.sd;
    };
    const A = [0, 0, 0];
    const B = [0, 0, 0];
    const limb = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
    const px = (x) => P.c + P.r * x;
    const py = (y) => P.c - P.r * y;
    // anel (país): o trecho atrás do horizonte é rebatido na borda; o ponto exato de saída/entrada é interpolado
    const traceRing = (v) => {
      const n = v.length / 3;
      let any = false;
      for (let i = 0; i < n; i += 1) { proj(v, i * 3, A); if (A[2] > 0) { any = true; break; } }
      if (!any) return;
      proj(v, (n - 1) * 3, B);
      let first = true;
      for (let i = 0; i < n; i += 1) {
        proj(v, i * 3, A);
        if ((A[2] > 0) !== (B[2] > 0)) { // cruza o horizonte: ponto na borda entre os dois
          const t = B[2] / (B[2] - A[2]);
          const [lx, ly] = limb(B[0] + (A[0] - B[0]) * t, B[1] + (A[1] - B[1]) * t);
          if (first) { ctx.moveTo(px(lx), py(ly)); first = false; } else ctx.lineTo(px(lx), py(ly));
        }
        let X = A[0];
        let Y = A[1];
        if (A[2] <= 0) [X, Y] = limb(X, Y);
        if (first) { ctx.moveTo(px(X), py(Y)); first = false; } else ctx.lineTo(px(X), py(Y));
        B[0] = A[0]; B[1] = A[1]; B[2] = A[2];
      }
      // sem closePath: o preenchimento já fecha cada anel, e closePath com milhares de subcaminhos custa caro no Chrome
    };
    // linha (grade, divisas): só o trecho visível, cortado no horizonte
    const traceLine = (v) => {
      const n = v.length / 3;
      let pen = false;
      proj(v, 0, B);
      if (B[2] > 0) { ctx.moveTo(px(B[0]), py(B[1])); pen = true; }
      for (let i = 1; i < n; i += 1) {
        proj(v, i * 3, A);
        const inA = A[2] > 0;
        const inB = B[2] > 0;
        if (inA && inB) ctx.lineTo(px(A[0]), py(A[1]));
        else if (inA !== inB) {
          const t = B[2] / (B[2] - A[2]);
          const [lx, ly] = limb(B[0] + (A[0] - B[0]) * t, B[1] + (A[1] - B[1]) * t);
          if (inA) { ctx.moveTo(px(lx), py(ly)); ctx.lineTo(px(A[0]), py(A[1])); pen = true; } else if (pen) ctx.lineTo(px(lx), py(ly));
        }
        B[0] = A[0]; B[1] = A[1]; B[2] = A[2];
      }
    };

    new IntersectionObserver((entries) => {
      st.visible = entries[0].isIntersecting;
      if (st.visible) st.dirty = true;
    }, { rootMargin: '100px 0px' }).observe(wrap);

    // dados do mapa, carregados só quando o globo se aproxima da tela
    let requested = false;
    const load = () => {
      if (requested) return;
      requested = true;
      fetch(wrap.dataset.globeData)
        .then((r) => r.json())
        .then((world) => {
          const all = topo.feature(world, world.objects.countries).features;
          const set = new Set(PRESENCE);
          st.geo = {
            others: ringsOf(all.filter((f) => !set.has(String(f.id)))),
            present: ringsOf(all.filter((f) => set.has(String(f.id)))),
            borders: linesOf(topo.mesh(world, world.objects.countries, (a, b) => a !== b)),
          };
          st.dirty = true;
        })
        .catch(() => { requested = false; });
    };
    new IntersectionObserver((entries, obs) => {
      if (entries[0].isIntersecting) { load(); obs.disconnect(); }
    }, { rootMargin: '150% 0px' }).observe(wrap);

    const resize = () => {
      const size = canvas.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!size) return;
      st.size = size;
      st.dpr = dpr;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      P.c = size / 2;
      P.r = size / 2 - 0.5;
      st.grads = true;
      st.dirty = true;
    };

    const draw = () => {
      const { size, dpr, geo } = st;
      const k = size / 820; // traços na escala do Figma (esfera de 820 do quadro original; hoje 730,5)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      // esfera, vinheta e brilho são camadas do CSS (.sb-globe__shadow e .sb-globe__light); aqui só o que gira.
      // Nada passa da borda: as linhas são cortadas no horizonte e os países rebatidos na borda.
      ctx.beginPath(); gratLines.forEach(traceLine); ctx.strokeStyle = 'rgba(0,0,0,0.05)'; ctx.lineWidth = Math.max(0.5, k); ctx.stroke();
      if (geo) {
        ctx.beginPath(); geo.others.forEach(traceRing); ctx.fillStyle = 'rgba(185,0,4,0.18)'; ctx.fill('evenodd');
        ctx.beginPath(); geo.present.forEach(traceRing); ctx.fillStyle = 'rgba(185,0,4,0.75)'; ctx.fill('evenodd');
        ctx.beginPath(); geo.borders.forEach(traceLine); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(0.4, 0.6 * k); ctx.lineJoin = 'round'; ctx.stroke();
      }
      // pins: acompanham o giro; perto do horizonte somem em dissolve (profundidade de 0,22 a 0,04) e, atrás, saem
      pins.forEach((pin) => {
        proj(pin.v, 0, A);
        const o = clamp((A[2] - 0.04) / 0.18);
        const key = o <= 0 ? 'off' : `${px(A[0]).toFixed(1)}|${py(A[1]).toFixed(1)}|${o.toFixed(2)}`;
        if (key === pin.key) return;
        pin.key = key;
        if (o <= 0) { pin.el.classList.add('is-hidden'); return; }
        pin.el.classList.remove('is-hidden');
        pin.el.style.transform = `translate3d(${px(A[0]).toFixed(1)}px, ${py(A[1]).toFixed(1)}px, 0)`;
        pin.el.style.opacity = o >= 1 ? '' : o.toFixed(2);
      });
    };

    // arraste: graus por px = o ponto sob o cursor acompanha o movimento no centro da esfera
    const degPerPx = () => 180 / (Math.PI * Math.max(1, st.size / 2));
    let pid = null;
    let x0 = 0;
    let y0 = 0;
    let lastX = 0;
    let lastT = 0;
    let mode = 0; // 0 indefinido, 1 lateral (gira), −1 vertical (rolagem nativa)
    const startDrag = () => {
      st.dragging = true;
      st.vel = 0;
      wrap.classList.add('is-dragging');
    };
    // o arraste vale na esfera inteira (canvas e pins)
    sphere.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pid = e.pointerId;
      x0 = e.clientX; y0 = e.clientY; lastX = e.clientX; lastT = performance.now();
      mode = e.pointerType === 'mouse' ? 1 : 0;
      // captura já no pointerdown: o arraste continua fora do globo e o pointerup chega aqui mesmo fora da janela
      try { sphere.setPointerCapture(pid); } catch (err) { /* sem captura: valem os ouvintes do window abaixo */ }
      if (mode === 1) startDrag();
    });
    sphere.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      // botão já solto (o pointerup se perdeu fora da janela, por exemplo): encerra em vez de seguir girando
      if (e.pointerType === 'mouse' && e.buttons === 0) { end(e); return; }
      if (!mode) {
        const ddx = e.clientX - x0;
        const ddy = e.clientY - y0;
        if (Math.hypot(ddx, ddy) < 8) return;
        mode = Math.abs(ddx) > Math.abs(ddy) ? 1 : -1;
        if (mode === 1) startDrag();
      }
      if (mode !== 1) return;
      const now = performance.now();
      const d = (e.clientX - lastX) * degPerPx();
      st.drag += d;
      st.vel = st.vel * 0.6 + (d / (Math.max(1, now - lastT) / 1000)) * 0.4; // graus/s, suavizado
      lastX = e.clientX; lastT = now;
      st.dirty = true;
    });
    function end(e) {
      if (pid === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return;
      if (performance.now() - lastT > 80) st.vel = 0; // parou antes de soltar: sem inércia
      st.vel = clamp(st.vel, -720, 720);
      st.dragging = false;
      pid = null;
      mode = 0;
      wrap.classList.remove('is-dragging');
      if (e && e.pointerId !== undefined) { try { if (sphere.hasPointerCapture(e.pointerId)) sphere.releasePointerCapture(e.pointerId); } catch (err) { /* nada */ } }
    }
    // fim do arraste por qualquer caminho: soltar (no globo ou fora dele), cancelar, perder a captura, sair da janela
    // com o botão já solto (pointermove com buttons 0, acima) ou a janela perder o foco
    sphere.addEventListener('pointerup', end);
    sphere.addEventListener('pointercancel', end);
    sphere.addEventListener('lostpointercapture', end);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('pointermove', (e) => { if (pid !== null && e.pointerId === pid && e.pointerType === 'mouse' && e.buttons === 0) end(e); }, { passive: true });
    window.addEventListener('blur', () => end(null));
    sphere.addEventListener('dragstart', (e) => e.preventDefault());
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      st.vel = ((e.key === 'ArrowRight' ? 1 : -1) * 15) / FRICTION; // ~15° com a inércia
    });

    modules.push({
      measure: resize,
      read() {
        if (!st.visible) return;
        // giro pelo scroll: zero com o globo no meio da tela (o enquadramento do Figma); abaixo do meio ele chega
        // girado para a direita e, descendo a página, gira para a esquerda (subindo, volta); até ±SPIN/2
        const r = wrap.getBoundingClientRect();
        const H = vh();
        st.spinTarget = (SPIN / 2) * clamp((r.top + r.height / 2 - H / 2) / H, -1, 1);
      },
      write() {
        if (!st.visible || !st.size || !st.grads) return;
        if (!st.dragging && Math.abs(st.vel) > 0.3) {
          st.drag += st.vel * dt;
          st.vel *= Math.exp(-dt / FRICTION);
        } else if (!st.dragging) st.vel = 0;
        st.spin = follow(st.spin, st.spinTarget, 0.45);
        const lambda = BASE[0] + st.drag + st.spin;
        const key = lambda.toFixed(2);
        if (key === st.lastKey && !st.dirty) return;
        st.lastKey = key;
        st.dirty = false;
        setRotation(lambda, BASE[1]);
        draw();
      },
    });
  })();

  /* =========================================================
     NÚMEROS DA PRESENÇA — escada com o scroll (30/12, revisão)
     Mesma lógica e mesmos fatores da escada da fábrica (mcdia-feliz.js, [data-stairs]): deslocamento linear com o
     scroll, de quando o grupo entra pela base da tela (p = 0) até sair pelo topo (p = 1), com 0,75 do degrau por
     passagem. Na fábrica os degraus se aproximam; aqui, para nunca ficarem mais juntos que no Figma, o movimento é o
     mesmo mas termina nas posições do Figma (40 / 220 / 400): o 2º e o 3º número vêm mais abaixo (degrau de 180 + até
     0,75 × 180 × 0,5 = 67,5 px a mais por degrau) e sobem mais rápido que a página até assentarem com o grupo no meio
     da tela (p = 0,5); daí em diante ficam no lugar (o grupo inteiro ainda tem o parallax da Presença, abaixo).
     Antes, o deslocamento acabava com o topo do grupo a 55% da tela e quase todo ele acontecia com os números ainda
     invisíveis (entrada data-reveal), por isso parecia parado. Mobile: empilhados, sem escada. Movimento reduzido:
     já na posição.
     ========================================================= */
  (() => {
    const groups = [...document.querySelectorAll('[data-sb-stairs]')].map((g) => ({
      g, items: [...g.querySelectorAll('[data-sb-stair]')], top: 0, h: 0, last: '',
    }));
    if (!groups.length) return;
    const STEP = 180; // px do Figma entre os degraus (40 / 220 / 400)
    const APPROACH = 0.75; // o mesmo fator da fábrica (fração do degrau percorrida por passagem pela tela)
    const SETTLE = 0.5; // assenta com o grupo no meio da tela
    modules.push({
      measure() { groups.forEach((gr) => { gr.last = ''; }); },
      read() { groups.forEach((gr) => { const r = gr.g.getBoundingClientRect(); gr.top = r.top; gr.h = r.height; }); },
      write() {
        const H = vh();
        groups.forEach((gr) => {
          const flat = X.mobile || X.reduceMotion;
          if (!flat && (gr.top > H + 40 || gr.top + gr.h < -40)) return;
          const p = clamp((H - gr.top) / (H + gr.h));
          const k = flat ? 0 : Math.max(0, SETTLE - p) * APPROACH;
          const key = k.toFixed(4);
          if (key === gr.last) return;
          gr.last = key;
          gr.items.forEach((el, i) => {
            el.style.transform = k <= 0 ? '' : `translate3d(0, ${(i * STEP * u() * k).toFixed(2)}px, 0)`;
          });
        });
      },
    });
  })();

  /* =========================================================
     PRESENÇA — PARALLAX DE PROFUNDIDADE (30/12)
     Cada camada anda num ritmo próprio com o scroll, a partir do enquadramento do Figma com ela no meio da tela:
     deslocamento = −r × (distância do centro dela ao meio da tela). r > 0 anda mais devagar que a página (fica atrás),
     r < 0 anda mais rápido (vem para a frente).
     - marca-d'água XBRI: r = 0,2 (fundo, a mais lenta); globo: r = −0,05 (mais rápido, à frente da marca)
     - título "Presente em mais de 30 países": r = 0,08 (mais lento); números: r = −0,04 (mais rápido)
     Sem sobrepor: o título nunca chega a menos de ~38 px da esfera e globo e números só se afastam (contas no
     relatório de 30/12). Usa a propriedade translate (não transform), para não brigar com a entrada do globo, as
     linhas do título e a escada dos números; segue o scroll com a inércia leve do site (0,2 s). Mobile e movimento
     reduzido: parado.
     ========================================================= */
  (() => {
    const sec = document.querySelector('.sb-presenca');
    if (!sec) return;
    const layers = [
      ['.sb-presenca__mark', 0.2],
      ['.sb-presenca__title', 0.08],
      ['.sb-globe', -0.05],
      ['.sb-stats--presenca', -0.04],
    ].map(([sel, r]) => ({ el: sec.querySelector(sel), r, c: 0, y: 0, shown: 0, last: '' })).filter((l) => l.el);
    if (!layers.length) return;
    const st = { visible: false, off: true };
    modules.push({
      measure() { layers.forEach((l) => { l.last = ''; }); },
      read() {
        const r = sec.getBoundingClientRect();
        const H = vh();
        st.visible = r.bottom > -200 && r.top < H + 200;
        st.off = X.mobile || X.reduceMotion;
        if (!st.visible || st.off) return;
        layers.forEach((l) => {
          const b = l.el.getBoundingClientRect();
          l.c = b.top + b.height / 2 - l.shown - H / 2; // centro sem o deslocamento já aplicado
          l.y = -l.r * l.c;
        });
      },
      write() {
        if (st.off) {
          layers.forEach((l) => { if (l.last !== 'off') { l.last = 'off'; l.shown = 0; l.el.style.translate = ''; } });
          return;
        }
        if (!st.visible) return;
        layers.forEach((l) => {
          l.shown = follow(l.shown, l.y, 0.2);
          if (Math.abs(l.y - l.shown) < 0.05) l.shown = l.y;
          const key = l.shown.toFixed(1);
          if (key === l.last) return;
          l.last = key;
          l.el.style.translate = `0 ${key}px`;
        });
      },
    });
  })();

  /* =========================================================
     FAIXA DAS FOTOS DA FÁBRICA — anda com o scroll, sem prender a seção
     Enquanto a faixa atravessa a tela (p de 0, entrando pela base, a 1, saindo pelo topo) ela vai da direita
     para a esquerda: com p = 0,15 fica como no Figma (primeira foto na margem do grid) e com p = 0,85 a
     terceira foto termina na margem direita do grid; assim as três passam à vista. Subindo, volta.
     Por dentro, cada foto anda um pouco no sentido contrário (parallax lateral).
     ========================================================= */
  (() => {
    const strip = document.querySelector('[data-strip]');
    if (!strip) return;
    const track = strip.querySelector('[data-strip-track]');
    const imgs = [...track.querySelectorAll('img')];
    const P0 = 0.15;
    const P1 = 0.85;
    const st = { top: 0, h: 0, travel: 0, last: '' };
    modules.push({
      measure() { st.travel = Math.max(0, track.scrollWidth - strip.clientWidth); st.last = ''; },
      read() { const r = strip.getBoundingClientRect(); st.top = r.top; st.h = r.height; },
      write() {
        const H = vh();
        if (st.top > H + 50 || st.top + st.h < -50) return;
        const p = clamp((H - st.top) / (H + st.h));
        const x = -st.travel * ((p - P0) / (P1 - P0));
        const key = x.toFixed(1);
        if (key === st.last) return;
        st.last = key;
        track.style.transform = `translate3d(${key}px, 0, 0)`;
        const ix = 0.055 * 620 * u() * (2 * p - 1);
        imgs.forEach((img) => { img.style.transform = `translate3d(${ix.toFixed(2)}px, 0, 0) scale(1.12)`; });
      },
    });
  })();

  /* =========================================================
     ESPORTE — barras, troca automática, clique e pausa (mesma lógica do destaque do Blog, blog.js)
     A barra ativa enche em vermelho (#E3151A) em 5 s; ao completar, passa para a próxima foto. Clicar numa
     barra mostra aquela foto e reinicia o tempo. Com o mouse sobre as barras o tempo congela e continua de
     onde parou ao sair. Fora da tela ou com a aba escondida, para. Muda só a foto de fundo e a legenda.
     ========================================================= */
  const sportShared = { go: null, dx: 0 };
  (() => {
    const sp = document.querySelector('[data-sport]');
    if (!sp) return;
    const TIME = 5000;
    const imgs = [...sp.querySelectorAll('[data-sport-img]')];
    const caps = [...sp.querySelectorAll('[data-sport-caption]')];
    const bars = [...sp.querySelectorAll('[data-sport-bar]')];
    const n = imgs.length;
    if (!n) return;
    sp.style.setProperty('--sport-time', `${TIME / 1000}s`);
    let current = 0;
    let timer = 0;
    let prevTimer = 0;
    let started = false;
    let inView = false;
    let paused = true;
    let hold = false;
    let remaining = TIME;
    const progressOf = (i) => bars[i].querySelector('.sb-sport__progress');
    const restartBar = (i) => {
      remaining = TIME;
      bars.forEach((b, k) => {
        const p = b.querySelector('.sb-sport__progress');
        if (p) { p.style.transition = ''; p.style.transform = ''; }
        b.classList.remove('is-active');
        b.setAttribute('aria-current', k === i ? 'true' : 'false');
      });
      void bars[i].offsetWidth;
      bars[i].classList.add('is-active');
    };
    const schedule = () => {
      clearTimeout(timer);
      if (paused || hold || X.reduceMotion) return;
      timer = setTimeout(() => show((current + 1) % n), remaining);
    };
    const freeze = () => {
      clearTimeout(timer);
      const p = progressOf(current);
      if (!p) return;
      const v = clamp(new DOMMatrixReadOnly(getComputedStyle(p).transform).a || 0);
      p.style.transition = 'none';
      p.style.transform = `scaleX(${v})`;
      remaining = Math.max(0, TIME * (1 - v));
    };
    const resume = () => {
      const p = progressOf(current);
      if (p) {
        void p.offsetWidth;
        p.style.transition = `transform ${remaining}ms linear`;
        p.style.transform = 'scaleX(1)';
      }
      schedule();
    };
    const run = () => { if (hold) freeze(); else schedule(); };
    const show = (i) => {
      if (i !== current) {
        const prev = current;
        imgs.forEach((im, k) => { im.classList.toggle('is-active', k === i); im.classList.toggle('is-prev', k === prev); });
        clearTimeout(prevTimer);
        prevTimer = setTimeout(() => imgs[prev].classList.remove('is-prev'), 1300);
        caps.forEach((c, k) => { c.classList.toggle('is-active', k === i); c.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
        current = i;
      }
      restartBar(i);
      run();
    };
    bars.forEach((b, i) => b.addEventListener('click', () => { if (started) show(i); }));
    sportShared.go = (dir) => { if (started) show((current + dir + n) % n); };
    const nav = sp.querySelector('.sb-sport__nav');
    if (nav && !X.reduceMotion) {
      nav.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        hold = true;
        if (started && !paused) freeze();
      });
      nav.addEventListener('pointerleave', () => {
        if (!hold) return;
        hold = false;
        if (started && !paused) resume();
      });
    }
    const setPaused = (p) => {
      if (p === paused) return;
      paused = p;
      if (!started) return;
      if (paused) { clearTimeout(timer); bars.forEach((b) => b.classList.remove('is-active')); } else { restartBar(current); run(); }
    };
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      setPaused(!inView || document.hidden);
    }, { threshold: 0.2 }).observe(sp);
    document.addEventListener('visibilitychange', () => setPaused(!inView || document.hidden));
    X.onReady(() => {
      started = true;
      if (X.reduceMotion) { bars[0].classList.add('is-active'); return; }
      if (!paused) { restartBar(current); run(); }
    });
  })();

  /* =========================================================
     ESPORTE — crescimento com o scroll (blog.js, "DESTAQUE ROTATIVO — crescimento com o scroll")
     1. o quadro (1460 × 707) sobe com a página e começa a crescer quando está quase todo na tela; a foto passa
        aos poucos de "andando com o quadro" para fixa na tela;
     2. no meio da tela o palco prende só pelo tempo de terminar o crescimento (até a tela inteira);
     3. em tela cheia o palco solta: a foto sobe com a página num parallax leve e a seção seguinte entra.
     Subindo, o caminho volta igual. Título, texto e barras ficam na base do recorte, a 140 da esquerda da tela.
     ========================================================= */
  (() => {
    const sp = document.querySelector('[data-sport]');
    if (!sp) return;
    const track = sp.querySelector('[data-sport-track]');
    const stage = sp.querySelector('[data-sport-stage]');
    const frame = sp.querySelector('[data-sport-frame]');
    const layer = sp.querySelector('[data-sport-layer]');
    const media = sp.querySelector('[data-sport-media]');
    const ui = sp.querySelector('[data-sport-ui]');
    const content = ui.querySelector('.sb-sport__content');
    const PRE = 0.42;
    const PIN = 0.5;
    const APPROACH = 0.1;
    const RELEASE = 0.18;
    const m = { T: 0, H: 0, W: 0, bx: 0, bw: 0, bh: 0, A: 0, D: 0, pad: 0 };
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
        const still = X.reduceMotion;
        m.A = still ? 0 : PRE * m.H;
        m.D = still ? 0 : PIN * m.H;
        content.style.left = '';
        content.style.right = '';
        m.pad = parseFloat(getComputedStyle(content).left) || 0;
        track.style.height = `${(m.bh + m.D).toFixed(1)}px`;
        stage.style.top = `${m.T.toFixed(1)}px`;
        layer.style.height = `${m.H}px`;
        sp.style.paddingBottom = still ? '' : `${m.T.toFixed(1)}px`;
        last = '';
      },
      read() {
        const r = track.getBoundingClientRect();
        tr = r.top;
        visible = r.bottom + m.T + m.H > 0 && r.top - m.T < m.H;
      },
      write() {
        if (!visible) return;
        const { T, H, W, bx, bw, bh, A, D } = m;
        const s = tr - T;
        const o = s > 0 ? s : (s < -D ? s + D : 0);
        const lift = Math.max(0, o);
        const g = A + D ? sine(clamp((A - s) / (A + D))) : 1;
        const right = W - bx - bw;
        const ct = (T + lift) * (1 - g);
        const cr = right * (1 - g);
        const cb = (H - T - bh - lift) * (1 - g);
        const cl = bx * (1 - g);
        let y = 0;
        if (s > 0) y = s * (1 - APPROACH) * (1 - g);
        else if (s < -D) y = (-D - s) * RELEASE;
        const dx = sportShared.dx;
        const key = `${g.toFixed(4)}|${y.toFixed(1)}|${lift.toFixed(1)}|${dx.toFixed(1)}`;
        if (key === last) return;
        last = key;
        layer.style.top = `${(-T - lift).toFixed(2)}px`;
        layer.style.clipPath = `inset(${ct.toFixed(2)}px ${cr.toFixed(2)}px ${Math.max(0, cb).toFixed(2)}px ${cl.toFixed(2)}px)`;
        media.style.transform = `translate3d(${dx.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        ui.style.left = `${cl.toFixed(2)}px`;
        ui.style.width = `${(W - cl - cr).toFixed(2)}px`;
        ui.style.top = `${(ct - T - lift).toFixed(2)}px`;
        ui.style.height = `${(H - ct - cb).toFixed(2)}px`;
        content.style.left = `${(m.pad + bx - cl).toFixed(2)}px`;
        content.style.right = `${(m.pad + right - cr).toFixed(2)}px`;
      },
    });
  })();

  /* =========================================================
     ESPORTE — arrastar para os lados troca a foto (blog.js): para a esquerda vai à próxima, para a direita
     volta à anterior (em ciclo). A foto desliza com resistência e inércia (até 28) e volta ao centro ao soltar.
     ========================================================= */
  (() => {
    const sp = document.querySelector('[data-sport]');
    if (!sp || X.reduceMotion) return;
    let pid = null;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let mode = 0;
    let dragging = false;
    const RESIST = 0.18;
    const MAX = () => 28 * u();
    const threshold = () => Math.max(40, 70 * u());
    const FOLLOW = 0.12;
    const curve = X.ease.quartOut;
    let back = null;
    X.onFrame((fdt) => {
      if (dragging) {
        const target = MAX() * Math.tanh((dx * RESIST) / MAX());
        sportShared.dx += (target - sportShared.dx) * (1 - Math.exp(-fdt / FOLLOW));
      } else if (back) {
        back.t = Math.min(1, back.t + fdt / back.dur);
        sportShared.dx = back.from * (1 - curve(back.t));
        if (back.t >= 1) { back = null; sportShared.dx = 0; }
      }
    });
    const finish = (commit) => {
      if (pid === null) return;
      const swap = commit && mode === 1 && Math.abs(dx) > threshold() && sportShared.go;
      if (swap) sportShared.go(dx < 0 ? 1 : -1);
      if (sportShared.dx) back = { from: sportShared.dx, t: 0, dur: swap ? 1.2 : 1.0 };
      sp.classList.remove('is-dragging');
      dragging = false;
      pid = null;
      mode = 0;
    };
    sp.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.sb-sport__nav, a, button')) return;
      if (!e.target.closest('[data-sport-layer], .sb-sport__ui')) return;
      pid = e.pointerId; x0 = e.clientX; y0 = e.clientY; dx = 0; mode = 0;
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const ddx = e.clientX - x0;
      const ddy = e.clientY - y0;
      if (!mode && Math.hypot(ddx, ddy) > 8) {
        mode = Math.abs(ddx) > Math.abs(ddy) ? 1 : -1;
        if (mode === 1) { dragging = true; back = null; sp.classList.add('is-dragging'); }
      }
      if (mode === 1) { dx = ddx; if (e.cancelable) e.preventDefault(); }
    }, { passive: false });
    window.addEventListener('pointerup', (e) => { if (e.pointerId === pid) finish(true); });
    window.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) finish(mode === 1); });
    sp.addEventListener('dragstart', (e) => e.preventDefault());
  })();

  /* =========================================================
     NOSSOS MODELOS — carrossel infinito
     Os pneus têm 496 (destaque e laterais iguais); os vizinhos, a cada 768 (272 entre as bordas), ficam a 40%, como no Figma. A posição é contínua:
     arrastar (mouse ou toque, só quando o gesto é lateral) move os pneus junto com o cursor; ao soltar, a
     inércia projeta a posição e ela encaixa no pneu mais próximo (desaceleração exponencial, 0,2 s).
     Setas e teclado (setas, com o foco no carrossel) passam um por vez; clicar num vizinho leva a ele.
     O loop é infinito: os pneus se reposicionam em volta do centro. Nome, texto e botão trocam (saem e entram
     em dissolve) quando o pneu do centro muda.
     ========================================================= */
  (() => {
    const box = document.querySelector('[data-carousel]');
    if (!box) return;
    const stageEl = box.querySelector('[data-carousel-stage]');
    const slides = [...box.querySelectorAll('[data-carousel-slide]')];
    const textEl = box.querySelector('[data-carousel-text]');
    const nameEl = box.querySelector('[data-carousel-name]');
    const descEl = box.querySelector('[data-carousel-desc]');
    const linkEl = box.querySelector('[data-carousel-link]');
    const n = slides.length;
    if (!n) return;
    const SPACING = 768; // px do Figma entre os centros dos pneus (496 + 272; 30/12, antes 820)
    const TAU = 0.2;
    const st = { pos: 0, target: 0, vel: 0, dragging: false, visible: false, active: 0, lastKey: '' };
    const wrapD = (d) => ((((d + n / 2) % n) + n) % n) - n / 2; // distância em (−n/2, n/2]
    let swapTimer = 0;
    // o botão entra na mesma troca do texto, em cascata (caixa própria, para não mexer na transição do hover)
    const cta = document.createElement('div');
    cta.className = 'sb-model__cta';
    linkEl.parentNode.insertBefore(cta, linkEl);
    cta.appendChild(linkEl);
    const setInfo = (i) => {
      const s = slides[i];
      clearTimeout(swapTimer);
      if (X.reduceMotion) {
        nameEl.textContent = s.dataset.name; descEl.textContent = s.dataset.desc; linkEl.href = s.dataset.href || '#';
        return;
      }
      textEl.classList.add('is-out');
      cta.classList.add('is-out');
      swapTimer = setTimeout(() => {
        nameEl.textContent = s.dataset.name;
        descEl.textContent = s.dataset.desc;
        linkEl.href = s.dataset.href || '#';
        linkEl.setAttribute('aria-label', `Conhecer o modelo ${s.dataset.name}`);
        void textEl.offsetWidth;
        textEl.classList.remove('is-out');
        cta.classList.remove('is-out');
      }, 260);
    };
    slides.forEach((s, i) => {
      s.setAttribute('role', 'group');
      s.setAttribute('aria-roledescription', 'slide');
      s.setAttribute('aria-label', `${i + 1} de ${n}: ${s.dataset.name}`);
      const img = s.querySelector('img');
      if (img) img.alt = `Pneu ${s.dataset.name}`;
    });
    linkEl.setAttribute('aria-label', `Conhecer o modelo ${slides[0].dataset.name}`);
    const goBy = (k) => { st.target = Math.round(st.target) + k; };
    box.querySelector('[data-carousel-prev]').addEventListener('click', () => goBy(-1));
    box.querySelector('[data-carousel-next]').addEventListener('click', () => goBy(1));
    stageEl.tabIndex = 0;
    stageEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goBy(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goBy(1); }
    });

    new IntersectionObserver((entries) => { st.visible = entries[0].isIntersecting; }, { rootMargin: '100px 0px' }).observe(stageEl);

    // arraste
    let pid = null;
    let x0 = 0;
    let y0 = 0;
    let p0 = 0;
    let lastX = 0;
    let lastT = 0;
    let mode = 0;
    let moved = false;
    const unitPx = () => SPACING * u();
    stageEl.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('button, a')) return;
      pid = e.pointerId;
      x0 = e.clientX; y0 = e.clientY; lastX = e.clientX; lastT = performance.now();
      p0 = st.pos; moved = false;
      mode = e.pointerType === 'mouse' ? 1 : 0;
      if (mode === 1) { st.dragging = true; st.vel = 0; stageEl.classList.add('is-dragging'); stageEl.setPointerCapture(pid); }
    });
    stageEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const ddx = e.clientX - x0;
      const ddy = e.clientY - y0;
      if (!mode) {
        if (Math.hypot(ddx, ddy) < 8) return;
        mode = Math.abs(ddx) > Math.abs(ddy) ? 1 : -1;
        if (mode === 1) { st.dragging = true; st.vel = 0; stageEl.classList.add('is-dragging'); try { stageEl.setPointerCapture(pid); } catch (err) { /* sem captura */ } }
      }
      if (mode !== 1) return;
      if (Math.abs(ddx) > 4) moved = true;
      const now = performance.now();
      const d = -(e.clientX - lastX) / unitPx();
      st.vel = st.vel * 0.6 + (d / (Math.max(1, now - lastT) / 1000)) * 0.4; // pneus/s
      lastX = e.clientX; lastT = now;
      st.pos = p0 - ddx / unitPx();
      st.target = st.pos;
    });
    function end(e) {
      if (pid === null || (e && e.pointerId !== undefined && e.pointerId !== pid)) return;
      pid = null;
      stageEl.classList.remove('is-dragging');
      if (mode === 1 && st.dragging) {
        if (performance.now() - lastT > 90) st.vel = 0;
        const v = clamp(st.vel, -6, 6);
        // projeção da inércia (~0,22 s) e encaixe no pneu mais próximo, no máximo 2 pneus de uma vez
        let t = Math.round(st.pos + v * 0.22);
        t = clamp(t, Math.round(st.pos) - 2, Math.round(st.pos) + 2);
        if (moved && t === Math.round(p0) && Math.abs(st.pos - p0) > 0.12) t = Math.round(p0) + (st.pos > p0 ? 1 : -1); // um arraste curto já passa
        st.target = t;
      }
      st.dragging = false;
      mode = 0;
    };
    stageEl.addEventListener('pointerup', end);
    stageEl.addEventListener('pointercancel', end);
    stageEl.addEventListener('dragstart', (e) => e.preventDefault());
    // clicar num pneu vizinho leva a ele (sem ser arraste)
    slides.forEach((s, i) => s.addEventListener('click', () => {
      if (moved) return;
      const d = Math.round(wrapD(i - st.pos));
      if (d) st.target = Math.round(st.target) + d;
    }));

    modules.push({
      measure() { st.lastKey = ''; },
      write() {
        if (!st.visible && st.lastKey) return;
        if (!st.dragging) {
          st.pos = follow(st.pos, st.target, TAU);
          if (Math.abs(st.target - st.pos) < 0.0005) st.pos = st.target;
        }
        const active = ((Math.round(st.pos) % n) + n) % n;
        if (active !== st.active) { st.active = active; setInfo(active); }
        const key = st.pos.toFixed(4);
        if (key === st.lastKey) return;
        st.lastKey = key;
        const k = unitPx();
        slides.forEach((s, i) => {
          const d = wrapD(i - st.pos);
          const ad = Math.abs(d);
          s.style.visibility = ad > 2.2 ? 'hidden' : '';
          s.style.transform = `translate3d(${(d * k).toFixed(2)}px, 0, 0)`;
          s.style.opacity = (1 - 0.6 * Math.min(1, ad)).toFixed(3);
          s.style.cursor = ad > 0.5 ? 'pointer' : '';
          s.setAttribute('aria-hidden', ad > 0.5 ? 'true' : 'false');
        });
      },
    });
  })();

  /* =========================================================
     RESPONSABILIDADE SOCIAL — parallax leve das fotos dos banners (a foto desce por dentro enquanto o banner
     atravessa a tela, ±2,4% da altura). O zoom out do hover é do CSS (sobre.css).
     ========================================================= */
  (() => {
    const items = [...document.querySelectorAll('[data-rso-pan]')].map((el) => ({ el, top: 0, h: 0 }));
    if (!items.length) return;
    const A = 0.024;
    modules.push({
      read() { items.forEach((it) => { const r = it.el.getBoundingClientRect(); it.top = r.top; it.h = r.height; }); },
      write() {
        const H = vh();
        items.forEach((it) => {
          if (it.top > H + 40 || it.top + it.h < -40) return;
          const p = clamp((H - it.top) / (H + it.h));
          it.el.style.transform = `translate3d(0, ${(A * it.h * (2 * p - 1)).toFixed(2)}px, 0)`;
        });
      },
    });
  })();

  /* ---------------- ciclo ---------------- */
  const measureAll = () => modules.forEach((mod) => mod.measure && mod.measure());
  const tick = () => {
    modules.forEach((mod) => mod.read && mod.read());
    modules.forEach((mod) => mod.write && mod.write());
  };
  measureAll();
  X.onFrame(tick);
  let rz = 0;
  X.onResize(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measureAll); });
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(measureAll);
  window.addEventListener('load', measureAll);
  root.classList.add('has-sobre');
})();
