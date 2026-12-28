/* =========================================================
   XBRI · Blog — página inicial (GAR-BLG-01.01_Inicio)
   Depende de main.js (window.XBRI: escala, Lenis, easings, quadro a quadro).
   - abertura com o título letra a letra
   - destaque rotativo: barras com tempo (6 s), troca automática e por clique;
     com o scroll o quadro prende no meio da tela, cresce até a tela inteira e
     depois solta, com a imagem subindo num parallax leve
   - parallax das imagens dos cards
   - cards em escada (alinhamento assíncrono) que se aproximam com o scroll
   - títulos que sobem por linha
   - letreiro horizontal "Modelos em destaque"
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

  /* ---------------- sentido do scroll ---------------- */
  let scrollDir = 1;
  let lastY = X.scrollY();
  X.onScroll((y) => {
    if (y > lastY + 0.5) scrollDir = 1;
    else if (y < lastY - 0.5) scrollDir = -1;
    lastY = y;
  });

  const modules = [];
  const hlShared = { go: null, dx: 0 }; // destaque rotativo: troca por arraste e deslocamento da foto
  let addParallax = () => {};

  /* =========================================================
     LINKS PARA AS PÁGINAS INTERNAS DE EXEMPLO (o HTML protegido da página inicial não precisa ser refeito)
     - toda publicação (destaque rotativo, cards e "Carregar mais") abre a publicação de exemplo: Calibragem;
     - todo assunto do "Explore por assunto" abre o assunto de exemplo: Dicas e Cuidados.
     Só troca links ainda sem destino (href="#").
     ========================================================= */
  (() => {
    let base = '';
    try { base = new URL('../../blog/', document.currentScript.src).href; } catch (e) { return; }
    const POST = base + 'calibragem-de-pneu/';
    const TOPIC = base + 'dicas-e-cuidados/';
    const route = (sel, href) => document.querySelectorAll(sel).forEach((a) => { if (a.getAttribute('href') === '#') a.setAttribute('href', href); });
    route('a.post, a.hl__slide', POST);
    route('a.topic', TOPIC);

    /* nome do assunto: só o do topo da publicação é link (leva ao assunto de exemplo). Nos cards e no destaque
       rotativo ele é só informação, sem link: o card inteiro leva à publicação (21/12). */
    document.querySelectorAll('.hero__kicker').forEach((k) => {
      if (k.querySelector('a')) return;
      const a = document.createElement('a');
      a.className = 'hero__kicker-link';
      a.href = TOPIC;
      while (k.firstChild) a.appendChild(k.firstChild);
      k.appendChild(a);
    });
  })();

  /* =========================================================
     BUSCA (Input/Search): Enter ou lupa leva aos resultados (blog/busca/?q=termo);
     com o campo vazio, a lupa não faz nada. Nos resultados, o campo volta vazio.
     ========================================================= */
  document.querySelectorAll('[data-search]').forEach((form) => {
    const input = form.querySelector('input[name="q"]');
    if (!input) return;
    form.addEventListener('submit', (e) => {
      input.value = input.value.trim();
      if (!input.value) { e.preventDefault(); input.focus(); }
    });
  });

  /* =========================================================
     EXPLORE POR ASSUNTO — sanfona (Desktop com mouse)
     O card ativo é escolhido pela posição do mouse nas 4 faixas iguais da linha (não pelo card sob o cursor):
     como o card aberto sempre cobre a própria faixa, o mouse nunca "cai" no vizinho durante a transição e a
     sanfona não trepida. A foto ganha um invólucro (.topic__zoom) para o zoom de profundidade, separado do
     parallax vertical da imagem.
     ========================================================= */
  (() => {
    const wrap = document.querySelector('.topics__cards');
    if (!wrap) return;
    const cards = [...wrap.querySelectorAll('.topic')];
    cards.forEach((c) => {
      const img = c.querySelector('.topic__img');
      if (!img || img.parentElement.classList.contains('topic__zoom')) return;
      const z = document.createElement('span');
      z.className = 'topic__zoom';
      img.parentNode.insertBefore(z, img);
      z.appendChild(img);
    });
    let active = -1;
    const set = (i) => {
      if (i === active) return;
      active = i;
      cards.forEach((c, k) => c.classList.toggle('is-active', k === i));
      wrap.classList.toggle('has-active', i >= 0);
    };
    wrap.addEventListener('pointermove', (e) => {
      if (X.mobile || e.pointerType !== 'mouse') return;
      const r = wrap.getBoundingClientRect();
      set(Math.min(cards.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * cards.length))));
    });
    wrap.addEventListener('pointerleave', () => set(-1));
    cards.forEach((c, i) => {
      c.addEventListener('focus', () => { if (!X.mobile) set(i); });
      c.addEventListener('blur', () => set(-1));
    });
  })();

  /* ---------------- abertura ---------------- */
  X.onReady(() => {
    document.querySelectorAll('[data-intro]').forEach((el) => el.classList.add('is-split-in'));
  });

  // título dos Conteúdos relacionados (Figma 21/12): "Conteúdos relacionados", antes das animações dos títulos
  // (troca o texto das páginas já publicadas sem refazer o HTML protegido; o conteúdo novo já vem certo)
  document.querySelectorAll('.related__title').forEach((el) => {
    if (/^veja mais/i.test(el.textContent.trim())) el.textContent = 'Conteúdos relacionados';
  });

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
     DESTAQUE ROTATIVO — barras, troca automática e por clique
     A barra ativa enche em vermelho (primary-hover) em 6 s; ao completar, passa para o próximo
     destaque. Clicar numa barra mostra aquele destaque e reinicia o tempo.
     Desktop: com o mouse sobre as barras (Nav/Slider) o destaque pausa para leitura; ao tirar o
     mouse, a barra continua de onde parou e passa para o próximo no tempo que faltava.
     ========================================================= */
  (() => {
    const hl = document.querySelector('[data-hl]');
    if (!hl) return;
    const TIME = 6000;
    const imgs = [...hl.querySelectorAll('[data-hl-img]')];
    const slides = [...hl.querySelectorAll('[data-hl-slide]')];
    const bars = [...hl.querySelectorAll('[data-hl-bar]')];
    if (!slides.length) return;
    hl.style.setProperty('--hl-time', `${TIME / 1000}s`);
    /* o bloco todo leva à publicação do destaque ativo, menos as barras de navegação (21/12) */
    const layer = hl.querySelector('[data-hl-layer]');
    if (layer) {
      layer.classList.add('is-linked');
      layer.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.target.closest('a, button, .hl__nav')) return;
        const a = slides.find((s) => s.classList.contains('is-active')) || slides[0];
        const href = a && a.href;
        if (!href || a.getAttribute('href') === '#') return;
        if (e.metaKey || e.ctrlKey || e.shiftKey) window.open(href, '_blank');
        else window.location.href = href;
      });
    }
    let current = 0;
    let timer = 0;
    let started = false;
    let inView = true;
    let paused = false; // fora da tela ou aba escondida: o tempo para e recomeça na volta
    let hold = false; // mouse sobre as barras (desktop): o tempo congela e continua ao sair
    let remaining = TIME;
    const progressOf = (i) => bars[i].querySelector('.hl__progress');

    const restartBar = (i) => {
      remaining = TIME;
      bars.forEach((b, k) => {
        const p = b.querySelector('.hl__progress');
        if (p) { p.style.transition = ''; p.style.transform = ''; }
        b.classList.remove('is-active');
        b.setAttribute('aria-current', k === i ? 'true' : 'false');
      });
      void bars[i].offsetWidth; // recomeça a transição da barra
      bars[i].classList.add('is-active');
    };
    const schedule = () => {
      clearTimeout(timer);
      if (paused || hold || X.reduceMotion) return;
      timer = setTimeout(() => show((current + 1) % slides.length), remaining);
    };
    // congela a barra ativa onde ela está e guarda o tempo que falta
    const freeze = () => {
      clearTimeout(timer);
      const p = progressOf(current);
      if (!p) return;
      const v = Math.min(1, Math.max(0, new DOMMatrixReadOnly(getComputedStyle(p).transform).a || 0));
      p.style.transition = 'none';
      p.style.transform = `scaleX(${v})`;
      remaining = Math.max(0, TIME * (1 - v));
    };
    // a barra volta a encher do ponto em que parou, no tempo restante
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
        imgs.forEach((im, k) => im.classList.toggle('is-active', k === i));
        slides.forEach((s, k) => {
          const on = k === i;
          s.classList.toggle('is-active', on);
          s.classList.toggle('is-split-in', on);
          s.setAttribute('aria-hidden', on ? 'false' : 'true');
          s.tabIndex = on ? 0 : -1;
        });
        current = i;
      }
      restartBar(i);
      run();
    };
    bars.forEach((b, i) => b.addEventListener('click', () => { if (started) show(i); }));
    hlShared.go = (dir) => { if (started) show((current + dir + slides.length) % slides.length); };

    const nav = hl.querySelector('.hl__nav');
    if (nav && !X.reduceMotion) {
      nav.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse' || X.mobile) return;
        hold = true;
        if (started && !paused) freeze();
      });
      nav.addEventListener('pointerleave', (e) => {
        if (!hold) return;
        hold = false;
        if (started && !paused) resume();
      });
    }

    const setPaused = (p) => {
      if (p === paused) return;
      paused = p;
      if (!started) return;
      if (paused) {
        clearTimeout(timer);
        bars.forEach((b) => b.classList.remove('is-active'));
      } else {
        restartBar(current);
        run();
      }
    };
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      setPaused(!inView || document.hidden);
    }, { threshold: 0.2 }).observe(hl);
    document.addEventListener('visibilitychange', () => setPaused(!inView || document.hidden));

    X.onReady(() => {
      started = true;
      slides[0].classList.add('is-split-in');
      if (X.reduceMotion) { bars[0].classList.add('is-active'); return; }
      if (!paused) { restartBar(0); run(); }
    });
  })();

  /* =========================================================
     DESTAQUE ROTATIVO — crescimento com o scroll (fluido, 28/12/2026)
     O crescimento acompanha a rolagem do começo ao fim, sem trava:
     1. o quadro (1460 × 670 no desktop, 330 × 550 no mobile) sobe com a página e já começa a crescer
        quando está quase todo na tela; a foto passa aos poucos de "andando com o quadro" para fixa na tela;
     2. ao chegar ao meio da tela, o palco prende só pelo tempo de terminar o crescimento (não há pausa
        em tela cheia);
     3. em tela cheia o palco solta na hora: a imagem sobe com a página num parallax leve (18% mais devagar)
        e os cards seguintes entram por cima dela. Subindo a página, o caminho volta igual: o destaque diminui
        acompanhando a rolagem.
     ========================================================= */
  (() => {
    const hl = document.querySelector('[data-hl]');
    if (!hl) return;
    const track = hl.querySelector('[data-hl-track]');
    const stage = hl.querySelector('[data-hl-stage]');
    const frame = hl.querySelector('[data-hl-frame]');
    const layer = hl.querySelector('[data-hl-layer]');
    const media = hl.querySelector('[data-hl-media]');
    const ui = hl.querySelector('[data-hl-ui]');
    const content = ui.querySelector('.hl__content');
    const PRE = 0.42; // rolagem de crescimento antes de prender (fração da altura da tela)
    const PIN = 0.5; // rolagem de crescimento com o palco preso
    const APPROACH = 0.1; // parallax da imagem na aproximação
    const RELEASE = 0.18; // parallax da imagem ao soltar
    const curve = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t); // sine in-out: começa e termina macio, sem degrau
    const m = { T: 0, H: 0, W: 0, bx: 0, bw: 0, bh: 0, A: 0, D: 0, pad: 117 };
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
        m.pad = parseFloat(getComputedStyle(content).left) || 0;
        track.style.height = `${(m.bh + m.D).toFixed(1)}px`;
        stage.style.top = `${m.T.toFixed(1)}px`;
        layer.style.height = `${m.H}px`;
        // a imagem em tela inteira passa da base do palco: o espaço abaixo segura a sobra
        hl.style.paddingBottom = still ? '' : `${m.T.toFixed(1)}px`;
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
        const s = tr - T; // > 0 subindo até o meio; de 0 a −D preso; < −D solto
        const o = s > 0 ? s : (s < -D ? s + D : 0); // deslocamento do palco em relação à posição presa
        const lift = Math.max(0, o); // na aproximação, a camada fica parada na tela para o recorte poder crescer
        const g = A + D ? curve(clamp((A - s) / (A + D))) : 0;
        const right = W - bx - bw;
        const ct = (T + lift) * (1 - g);
        const cr = right * (1 - g);
        const cb = (H - T - bh - lift) * (1 - g); // negativo enquanto a base do quadro ainda está abaixo da tela
        const cl = bx * (1 - g);
        // foto: anda com o quadro (com parallax) no começo e vai ficando fixa na tela enquanto cresce
        let y = 0;
        if (s > 0) y = s * (1 - APPROACH) * (1 - g);
        else if (s < -D) y = (-D - s) * RELEASE;
        const dx = hlShared.dx;
        const key = `${g.toFixed(4)}|${y.toFixed(1)}|${lift.toFixed(1)}|${dx.toFixed(1)}`;
        if (key === last) return;
        last = key;
        layer.style.top = `${(-T - lift).toFixed(2)}px`;
        layer.style.clipPath = `inset(${ct.toFixed(2)}px ${cr.toFixed(2)}px ${Math.max(0, cb).toFixed(2)}px ${cl.toFixed(2)}px)`;
        // no arraste a foto só desliza, sem ampliar: a sobra fixa nas laterais (blog.css) cobre o deslocamento
        media.style.transform = `translate3d(${dx.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
        // o texto e as barras ficam na base do recorte; na horizontal, o texto não sai do lugar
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
     DESTAQUE ROTATIVO — arrastar para os lados (desktop e mobile, 28/12/2026)
     Clicar e arrastar (mouse) ou deslizar o dedo para o lado troca o destaque: para a esquerda vai ao
     próximo, para a direita volta ao anterior (em ciclo). A foto desliza com resistência e inércia (até 28 no desktop
     e 20 no mobile, sem ampliar) e, ao soltar, volta ao centro com desaceleração longa (1 s; 1,2 s na troca,
     junto com o dissolve). Arrastar não abre a publicação; no toque, a rolagem vertical
     continua nativa (o gesto só vira troca quando é mais horizontal que vertical).
     ========================================================= */
  (() => {
    const hl = document.querySelector('[data-hl]');
    if (!hl || X.reduceMotion) return;
    let pid = null;
    let x0 = 0;
    let y0 = 0;
    let dx = 0;
    let mode = 0; // 0 indefinido, 1 horizontal, −1 vertical
    let dragged = false;
    let dragging = false;
    const RESIST = 0.18; // a foto anda 18% do arraste no começo e vai freando até o limite
    const MAX = () => (X.mobile ? 20 : 28) * u(); // igual à sobra lateral da foto no blog.css
    const threshold = () => Math.max(40, 70 * u());
    const FOLLOW = 0.12; // segundos: a foto persegue o dedo/mouse com inércia, como a rolagem do site (Lenis)
    const BACK = 1.0; // volta ao centro sem troca
    const BACK_SWAP = 1.2; // volta ao centro com troca, junto com o dissolve das fotos (1,2 s)
    const curve = X.ease.quartOut; // desaceleração longa e macia (a expo saía rápida demais e parecia seca)
    let back = null; // { from, t, dur }
    X.onFrame((dt) => {
      if (dragging) {
        const target = MAX() * Math.tanh((dx * RESIST) / MAX());
        hlShared.dx += (target - hlShared.dx) * (1 - Math.exp(-dt / FOLLOW));
      } else if (back) {
        back.t = Math.min(1, back.t + dt / back.dur);
        hlShared.dx = back.from * (1 - curve(back.t));
        if (back.t >= 1) { back = null; hlShared.dx = 0; }
      }
    });
    const finish = (commit) => {
      if (pid === null) return;
      const swap = commit && mode === 1 && Math.abs(dx) > threshold() && hlShared.go;
      if (swap) hlShared.go(dx < 0 ? 1 : -1);
      // ao soltar, a foto volta ao centro com desaceleração longa; na troca, a foto nova chega deslizando
      // do lado do gesto enquanto aparece
      if (hlShared.dx) back = { from: hlShared.dx, t: 0, dur: swap ? BACK_SWAP : BACK };
      hl.classList.remove('is-dragging');
      dragging = false;
      pid = null;
      mode = 0;
    };
    hl.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.hl__nav')) return;
      if (!e.target.closest('[data-hl-layer], .hl__slide')) return;
      pid = e.pointerId;
      x0 = e.clientX;
      y0 = e.clientY;
      dx = 0;
      mode = 0;
      dragged = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pid) return;
      const ddx = e.clientX - x0;
      const ddy = e.clientY - y0;
      if (!mode && Math.hypot(ddx, ddy) > 8) {
        mode = Math.abs(ddx) > Math.abs(ddy) ? 1 : -1;
        if (mode === 1) { dragged = true; dragging = true; back = null; hl.classList.add('is-dragging'); }
      }
      if (mode === 1) { dx = ddx; if (e.cancelable) e.preventDefault(); }
    }, { passive: false });
    window.addEventListener('pointerup', (e) => { if (e.pointerId === pid) finish(true); });
    window.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) finish(mode === 1); });
    // depois de um arraste o clique não abre a publicação
    hl.addEventListener('click', (e) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
    hl.addEventListener('dragstart', (e) => e.preventDefault());
  })();

  /* =========================================================
     PARALLAX DAS IMAGENS (mesma regra da página UNICEF)
     deslocamento = A × altura × (2p − 1), p de 0 (entra por baixo) a 1 (sai por cima)
     ========================================================= */
  (() => {
    const toItem = (el) => {
      const img = el.querySelector('img');
      return img ? { el, img, A: parseFloat(el.dataset.parallax) || 0, pt: 0, pb: 0, top: 0, h: 0 } : null;
    };
    const items = [...document.querySelectorAll('[data-parallax]')].map(toItem).filter(Boolean);
    const measureItem = (it) => {
      const cs = getComputedStyle(it.img);
      it.pt = parseFloat(cs.getPropertyValue('--pt')) || 0;
      it.pb = parseFloat(cs.getPropertyValue('--pb')) || 0;
      it.img.style.transformOrigin = `50% ${(((it.pt + 0.5) / (1 + it.pt + it.pb)) * 100).toFixed(3)}%`;
    };
    // imagens que chegam depois (Carregar mais publicações)
    addParallax = (els) => els.forEach((el) => { const it = toItem(el); if (it) { measureItem(it); items.push(it); } });
    modules.push({
      measure() {
        items.forEach(measureItem);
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
     LETREIRO HORIZONTAL (mesma regra da página UNICEF)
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
        startM: parseFloat(el.dataset.marqueeStartM || el.dataset.marqueeStart || '0'),
        seconds: parseFloat(el.dataset.marqueeSeconds || '25'),
        shift: parseFloat(el.dataset.marqueeShift || '0.15'),
        tau: parseFloat(el.dataset.marqueeEase || '0.12'),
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
     ESCADA (alinhamento assíncrono), mesma lógica dos números da UNICEF
     ("Compromisso de longo prazo com a infância"): enquanto a linha atravessa a tela, cada card sobe
     num ritmo próprio, como os degraus 0 / 200 / 400 da UNICEF (150 de diferença entre vizinhos ao sair
     por cima; aqui 125, pela proximidade entre as linhas). Vale para os 7 primeiros posts depois do
     destaque (linhas de 2, 2 e 3 cards).
     - Linhas de 2: o primeiro card fica para trás e o segundo acompanha a página.
     - Linha de 3: "Pneus novos" fica mais para trás (desce mais), "Quantos km dura um pneu?" no meio e
       "Tipos de pneu" acompanha a página (fica mais para cima).
     - Para o título "Explore por assunto" não chegar perto do card do meio (o mais alto), tudo o que vem
       depois dos posts acompanha o deslocamento desse card: a distância até o título fica fixa no scroll.
       O espaço extra no fim da página (igual ao deslocamento máximo) mantém o rodapé inteiro visível.
     No mobile os cards ficam empilhados, sem escada.
     ========================================================= */
  (() => {
    const STEP = 125; // diferença de percurso entre cards vizinhos (UNICEF: 150)
    const groups = [...document.querySelectorAll('[data-stairs]')].map((g) => {
      const last = g.classList.contains('posts__row--c');
      return {
        g,
        items: [...g.querySelectorAll('[data-stair]')].map((el) => ({ el })),
        reverse: false,
        follow: last ? 1 : -1, // índice do card que o restante da página acompanha
        top: 0, h: 0, flat: false,
      };
    });
    if (!groups.length) return;
    const followers = [...document.querySelectorAll('.topics, .models, .see, .latest, .newsletter, .footer')];
    const off = () => X.mobile || X.reduceMotion;
    let lastFollow = '';
    modules.push({
      measure() {
        const lead = groups.find((gr) => gr.follow >= 0);
        const n = lead ? lead.items.length : 0;
        const maxFollow = lead ? (lead.reverse ? lead.follow : n - 1 - lead.follow) * STEP * u() : 0;
        document.body.style.paddingBottom = off() || !lead ? '' : `${maxFollow.toFixed(1)}px`;
        lastFollow = '';
      },
      read() { groups.forEach((gr) => { const r = gr.g.getBoundingClientRect(); gr.top = r.top; gr.h = r.height; }); },
      write() {
        const H = vh();
        groups.forEach((gr) => {
          if (off()) {
            if (!gr.flat) {
              gr.items.forEach((i) => { i.el.style.transform = ''; });
              if (gr.follow >= 0) followers.forEach((f) => { f.style.transform = ''; });
              lastFollow = '';
              gr.flat = true;
            }
            return;
          }
          gr.flat = false;
          // linear com o scroll, de quando a linha entra pela base até sair pelo topo
          const p = clamp((H - gr.top) / (H + gr.h));
          const n = gr.items.length;
          const lagOf = (k) => (gr.reverse ? k : n - 1 - k) * STEP * u() * p;
          if (gr.follow >= 0) {
            const v = `translate3d(0, ${lagOf(gr.follow).toFixed(2)}px, 0)`;
            if (v !== lastFollow) { followers.forEach((f) => { f.style.transform = v; }); lastFollow = v; }
          }
          if (gr.top > H + 40 || gr.top + gr.h < -40) return;
          gr.items.forEach((i, k) => {
            i.el.style.transform = `translate3d(0, ${lagOf(k).toFixed(2)}px, 0)`;
          });
        });
      },
    });
  })();

  /* =========================================================
     MODELOS EM DESTAQUE — arrastar para os lados (mobile/tablet)
     No toque a rolagem horizontal é a nativa. Com o mouse, clicar e arrastar move o trilho; ao soltar,
     o card mais próximo encaixa com a rolagem suave do encaixe (scroll-snap). Um arraste não abre o card.
     ========================================================= */
  (() => {
    const track = document.querySelector('[data-models-scroll], .models__cards');
    if (!track) return;
    let down = false;
    let moved = false;
    let x0 = 0;
    let s0 = 0;
    const end = () => {
      if (!down) return;
      down = false;
      track.classList.remove('is-dragging');
      // devolve o encaixe: o navegador leva o trilho ao card mais próximo
      const left = track.scrollLeft;
      track.scrollLeft = left;
    };
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || track.scrollWidth <= track.clientWidth + 1) return;
      down = true;
      moved = false;
      x0 = e.clientX;
      s0 = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); }
      if (moved) { track.scrollLeft = s0 - dx; e.preventDefault(); }
    });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', (e) => e.preventDefault());
  })();

  /* =========================================================
     NEWSLETTER (visual: valida o e-mail e confirma o envio)
     ========================================================= */
  (() => {
    const form = document.querySelector('[data-newsletter]');
    if (!form) return;
    const input = form.querySelector('input');
    const field = form.querySelector('.field');
    const msg = form.querySelector('.newsletter__msg');
    const ok = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    input.addEventListener('input', () => { field.classList.remove('is-error'); msg.classList.remove('is-error'); msg.textContent = ''; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!ok(v)) {
        field.classList.add('is-error');
        msg.classList.add('is-error');
        msg.textContent = 'Insira um e-mail válido.';
        input.focus();
        return;
      }
      msg.textContent = 'Inscrição recebida. Em breve as novidades chegam ao seu e-mail.';
      form.reset();
    });
  })();

  /* =========================================================
     CARREGAR MAIS PUBLICAÇÕES
     Cada clique acrescenta 6 publicações repetindo a diagramação do fim da página: 3 cards lado a lado
     (como Veja também) e 3 horizontais (como Últimas publicações). As publicações seguem em ciclo,
     continuando a ordem da página (as 11 publicações cadastradas, na ordem em que aparecem pela primeira vez).
     Os cards novos entram com o mesmo reveal e parallax dos demais.
     ========================================================= */
  (() => {
    const btn = document.querySelector('[data-load-more], .latest__actions .btn-core');
    const list = document.querySelector('.latest__list');
    if (!btn || !list) return;
    const all = [...document.querySelectorAll('.posts .post, .see .post, .latest .post')];
    const posts = [];
    const seen = new Set();
    all.forEach((a) => {
      const img = a.querySelector('.post__img');
      const key = img && img.getAttribute('src');
      if (!key || seen.has(key)) return;
      seen.add(key);
      posts.push({ href: a.getAttribute('href'), img: key, category: a.querySelector('.post__category').textContent, title: a.querySelector('.post__title').textContent });
    });
    if (!posts.length) return;
    let next = all.length % posts.length;
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } });
    }, { threshold: 0.15 });
    const card = (p, layout, cls) => {
      const a = document.createElement('a');
      a.className = `post post--${layout} ${cls}`;
      a.href = p.href;
      const fig = document.createElement('figure');
      fig.className = 'post__media';
      fig.setAttribute('data-parallax', '');
      fig.setAttribute('data-reveal', '');
      const img = document.createElement('img');
      img.className = 'post__img';
      img.src = p.img;
      img.alt = '';
      img.decoding = 'async';
      fig.appendChild(img);
      const text = document.createElement('span');
      text.className = 'post__text';
      text.setAttribute('data-reveal', '');
      const cat = document.createElement('span');
      cat.className = 'post__category';
      cat.textContent = p.category;
      const title = document.createElement('span');
      title.className = 'post__title';
      title.textContent = p.title;
      text.append(cat, title);
      a.append(fig, text);
      return a;
    };
    const take = () => { const p = posts[next]; next = (next + 1) % posts.length; return p; };
    btn.addEventListener('click', () => {
      const block = document.createElement('div');
      block.className = 'more';
      const row = document.createElement('div');
      row.className = 'see__cards more__row';
      const hlist = document.createElement('div');
      hlist.className = 'latest__list more__list';
      for (let i = 0; i < 3; i += 1) row.appendChild(card(take(), 'v', 'post--s'));
      for (let i = 0; i < 3; i += 1) hlist.appendChild(card(take(), 'h', 'post--l'));
      block.append(row, hlist);
      list.parentNode.insertBefore(block, btn.closest('.latest__actions'));
      addParallax([...block.querySelectorAll('[data-parallax]')]);
      block.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));
      measureAll();
      if (X.lenis && X.lenis.resize) X.lenis.resize();
    });
  })();

  /* =========================================================
     ESFUMAÇADO DE SAÍDA DO BLOCO VERMELHO (Modelos em destaque)
     Igual ao header e aos blocos de cor da UNICEF: o véu branco da base cresce
     nos 320 px em que a base do bloco sobe. O véu é criado aqui (o HTML fica protegido).
     ========================================================= */
  (() => {
    const blocks = [...document.querySelectorAll('.models')].map((b) => {
      let v = b.querySelector('[data-smoke-bottom]');
      if (!v) {
        v = document.createElement('div');
        v.className = 'smoke smoke--bottom';
        v.setAttribute('data-smoke-bottom', '');
        v.setAttribute('aria-hidden', 'true');
        b.appendChild(v);
      }
      const seam = b.nextElementSibling;
      if (seam) seam.classList.add('smoke-seam');
      return { b, v, seam, rt: 0, rb: 0 };
    });
    if (!blocks.length) return;
    modules.push({
      read() { blocks.forEach((x) => { const r = x.b.getBoundingClientRect(); x.rt = r.top; x.rb = r.bottom; }); },
      write() {
        const H = vh();
        const D = 320 * u();
        blocks.forEach((x) => {
          if (x.rb < -10 || x.rt > H + 10) return;
          const o = clamp((H - x.rb) / D).toFixed(3);
          x.v.style.opacity = o;
          if (x.seam) x.seam.style.setProperty('--smoke', o);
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
  X.onResize(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measureAll); });
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  fontsReady.then(measureAll);
  window.addEventListener('load', measureAll);
})();
