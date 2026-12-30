/* =========================================================
   XBRI · Parceria UNICEF — movimento da página
   Depende de main.js (window.XBRI: escala, Lenis, easings, quadro a quadro).
   - palavra "unicef" vazada que amplia com o scroll e revela o banner "Cuidar"
   - títulos que sobem por linha
   - parallax das imagens
   - letreiro e galeria em loop horizontal, guiados pelo sentido do scroll
   - blocos em escada que se alinham com o scroll
   - trilho horizontal das áreas
   - esfumaçado na entrada e na saída dos blocos de cor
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

  // cubic-bezier(x1, y1, x2, y2) para curvas ligadas ao scroll
  const bezier = (x1, y1, x2, y2) => {
    const cx = 3 * x1; const bx = 3 * (x2 - x1) - cx; const ax = 1 - cx - bx;
    const cy = 3 * y1; const by = 3 * (y2 - y1) - cy; const ay = 1 - cy - by;
    const sx = (t) => ((ax * t + bx) * t + cx) * t;
    const sy = (t) => ((ay * t + by) * t + cy) * t;
    const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let t = x;
      for (let i = 0; i < 8; i += 1) {
        const e = sx(t) - x;
        const d = dx(t);
        if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      return sy(clamp(t));
    };
  };

  /* ---------------- sentido do scroll ---------------- */
  let scrollDir = 1; // 1 = descendo, -1 = subindo (mantém o último sentido)
  let lastY = X.scrollY();
  X.onScroll((y) => {
    if (y > lastY + 0.5) scrollDir = 1;
    else if (y < lastY - 0.5) scrollDir = -1;
    lastY = y;
  });

  const modules = [];
  const hs = { p: 0, travel: 0 }; // progresso do trilho horizontal das áreas (lido pelo parallax dos cards)

  /* =========================================================
     TÍTULOS EM LINHAS: cada palavra sobe dentro de uma máscara; cascata por linha
     ========================================================= */
  (() => {
    const els = [...document.querySelectorAll('[data-lines]')];
    els.forEach((el) => {
      const text = el.textContent.trim().replace(/\s+/g, ' ');
      el.setAttribute('aria-label', text);
      el.textContent = '';
      text.split(' ').forEach((w, i, arr) => {
        const mask = document.createElement('span');
        mask.className = 'lines__word';
        mask.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.className = 'lines__inner';
        inner.textContent = w;
        mask.appendChild(inner);
        el.appendChild(mask);
        if (i < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        let line = -1;
        let top = null;
        el.querySelectorAll('.lines__word').forEach((w) => {
          if (top === null || Math.abs(w.offsetTop - top) > 2) { top = w.offsetTop; line += 1; }
          w.firstChild.style.transitionDelay = (0.2 + line * 0.1).toFixed(2) + 's';
        });
        el.classList.add('is-in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
  })();

  /* =========================================================
     CITAÇÕES: a cor escura (text/default) preenche o cinza claro (text/muted) como uma máscara
     em Z, acompanhando a leitura: varre cada linha da esquerda para a direita, em velocidade
     constante e com borda suave, e desce para a linha de baixo. Começa com a citação inteira
     em cinza claro e termina com ela inteira escura quando chega a 15% da tela, seguindo a rolagem
     com um leve atraso (a leitura aparece mesmo numa rolagem rápida).
     ========================================================= */
  (() => {
    const FROM = [188, 188, 188]; // text/muted
    const TO = [51, 51, 51]; // text/default
    const EDGE = 90; // largura da borda suave da máscara, em px do Figma
    // 24/12 (pedido do Wesley): o preenchimento começa antes e termina com a citação inteira preenchida
    // antes de ela chegar ao topo: começa com o topo da citação a 78% da altura da tela (antes 65%) e
    // termina quando o fim da citação passa por 42% da tela (antes: topo da citação a 15%)
    const START = 0.78;
    const END = 0.42; // posição do FIM da citação ao terminar
    const LAG = 0.2; // a máscara segue a rolagem com um leve atraso (s): numa rolagem rápida a leitura
    // ainda aparece como uma varredura curta, e ela alcança a rolagem logo em seguida
    let fdt = 1 / 60;
    X.onFrame((d) => { fdt = d || 1 / 60; });
    const quotes = [...document.querySelectorAll('[data-fill]')].map((p) => {
      const text = p.textContent;
      p.setAttribute('aria-label', text.trim());
      p.textContent = '';
      const chars = [];
      // palavras inteiras sem quebra; cada letra num span para receber a cor
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { p.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span');
        w.className = 'fill__word';
        w.setAttribute('aria-hidden', 'true');
        [...part].forEach((ch) => {
          const c = document.createElement('span');
          c.textContent = ch;
          w.appendChild(c);
          chars.push({ el: c, pos: 0, t: -1 });
        });
        p.appendChild(w);
      });
      return { p, chars, total: 1, top: 0, h: 0, last: -1, shown: 0 };
    });
    if (!quotes.length) return;
    const mix = (t) => `rgb(${FROM.map((f, i) => Math.round(f + (TO[i] - f) * t)).join(',')})`;

    // posição de cada letra no "percurso em Z": soma das larguras das linhas anteriores + x na linha
    const measure = () => {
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
        lines.sort((x, y) => x.top - y.top);
        let acc = 0;
        lines.forEach((l) => { l.offset = acc; acc += l.right - l.left; });
        q.total = Math.max(1, acc);
        q.chars.forEach((c) => { c.pos = c.line.offset + (c.el.offsetLeft - c.line.left) + c.el.offsetWidth / 2; });
        q.last = -1;
      });
    };

    modules.push({
      measure,
      read() { quotes.forEach((q) => { const r = q.p.getBoundingClientRect(); q.top = r.top; q.h = r.height; }); },
      write() {
        const H = vh();
        const edge = EDGE * u();
        quotes.forEach((q) => {
          const span = Math.max(H * 0.25, H * START - (H * END - q.h)); // percurso do topo da citação, do início ao fim
          const target = clamp((H * START - q.top) / span);
          // fora da tela a máscara já fica no ponto da rolagem
          if (q.top > H + 40 || q.top + q.h < -40) { q.shown = target; return; }
          q.shown += (target - q.shown) * (1 - Math.exp(-fdt / LAG));
          if (Math.abs(target - q.shown) < 0.002) q.shown = target;
          // frente da máscara: do início da primeira letra até depois da última (com a borda)
          const front = (q.total + edge) * q.shown;
          const key = Math.round(front);
          if (key === q.last) return;
          q.last = key;
          q.chars.forEach((c) => {
            const t = clamp((front - c.pos) / edge);
            const tq = Math.round(t * 50) / 50;
            if (tq === c.t) return;
            c.t = tq;
            c.el.style.color = tq >= 1 ? 'var(--gray-800)' : (tq <= 0 ? '' : mix(tq));
          });
        });
      },
    });
  })();

  /* =========================================================
     PALAVRA "UNICEF" → BANNER CUIDAR
     O banner fica por baixo de uma camada branca com a palavra vazada (as letras mostram
     a mesma imagem do banner). Com o palco fixo, a palavra amplia a partir da haste do "i"
     (curva lenta no início e rápida no fim) até o banner ocupar a tela; os textos do banner
     sobem no fim do zoom. A foto segue num zoom out leve até o palco soltar, sem pausa parada
     (30/12: com o texto à vista, o palco fica preso um pouco mais antes de soltar).
     O zoom começa quando a palavra está centralizada na vertical da tela.
     ========================================================= */
  (() => {
    const zoom = document.querySelector('[data-zoom]');
    if (!zoom) return;
    const sticky = zoom.querySelector('.zoom__sticky');
    const veil = zoom.querySelector('[data-zoom-veil]');
    const word = zoom.querySelector('[data-zoom-word]');
    const probe = zoom.querySelector('[data-zoom-probe]');
    const probeI = zoom.querySelector('[data-zoom-i]');
    const lead = zoom.querySelector('[data-zoom-lead]');
    const banner = zoom.querySelector('[data-zoom-banner]');
    const bannerImg = zoom.querySelector('[data-zoom-banner-media] img');
    const bannerWords = banner.querySelector('[data-split-group]');
    const bannerText = banner.querySelector('.banner__text--cuidar');
    const smoke = zoom.querySelector('[data-zoom-smoke]');
    const curve = bezier(0.75, 0, 0.67, 1);
    // distâncias em telas de rolagem, como no McDia Feliz: o percurso do palco tem 2,80 telas no desktop e
    // 2,70 no mobile (30/12, a pedido do Wesley; antes 1,90 nos dois); a palavra termina de ampliar em 1,17 tela,
    // os textos do banner sobem a partir de 0,99 e a frase de cima sai em 0,21 (como antes); o resto (1,63 tela
    // no desktop e 1,53 no mobile; antes 0,73) é o banner com o texto, em zoom out leve, antes de soltar
    const ZOOM_VH = 1.17;
    const TEXT_VH = 0.99;
    const LEAD_VH = 0.21;
    // zoom out da foto por tela de rolagem: o mesmo ritmo de antes (1,1 → 1 em 1,90 tela), agora até o fim
    // do percurso mais longo (a foto parte um pouco mais ampliada e chega a 1 quando o palco solta)
    const ZO_VH = 0.1 / 1.9;
    let ZOOM_END = 0.78; // frações do percurso (recalculadas em measure)
    let TEXT_IN = 0.66;
    let LEAD_END = 0.14;

    // marcador da linha de base do texto
    const base = document.createElement('span');
    base.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    probe.insertBefore(base, probe.firstChild);

    const m = { cx: 0, cy: 0, sMax: 40, len: 1, off: 0, screens: 1.9 };
    const st = { p: 0, top: 0, bottom: 0, textIn: false, s: -1 };

    const measure = () => {
      const sr = sticky.getBoundingClientRect();
      const pr = probe.getBoundingClientRect();
      const br = base.getBoundingClientRect();
      const ir = probeI.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(probe).fontSize); // tamanho da palavra no grid atual (desktop ou mobile)
      const x = pr.left - sr.left;
      const y = br.top - sr.top;
      word.setAttribute('x', x.toFixed(2));
      word.setAttribute('y', y.toFixed(2));
      // haste do "i": desenhada no canvas com a mesma fonte da página e medida pixel a pixel
      // (a linha lida fica na altura das minúsculas, abaixo do pingo)
      const font = `300 ${fs}px ${getComputedStyle(probe).fontFamily}`;
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(fs * 0.8);
      cv.height = Math.ceil(fs * 1.4);
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.font = font;
      const xh = ctx.measureText('x').actualBoundingBoxAscent || fs * 0.5;
      const ox = fs * 0.2;
      const oy = fs * 1.1;
      ctx.fillStyle = '#000';
      ctx.fillText('i', ox, oy);
      const row = Math.round(oy - xh * 0.35);
      const data = ctx.getImageData(0, row, cv.width, 1).data;
      let l = -1;
      let r = -1;
      for (let i = 0; i < cv.width; i += 1) {
        if (data[i * 4 + 3] > 127) { if (l < 0) l = i; r = i; }
      }
      const stemC = l >= 0 ? (l + r + 1) / 2 - ox : fs * 0.03;
      const stem = Math.max(1, (l >= 0 ? r - l + 1 : fs * 0.06) * 0.9);
      m.cx = ir.left - sr.left + stemC;
      m.cy = y - xh / 2;
      const W = sticky.clientWidth;
      const H = vh(); // área visível do palco (o respiro de baixo só aparece depois que ele solta)
      m.sMax = 1.06 * Math.max(2 * Math.max(m.cx, W - m.cx) / stem, 2 * Math.max(m.cy, H - m.cy) / (xh * 0.9));
      m.len = Math.max(1, zoom.offsetHeight - sticky.offsetHeight);
      m.screens = m.len / H; // percurso em telas
      ZOOM_END = Math.min(1, (ZOOM_VH * H) / m.len);
      TEXT_IN = Math.min(1, (TEXT_VH * H) / m.len);
      LEAD_END = Math.min(1, (LEAD_VH * H) / m.len);
      // o zoom começa quando o meio da palavra (altura das minúsculas) chega ao meio da tela:
      // se a palavra ainda está abaixo do meio quando o palco prende, o palco prende mais acima (top negativo);
      // se já passou do meio, o zoom começa um pouco antes de o palco prender
      // (sem subir mais do que o respiro de baixo do palco, para ele continuar cobrindo a tela)
      m.off = Math.max(H / 2 - m.cy, H - sticky.offsetHeight);
      const top = Math.min(0, m.off);
      sticky.style.top = `${top.toFixed(2)}px`;
      // composição do banner no meio da tela com o palco preso (29/12, como no McDia Feliz) e altura real do
      // descritivo, para o bloco título + 20 + descritivo ficar centralizado na vertical (só o desktop usa)
      sticky.style.setProperty('--zoom-shift', `${(-top).toFixed(2)}px`);
      if (bannerText) banner.style.setProperty('--cuidar-text-h', `${bannerText.offsetHeight}px`);
      st.s = -1;
    };

    const setText = (on) => {
      if (on === st.textIn) return;
      st.textIn = on;
      banner.classList.toggle('is-in', on);
      if (bannerWords) bannerWords.classList.toggle('is-split-in', on);
    };

    modules.push({
      measure,
      read() {
        const r = zoom.getBoundingClientRect();
        st.top = r.top;
        st.bottom = r.bottom;
        st.p = clamp((m.off - r.top) / m.len);
      },
      write() {
        if (st.bottom < -10 || st.top > vh() + 10) return;
        const { p } = st;
        // 1) a palavra amplia (só redesenha a máscara quando a escala muda)
        const zt = clamp(p / ZOOM_END);
        const s = 1 + (m.sMax - 1) * curve(zt);
        if (Math.abs(s - st.s) > 1e-4) {
          st.s = s;
          word.setAttribute('transform', `matrix(${s.toFixed(4)} 0 0 ${s.toFixed(4)} ${(m.cx * (1 - s)).toFixed(2)} ${(m.cy * (1 - s)).toFixed(2)})`);
        }
        veil.style.visibility = zt >= 1 ? 'hidden' : 'visible';
        // 2) a frase sai
        const lt = X.ease.cubicOut(clamp(p / LEAD_END));
        lead.style.opacity = (1 - lt).toFixed(3);
        lead.style.transform = `translate3d(0, ${(-40 * u() * lt).toFixed(2)}px, 0)`;
        // 3) a foto do banner faz um zoom out contínuo até o palco soltar (nada fica parado)
        bannerImg.style.transform = `scale(${(1 + ZO_VH * m.screens * (1 - p)).toFixed(4)})`;
        // 4) textos do banner
        if (p > TEXT_IN) setText(true);
        else if (p < TEXT_IN - 0.08) setText(false);
        // 5) saída para o branco
        smoke.style.opacity = clamp((vh() - st.bottom) / (320 * u())).toFixed(3);
      },
    });
  })();

  /* =========================================================
     TRILHO HORIZONTAL DAS ÁREAS (o bloco fica fixo enquanto os cards correm)
     ========================================================= */
  (() => {
    const sec = document.querySelector('[data-hscroll]');
    if (!sec) return;
    const sticky = sec.querySelector('[data-hscroll-sticky]');
    const track = sec.querySelector('[data-hscroll-track]');
    const m = { travel: 0, dist: 1, top: 0 };
    let p = 0;
    let visible = true;
    modules.push({
      measure() {
        // --hs-extra: o trilho corre além do último card até os últimos cards começarem na margem
        // esquerda da coluna (como no início); --hs-hold: rolagem com o trilho parado no fim
        const cs = getComputedStyle(sec);
        const extra = (parseFloat(cs.getPropertyValue('--hs-extra')) || 0) * u();
        const hold = (parseFloat(cs.getPropertyValue('--hs-hold')) || 0) * u();
        m.travel = Math.max(0, track.scrollWidth - track.clientWidth) + extra;
        hs.travel = m.travel;
        m.dist = Math.max(1, sec.offsetHeight - sticky.offsetHeight - hold);
        m.top = parseFloat(getComputedStyle(sticky).top) || 0;
      },
      read() {
        const r = sec.getBoundingClientRect();
        visible = r.bottom > -10 && r.top < vh() + 10;
        p = clamp((m.top - r.top) / m.dist);
        hs.p = p;
      },
      write() {
        if (!visible) return;
        track.style.transform = `translate3d(${(-m.travel * p).toFixed(2)}px, 0, 0)`;
      },
    });
  })();

  /* =========================================================
     PARALLAX DAS IMAGENS
     A imagem desce dentro do quadro enquanto o quadro atravessa a tela:
     deslocamento = A × altura × (2p − 1), p de 0 (entra por baixo) a 1 (sai por cima).
     A sobra exportada em cada foto (--pt/--pb) cobre o movimento; se faltar, a foto amplia o mínimo.
     Nos cards do trilho horizontal, o mesmo parallax acontece de lado enquanto o trilho corre:
     a foto anda dentro do quadro no sentido contrário, ±7% da largura do quadro ao longo do
     percurso (centrado no meio), com a mesma ampliação mínima em todos os cards.
     ========================================================= */
  (() => {
    const AX = 0.07; // deslocamento lateral máximo nos cards do trilho (fração da largura do quadro)
    const items = [...document.querySelectorAll('[data-parallax]')].map((el) => {
      const img = el.querySelector(el.dataset.parallaxTarget || '.photo__img');
      return img ? { el, img, A: parseFloat(el.dataset.parallax) || 0, pt: 0, pb: 0, top: 0, h: 0, track: el.closest('[data-hscroll-track]'), w: 0 } : null;
    }).filter(Boolean);
    if (!items.length) return;
    modules.push({
      measure() {
        items.forEach((it) => {
          const cs = getComputedStyle(it.img);
          it.pt = parseFloat(cs.getPropertyValue('--pt')) || 0;
          it.pb = parseFloat(cs.getPropertyValue('--pb')) || 0;
          it.img.style.transformOrigin = `50% ${(((it.pt + 0.5) / (1 + it.pt + it.pb)) * 100).toFixed(3)}%`;
          if (it.track) it.w = it.el.offsetWidth;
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
          let s = Math.max(1, (e + 0.5) / (it.pt + 0.5), (e + 0.5) / (it.pb + 0.5));
          let tx = 0;
          if (it.track && hs.travel) {
            // o trilho vai para a esquerda; a foto fica para trás (para a direita), do −7% ao +7%
            tx = AX * it.w * (2 * hs.p - 1);
            s = Math.max(s, 1 + 2 * AX); // amplia o mínimo para cobrir as laterais
          }
          it.img.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        });
      },
    });
  })();

  /* =========================================================
     LOOP HORIZONTAL (letreiro e galeria)
     - anda sozinho; o sentido acompanha o último sentido do scroll (data-marquee-dir inverte por linha)
     - a troca de sentido é suavizada
     - com o scroll, a linha ainda desliza um trecho extra (data-marquee-shift, fração da largura da tela),
       o que dá a aceleração enquanto se rola
     ========================================================= */
  (() => {
    const els = [...document.querySelectorAll('[data-marquee]')];
    if (!els.length) return;
    const rows = els.map((el) => {
      const track = el.querySelector('[data-marquee-track]');
      const set = el.querySelector('[data-marquee-set]');
      return {
        el, track, set,
        sign: parseFloat(el.dataset.marqueeDir || '1'),
        start: 0,
        startD: parseFloat(el.dataset.marqueeStart || '0'),
        startM: parseFloat(el.dataset.marqueeStartM || el.dataset.marqueeStart || '0'), // posição inicial no frame mobile
        seconds: parseFloat(el.dataset.marqueeSeconds || '25'), // segundos para percorrer uma largura de tela
        shift: parseFloat(el.dataset.marqueeShift || '0.15'),
        tau: parseFloat(el.dataset.marqueeEase || '0.12'), // suavização da troca de sentido (s)
        dir: 1, pos: 0, setW: 1, top: 0, h: 0, visible: false,
      };
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { const r = rows.find((x) => x.el === e.target); if (r) r.visible = e.isIntersecting; });
    }, { rootMargin: '10% 0px' });
    rows.forEach((r) => io.observe(r.el));

    let dt = 0;
    X.onFrame((d) => { dt = d; });

    modules.push({
      measure() {
        rows.forEach((r) => {
          r.start = X.mobile ? r.startM : r.startD;
          r.track.querySelectorAll('[data-marquee-clone]').forEach((c) => c.remove());
          r.setW = Math.max(1, r.set.getBoundingClientRect().width);
          const need = vw() - r.start * u() + r.setW + r.shift * vw();
          const copies = Math.max(2, Math.ceil(need / r.setW) + 1);
          for (let i = 1; i < copies; i += 1) {
            const c = r.set.cloneNode(true);
            c.setAttribute('data-marquee-clone', '');
            c.removeAttribute('data-marquee-set');
            c.setAttribute('aria-hidden', 'true');
            c.querySelectorAll('img').forEach((img) => { img.alt = ''; });
            r.track.appendChild(c);
          }
          r.pos = -((((-r.pos) % r.setW) + r.setW) % r.setW);
        });
      },
      read() {
        rows.forEach((r) => { if (r.visible) { const b = r.el.getBoundingClientRect(); r.top = b.top; r.h = b.height; } });
      },
      write() {
        const W = vw();
        const H = vh();
        const k = X.reduceMotion ? 0 : 1;
        rows.forEach((r) => {
          if (!r.visible) return;
          r.dir += (scrollDir - r.dir) * (1 - Math.exp(-dt / r.tau));
          r.pos -= r.sign * r.dir * (W / r.seconds) * dt * k;
          if (r.pos <= -r.setW) r.pos += r.setW;
          else if (r.pos > 0) r.pos -= r.setW;
          const p = clamp((H - r.top) / (H + r.h));
          const shift = r.sign * (0.5 - p) * r.shift * W * k;
          r.track.style.transform = `translate3d(${(r.start * u() + r.pos + shift).toFixed(2)}px, 0, 0)`;
        });
      },
    });
  })();

  /* =========================================================
     ESCADA: blocos em degraus (0 / 200 / 400) com parallax contínuo enquanto o grupo
     atravessa a tela. Cada degrau anda num ritmo (os primeiros percorrem mais) e eles se
     aproximam sem chegar a alinhar. O título do grupo (data-stairs-lead) acompanha o primeiro
     bloco, para os dois não se afastarem; o último fica no lugar, perto do bloco seguinte.
     ========================================================= */
  (() => {
    const APPROACH = 0.75; // fração do degrau percorrida até o grupo sair por cima (no meio da tela, ~25% mais perto; no topo, ~50%)
    const groups = [...document.querySelectorAll('[data-stairs]')].map((g) => ({
      g,
      lead: g.dataset.stairsLead ? g.parentElement.querySelector(g.dataset.stairsLead) : null,
      items: [...g.querySelectorAll('[data-stair]')].map((el) => ({ el, off: parseFloat(el.dataset.stair) || 0 })),
      top: 0, h: 0,
    }));
    if (!groups.length) return;
    modules.push({
      read() { groups.forEach((gr) => { const r = gr.g.getBoundingClientRect(); gr.top = r.top; gr.h = r.height; }); },
      write() {
        const H = vh();
        groups.forEach((gr) => {
          if (X.mobile) { // mobile: blocos empilhados, sem escada
            if (!gr.flat) { gr.items.forEach((i) => { i.el.style.transform = ''; }); if (gr.lead) gr.lead.style.transform = ''; gr.flat = true; }
            return;
          }
          gr.flat = false;
          if (gr.top > H + 40 || gr.top + gr.h < -40) return;
          const max = Math.max(...gr.items.map((i) => i.off));
          // linear com o scroll, de quando o grupo entra pela base até sair pelo topo
          const p = clamp((H - gr.top) / (H + gr.h));
          gr.items.forEach((i) => {
            i.el.style.transform = `translate3d(0, ${((max - i.off) * u() * APPROACH * p).toFixed(2)}px, 0)`;
          });
          if (gr.lead) gr.lead.style.transform = `translate3d(0, ${(max * u() * APPROACH * p).toFixed(2)}px, 0)`;
        });
      },
    });
  })();

  /* =========================================================
     LINHAS DOS DESTAQUES: cada linha cresce de 0 até a largura do bloco e ganha opacidade
     (de 25% a 100%) enquanto o grupo sobe pela tela. Cada uma tem o seu tempo: começa um pouco
     depois da anterior (16% de tela) e cresce um pouco mais devagar, então as três se sobrepõem
     em cascata, com ritmos distintos.
     ========================================================= */
  (() => {
    const START = 0.25; // a primeira linha começa com o grupo a 73% da tela (já na área de leitura)
    const DELAY = 0.16; // atraso entre linhas (fração da altura da tela percorrida pelo grupo)
    const SPAN = 0.42; // percurso da primeira linha até completar
    const SPAN_STEP = 0.03; // cada linha seguinte cresce um pouco mais devagar
    const groups = [...document.querySelectorAll('[data-stairs]')]
      .map((g) => ({ g, top: 0, lines: [...g.querySelectorAll('[data-grow-line]')].map((el) => ({ el, last: -1 })) }))
      .filter((gr) => gr.lines.length);
    if (!groups.length) return;
    const curve = X.ease.cubicInOut;
    modules.push({
      read() { groups.forEach((gr) => { gr.top = gr.g.getBoundingClientRect().top; }); },
      write() {
        const H = vh();
        groups.forEach((gr) => {
          if (gr.top > H + 40 || gr.top < -H) return;
          const pg = (H * 0.98 - gr.top) / H; // quanto o grupo já subiu desde a base da tela
          gr.lines.forEach((l, i) => {
            const t = curve(clamp((pg - START - DELAY * i) / (SPAN + SPAN_STEP * i)));
            const v = Math.round(t * 1000) / 1000;
            if (v === l.last) return;
            l.last = v;
            l.el.style.setProperty('--line', String(v));
            l.el.style.opacity = (0.25 + 0.75 * v).toFixed(3);
          });
        });
      },
    });
  })();

  /* =========================================================
     DERIVA: a palavra grande do banner desliza de leve com o scroll
     ========================================================= */
  (() => {
    const els = [...document.querySelectorAll('[data-drift]')].map((el) => ({ el, box: el.closest('.banner') || el.parentElement, spans: [...el.children], top: 0, h: 0 }));
    if (!els.length) return;
    modules.push({
      read() { els.forEach((d) => { const r = d.box.getBoundingClientRect(); d.top = r.top; d.h = r.height; }); },
      write() {
        const H = vh();
        els.forEach((d) => {
          if (d.top > H || d.top + d.h < 0) return;
          const p = clamp((H - d.top) / (H + d.h));
          const x = (0.5 - p) * 0.12 * vw();
          d.spans.forEach((s) => { s.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`; });
        });
      },
    });
  })();

  /* =========================================================
     ESFUMAÇADO DOS BLOCOS DE COR
     Entrada: o topo do bloco vem branco e o véu se desfaz nos primeiros 320 px.
     Saída: igual ao header — o véu cresce nos 320 px em que a base do bloco sobe.
     ========================================================= */
  (() => {
    const blocks = [...document.querySelectorAll('[data-smoke]')].map((b) => ({
      b, top: b.querySelector('[data-smoke-top]'), bottom: b.querySelector('[data-smoke-bottom]'), rt: 0, rb: 0,
      banner: b.classList.contains('banner'),
    }));
    if (!blocks.length) return;
    const smooth = (v) => v * v * (3 - 2 * v);
    modules.push({
      read() { blocks.forEach((x) => { const r = x.b.getBoundingClientRect(); x.rt = r.top; x.rb = r.bottom; }); },
      write() {
        const H = vh();
        const D = 320 * u();
        blocks.forEach((x) => {
          if (x.rb < -10 || x.rt > H + 10) return;
          if (x.top) {
            const t = H - x.rt; // quanto do bloco já entrou na tela
            // banner (Dignidade, Esperança, Robustez; 30/12): o véu branco ainda está forte quando o topo do banner
            // chega ao meio da tela (~87%) e some do meio para cima (zera com o topo a ~15% do alto da tela);
            // nos demais blocos, os primeiros 320 px
            const o = x.banner ? 1 - smooth(clamp((t - 0.4 * H) / (0.45 * H))) : 1 - clamp(t / D);
            x.top.style.opacity = o.toFixed(3);
          }
          if (x.bottom) x.bottom.style.opacity = clamp((H - x.rb) / D).toFixed(3);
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
})();
