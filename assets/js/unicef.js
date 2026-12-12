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
     PALAVRA "UNICEF" → BANNER CUIDAR
     O palco fica fixo por 2 telas: a palavra amplia a partir da haste do "i"
     (curva lenta no início e rápida no fim) até a imagem ocupar a tela;
     depois o banner entra por desfoque e os textos sobem.
     ========================================================= */
  (() => {
    const zoom = document.querySelector('[data-zoom]');
    if (!zoom) return;
    const sticky = zoom.querySelector('.zoom__sticky');
    const photo = zoom.querySelector('[data-zoom-photo]');
    const veil = zoom.querySelector('[data-zoom-veil]');
    const word = zoom.querySelector('[data-zoom-word]');
    const probe = zoom.querySelector('[data-zoom-probe]');
    const probeI = zoom.querySelector('[data-zoom-i]');
    const lead = zoom.querySelector('[data-zoom-lead]');
    const banner = zoom.querySelector('[data-zoom-banner]');
    const bannerImg = zoom.querySelector('[data-zoom-banner-media] img');
    const bannerWords = banner.querySelector('[data-split-group]');
    const smoke = zoom.querySelector('[data-zoom-smoke]');
    const curve = bezier(0.75, 0, 0.67, 1);

    // marcador da linha de base do texto
    const base = document.createElement('span');
    base.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    probe.insertBefore(base, probe.firstChild);

    const m = { cx: 0, cy: 0, sMax: 40, len: 1 };
    const st = { p: 0, top: 0, bottom: 0, textIn: false };

    const measure = () => {
      const sr = sticky.getBoundingClientRect();
      const pr = probe.getBoundingClientRect();
      const br = base.getBoundingClientRect();
      const ir = probeI.getBoundingClientRect();
      const fs = 506.473 * u();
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
      const H = sticky.clientHeight;
      m.sMax = 1.06 * Math.max(2 * Math.max(m.cx, W - m.cx) / stem, 2 * Math.max(m.cy, H - m.cy) / (xh * 0.9));
      m.len = Math.max(1, zoom.offsetHeight - sticky.offsetHeight);
      // a imagem das letras cobre a tela inteira no fim (telas mais altas que o Figma)
      const bottomU = (photo.offsetTop + photo.offsetHeight) / u();
      const need = vh() / u();
      photo.style.transform = need > bottomU ? `scale(${(need / bottomU).toFixed(4)})` : '';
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
        st.p = clamp(-r.top / m.len);
      },
      write() {
        if (st.bottom < -10 || st.top > vh() + 10) return;
        const { p } = st;
        // 1) palavra amplia
        const zt = clamp(p / 0.6);
        const s = 1 + (m.sMax - 1) * curve(zt);
        word.setAttribute('transform', `matrix(${s.toFixed(4)} 0 0 ${s.toFixed(4)} ${(m.cx * (1 - s)).toFixed(2)} ${(m.cy * (1 - s)).toFixed(2)})`);
        veil.style.visibility = zt >= 1 ? 'hidden' : 'visible';
        // 2) frase sai
        const lt = X.ease.cubicOut(clamp(p / 0.14));
        lead.style.opacity = (1 - lt).toFixed(3);
        lead.style.transform = `translate3d(0, ${(-40 * u() * lt).toFixed(2)}px, 0)`;
        // 3) banner entra por desfoque (mesma linguagem da troca de imagens do menu)
        const bt = X.ease.cubicOut(clamp((p - 0.58) / 0.2));
        banner.style.opacity = bt.toFixed(3);
        banner.style.visibility = bt > 0 ? 'visible' : 'hidden';
        const blur = (1 - bt) * 20 * u();
        bannerImg.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
        bannerImg.style.transform = `scale(${(1 + 0.1 * (1 - bt)).toFixed(4)})`;
        // 4) textos do banner
        if (p > 0.74) setText(true);
        else if (p < 0.66) setText(false);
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
        m.travel = Math.max(0, track.scrollWidth - track.clientWidth);
        m.dist = Math.max(1, sec.offsetHeight - sticky.offsetHeight);
        m.top = parseFloat(getComputedStyle(sticky).top) || 0;
      },
      read() {
        const r = sec.getBoundingClientRect();
        visible = r.bottom > -10 && r.top < vh() + 10;
        p = clamp((m.top - r.top) / m.dist);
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
     ========================================================= */
  (() => {
    const items = [...document.querySelectorAll('[data-parallax]')].map((el) => {
      const img = el.querySelector(el.dataset.parallaxTarget || '.photo__img');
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
        start: parseFloat(el.dataset.marqueeStart || '0'),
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
     ESCADA: blocos em degraus (0 / 120 / 240) que se alinham na mesma linha com o scroll;
     os primeiros percorrem mais, em ritmos diferentes, até todos chegarem à linha do último
     ========================================================= */
  (() => {
    const groups = [...document.querySelectorAll('[data-stairs]')].map((g) => ({
      g,
      items: [...g.querySelectorAll('[data-stair]')].map((el) => ({ el, off: parseFloat(el.dataset.stair) || 0 })),
      top: 0, h: 0,
    }));
    if (!groups.length) return;
    const curve = X.ease.cubicInOut;
    modules.push({
      read() { groups.forEach((gr) => { const r = gr.g.getBoundingClientRect(); gr.top = r.top; gr.h = r.height; }); },
      write() {
        const H = vh();
        groups.forEach((gr) => {
          if (gr.top > H + 40 || gr.top + gr.h < -40) return;
          const max = Math.max(...gr.items.map((i) => i.off));
          // de quando o grupo entra pela base até o topo dele chegar a 35% da tela
          const p = curve(clamp((H - gr.top) / (H * 0.65)));
          gr.items.forEach((i) => {
            i.el.style.transform = `translate3d(0, ${((max - i.off) * u() * p).toFixed(2)}px, 0)`;
          });
        });
      },
    });
  })();

  /* =========================================================
     DERIVA: a palavra grande do banner desliza de leve com o scroll
     ========================================================= */
  (() => {
    const els = [...document.querySelectorAll('[data-drift]')].map((el) => ({ el, spans: [...el.children], top: 0, h: 0 }));
    if (!els.length) return;
    modules.push({
      read() { els.forEach((d) => { const r = d.el.parentElement.getBoundingClientRect(); d.top = r.top; d.h = r.height; }); },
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
    }));
    if (!blocks.length) return;
    modules.push({
      read() { blocks.forEach((x) => { const r = x.b.getBoundingClientRect(); x.rt = r.top; x.rb = r.bottom; }); },
      write() {
        const H = vh();
        const D = 320 * u();
        blocks.forEach((x) => {
          if (x.rb < -10 || x.rt > H + 10) return;
          if (x.top) x.top.style.opacity = (1 - clamp((H - x.rt) / D)).toFixed(3);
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
