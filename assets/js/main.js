/* =========================================================
   XBRI · Portal de Garantia — base compartilhada das páginas
   - escala Figma (1640) -> viewport (--u) e ajuste de altura (--fit-h)
   - smooth scroll (Lenis)
   - header com vídeo: parallax + esfumaçado
   - texto por caractere ([data-split]) e reveal ao rolar ([data-reveal])
   - menu em tela cheia (wipe vertical, cascata dos itens, troca de imagem no hover com desfoque + zoom out)
   - nav ao rolar: some ao descer e volta fixa (versão light) ao subir, em todas as páginas
   Cada página pode somar o seu próprio script, que usa window.XBRI.
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  // raiz do site (a partir do endereço deste script: <raiz>/assets/js/main.js), para links entre páginas
  const SITE_ROOT = (() => {
    try { return new URL('../../', document.currentScript.src).href; } catch (e) { return '/'; }
  })();
  const body = document.body;
  // Desktop (a partir de 1024px): frames de 1640×900. Mobile e tablet (até 1023px): frames de 390×844,
  // quando o CSS da página já traz o layout mobile (--mobile-layout: 1); senão a página segue o desktop em escala.
  // No tablet a coluna mobile cresce até 480 e fica centralizada (--gx: margem de cada lado);
  // fotos e blocos de cor continuam de ponta a ponta.
  const MOBILE = window.matchMedia('(max-width: 1023px)');
  const MOBILE_MAX = 480;
  let isMobile = false;
  const designW = () => (isMobile ? 390 : 1640);
  const designH = () => (isMobile ? 844 : 900);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- escala ---------------- */
  // --u: 1px do Figma na largura atual (grid de 1640 no desktop e de 390 no mobile, até 480 de largura).
  // --fit-h: redução para telas mais baixas que a proporção do Figma (blocos de tela inteira, como o menu).
  // --nav-h: altura da faixa do menu principal fixo (49 no desktop, 52 no mobile, px do frame), arredondada
  // para o pixel inteiro do aparelho (29/12/2026): a faixa escondida sobe com translate de -1 × --nav-h e,
  // com o valor fracionário (ex.: 40,81 px em 1366), a borda do submenu que a faixa leva na Garantia
  // ficava borrada entre duas linhas de pixel. Diferença de no máximo meio pixel do aparelho na altura.
  let unit = 1;
  let navH = 49;
  const resizeHandlers = [];
  const setUnit = () => {
    isMobile = MOBILE.matches && getComputedStyle(root).getPropertyValue('--mobile-layout').trim() === '1';
    root.classList.toggle('is-mobile', isMobile);
    const cw = root.clientWidth;
    unit = (isMobile ? Math.min(cw, MOBILE_MAX) : cw) / designW();
    root.style.setProperty('--u', unit + 'px');
    root.style.setProperty('--gx', (isMobile ? Math.max(0, (cw - designW() * unit) / 2) : 0) + 'px');
    root.style.setProperty('--fit-h', Math.min(1, window.innerHeight / (designH() * unit)).toFixed(4));
    root.style.setProperty('--vh-u', (window.innerHeight / unit).toFixed(3)); // altura da viewport em px do Figma
    const dpr = window.devicePixelRatio || 1;
    navH = Math.round((isMobile ? 52 : 49) * unit * dpr) / dpr;
    root.style.setProperty('--nav-h', navH + 'px');
  };
  setUnit();
  window.addEventListener('resize', () => { setUnit(); resizeHandlers.forEach((fn) => fn()); });

  /* ---------------- easings ---------------- */
  const ease = {
    linear: (t) => t,
    quintInOut: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2),
    quartOut: (t) => 1 - Math.pow(1 - t, 4),
    cubicOut: (t) => 1 - Math.pow(1 - t, 3),
    cubicIn: (t) => t * t * t,
    cubicInOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - Math.pow(-2 * t + 2, 3) / 2),
    expoOut: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  };

  /* ---------------- tween (rAF) ---------------- */
  const tween = ({ from = 0, to = 1, duration = 1, delay = 0, easing = ease.quartOut, onUpdate, onComplete }) => {
    let raf = 0;
    let start = 0;
    let killed = false;
    const d = reduceMotion ? 0.001 : duration;
    const dl = reduceMotion ? 0 : delay;
    const step = (now) => {
      if (killed) return;
      if (!start) start = now + dl * 1000;
      const t = Math.min(1, Math.max(0, (now - start) / (d * 1000)));
      onUpdate(from + (to - from) * easing(t));
      if (t < 1) raf = requestAnimationFrame(step);
      else if (onComplete) onComplete();
    };
    onUpdate(from);
    raf = requestAnimationFrame(step);
    return { kill: () => { killed = true; cancelAnimationFrame(raf); } };
  };

  /* ---------------- texto por caractere ---------------- */
  // Cada grupo ([data-split-group], ou o título do header) tem a sua própria cascata;
  // a entrada acontece quando o grupo recebe a classe .is-split-in.
  const splitText = () => {
    const groups = new Map();
    document.querySelectorAll('[data-split]').forEach((line) => {
      const group = line.closest('[data-split-group]') || line.parentElement;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(line);
    });
    groups.forEach((lines, group) => {
      const delay0 = parseFloat(group.dataset.splitDelay || '0.15');
      const stagger = parseFloat(group.dataset.splitStagger || '0.028');
      let index = 0;
      lines.forEach((line) => {
        const words = line.textContent.trim().split(/\s+/);
        // o texto continua legível para leitores de tela: no grupo (quando ele já tem aria-label) ou na própria linha
        if (group.hasAttribute('aria-label')) line.setAttribute('aria-hidden', 'true');
        else line.setAttribute('aria-label', line.textContent.trim());
        line.textContent = '';
        words.forEach((word, wi) => {
          const w = document.createElement('span');
          w.className = 'split__word';
          w.setAttribute('aria-hidden', 'true');
          [...word].forEach((ch) => {
            const mask = document.createElement('span');
            mask.className = 'split__mask';
            const c = document.createElement('span');
            c.className = 'split__char';
            c.textContent = ch;
            c.style.transitionDelay = (delay0 + index * stagger).toFixed(3) + 's';
            mask.appendChild(c);
            w.appendChild(mask);
            index += 1;
          });
          line.appendChild(w);
          if (wi < words.length - 1) {
            const sp = document.createElement('span');
            sp.className = 'split__space';
            sp.setAttribute('aria-hidden', 'true');
            line.appendChild(sp);
            index += 1;
          }
        });
      });
    });
  };
  splitText();

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  const scrollHandlers = [];
  const frameHandlers = [];
  const emitScroll = (y) => scrollHandlers.forEach((fn) => fn(y));
  if (window.Lenis && !reduceMotion) {
    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on('scroll', ({ scroll }) => emitScroll(scroll));
  } else {
    window.addEventListener('scroll', () => emitScroll(window.scrollY), { passive: true });
  }
  let lastTime = 0;
  const loop = (time) => {
    if (lenis) lenis.raf(time);
    const dt = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 0;
    lastTime = time;
    frameHandlers.forEach((fn) => fn(dt, time));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);

  /* ---------------- header: parallax + esfumaçado ---------------- */
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    const heroMedia = hero.querySelector('[data-hero-media]');
    const heroTitle = hero.querySelector('[data-hero-title]');
    const heroSmoke = hero.querySelector('[data-hero-smoke]');
    const seam = hero.nextElementSibling;
    const onHeroScroll = (y) => {
      const h = hero.offsetHeight;
      if (y > h * 1.2) return;
      if (heroMedia) heroMedia.style.transform = `translate3d(0, ${(y * 0.28).toFixed(2)}px, 0)`;
      if (heroTitle) {
        heroTitle.style.transform = `translate3d(0, ${(y * 0.46).toFixed(2)}px, 0)`;
        heroTitle.style.opacity = Math.max(0, 1 - y / (520 * unit)).toFixed(3);
      }
      const smoke = Math.min(1, Math.max(0, y / (320 * unit))).toFixed(3);
      if (heroSmoke) heroSmoke.style.opacity = smoke;
      if (seam) seam.style.setProperty('--smoke', smoke);
    };
    scrollHandlers.push(onHeroScroll);
    onHeroScroll(scrollY());
  }

  /* ---------------- reveal ao rolar ---------------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  /* ---------------- entrada ---------------- */
  const readyHandlers = [];
  let isReady = false;
  const ready = () => requestAnimationFrame(() => {
    body.classList.add('is-ready');
    if (hero) hero.querySelectorAll('[data-split-group], [data-hero-title]').forEach((g) => g.classList.add('is-split-in'));
    isReady = true;
    readyHandlers.forEach((fn) => fn());
    scheduleCookie();
  });
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  if (window.__XBRI_GATE) {
    // com a tela de acesso: a entrada começa quando o acesso sai de cena
    window.__xbriStart = ready;
  } else {
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => setTimeout(ready, 80));
  }

  /* ---------------- vídeos ---------------- */
  document.querySelectorAll('video').forEach((v) => {
    v.muted = true;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  });

  // Menu (GAR-POR-02.01_Aberto, Figma 24/12): Responsabilidade Social deixa a linha de baixo e vira item
  // principal, o último da lista; no lugar dele entra o aviso de direitos (texto pequeno, sem link).
  // Feito aqui porque o HTML do menu das páginas protegidas fica no conteúdo cifrado. Idempotente:
  // se o HTML já trouxer o item e o aviso, nada é duplicado.
  (() => {
    const m = document.querySelector('[data-menu]');
    if (!m) return;
    const isRso = (el) => /^responsabilidade social$/i.test(el.textContent.replace(/\s+/g, ' ').trim());
    const list = m.querySelector('.menu__list');
    const current = list && [...list.querySelectorAll('.menu__link')].find(isRso);
    if (current) {
      // item já no HTML: garante o ponto de quebra do mobile
      const t = current.querySelector('.menu__text');
      if (t && !t.querySelector('.menu__break')) t.innerHTML = 'Responsabilidade<span class="menu__break"> </span>Social';
    } else if (list) {
      const li = document.createElement('li');
      li.className = 'menu__item';
      li.setAttribute('data-menu-item', '');
      li.dataset.image = SITE_ROOT + 'assets/img/menu-6.jpg'; // foto da coluna da direita no hover (a única ainda sem item)
      li.innerHTML = '<a class="menu__link" href="#"><span class="menu__text">Responsabilidade<span class="menu__break"> </span>Social</span><span class="menu__line"></span></a>';
      list.appendChild(li); // no mobile o espaço vira quebra de linha (menu__break), como no Figma; destino definido logo abaixo, junto com os demais links de Responsabilidade Social
    }
    const bottom = m.querySelector('.menu__bottom');
    if (!bottom) return;
    const small = [...bottom.children].find((el) => el.tagName === 'A' && isRso(el));
    if (small) small.remove();
    if (!bottom.querySelector('.menu__legal')) {
      const legal = document.createElement('p');
      legal.className = 'menu__legal';
      legal.textContent = '© 2026 XBRI. Todos os direitos reservados.';
      bottom.insertBefore(legal, bottom.firstChild);
    }
  })();

  // páginas já publicadas: os itens do menu apontam para elas (o HTML das páginas protegidas não precisa ser refeito)
  const PAGE_LINKS = { Blog: 'blog/', Garantia: 'garantia/', 'Sobre a XBRI': 'sobre-a-xbri/' };
  document.querySelectorAll('.menu__link').forEach((a) => {
    const path = PAGE_LINKS[a.textContent.trim()];
    if (!path || a.getAttribute('href') !== '#') return;
    a.setAttribute('href', SITE_ROOT + path);
    if (location.pathname.replace(/\/index\.html$/, '/').endsWith('/' + path)) a.setAttribute('aria-current', 'page');
  });

  // Responsabilidade Social (último item do menu e, se houver, rodapé) leva à página inicial de
  // Responsabilidade Social, que reúne UNICEF e McDia Feliz (troca o link das páginas já publicadas sem refazer o HTML protegido)
  const RSO_PATH = 'responsabilidade-social/';
  document.querySelectorAll('[data-menu] a, .footer a').forEach((a) => {
    if (!/^responsabilidade social$/i.test(a.textContent.replace(/\s+/g, ' ').trim())) return;
    a.setAttribute('href', SITE_ROOT + RSO_PATH);
    a.removeAttribute('target');
    if (location.pathname.replace(/\/index\.html$/, '/').endsWith('/' + RSO_PATH)) a.setAttribute('aria-current', 'page');
  });

  // logo do McDia Feliz no rodapé leva à página da parceria (28/12/2026), como o logo da UNICEF
  // (o logo vem sem link no HTML protegido: ganha o link aqui, sem refazer as páginas)
  const MCDIA_PATH = 'mcdia-feliz/';
  document.querySelectorAll('.footer .footer__partner--mcdia').forEach((img) => {
    let a = img.closest('a');
    if (!a) {
      a = document.createElement('a');
      img.parentNode.insertBefore(a, img);
      a.appendChild(img);
    }
    a.setAttribute('href', SITE_ROOT + MCDIA_PATH);
    a.removeAttribute('target');
    if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', 'McDia Feliz');
    if (location.pathname.replace(/\/index\.html$/, '/').endsWith('/' + MCDIA_PATH)) a.setAttribute('aria-current', 'page');
  });

  // links internos ainda não existem: evita salto para o topo
  // (confere o href na hora do clique: links que ganham destino depois, como o banner do Manual, seguem normalmente)
  document.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => {
    if (a.getAttribute('href') === '#') e.preventDefault();
  }));

  // idioma (visual)
  // (o seletor aparece na nav no desktop e dentro do menu no mobile: os dois ficam sincronizados)
  document.querySelectorAll('.lang').forEach((btn) => {
    btn.addEventListener('click', () => {
      const code = btn.textContent.trim();
      document.querySelectorAll('.lang').forEach((b) => { const on = b.textContent.trim() === code; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); });
    });
  });

  /* =========================================================
     MENU
     ========================================================= */
  const menu = document.querySelector('[data-menu]');
  if (menu) {
    const panel = menu.querySelector('[data-menu-panel]');
    const media = menu.querySelector('[data-menu-media]');
    const images = menu.querySelector('[data-menu-images]');
    const items = [...menu.querySelectorAll('[data-menu-item]')];
    const socials = menu.querySelector('[data-menu-socials]');
    const openBtn = document.querySelector('[data-menu-open]');
    const closeBtn = menu.querySelector('[data-menu-close]');
    const staggerEls = [...items, socials].filter(Boolean);

    let state = 'closed'; // closed | opening | open | closing
    let running = [];
    let current = -1;
    let layerZ = 1;

    const killAll = () => { running.forEach((t) => t.kill()); running = []; };
    const clip = (el, top, bottom) => { el.style.clipPath = `inset(${top}% 0% ${bottom}% 0%)`; };

    // pré-carrega as imagens do menu
    const preload = () => items.forEach((it) => { const i = new Image(); i.decoding = 'async'; i.src = it.dataset.image; });
    if (document.readyState === 'complete') setTimeout(preload, 600);
    else window.addEventListener('load', () => setTimeout(preload, 600));

    const makeLayer = (src) => {
      const layer = document.createElement('div');
      layer.className = 'menu__image';
      const img = document.createElement('img');
      img.className = 'menu__photo';
      img.src = src;
      img.alt = '';
      layer.appendChild(img);
      layer.style.zIndex = String(layerZ++);
      images.appendChild(layer);
      return layer;
    };

    const showImage = (index, animate = true) => {
      if (index === current) return;
      current = index;
      const layer = makeLayer(items[index].dataset.image);
      if (!animate) {
        [...images.children].forEach((c) => { if (c !== layer) c.remove(); });
        return;
      }
      // entrada por desfoque: a nova imagem surge desfocada e transparente e entra em foco
      // por cima da anterior, junto com o zoom out
      const BLUR = 20; // px no grid de 1640
      // o desfoque vai na foto (maior que o quadro), para as bordas não clarearem
      const photo = layer.firstChild;
      layer.style.opacity = '0';
      photo.style.filter = `blur(${BLUR * unit}px)`;
      layer.style.transform = 'scale(1.2)';
      // a imagem aparece em 0,9s e o foco chega em 1,0s
      tween({ from: 0, to: 1, duration: 0.9, easing: ease.cubicOut, onUpdate: (v) => { layer.style.opacity = String(v); } });
      tween({
        from: BLUR, to: 0, duration: 1.0, easing: ease.cubicOut,
        onUpdate: (v) => { photo.style.filter = v <= 0.05 ? 'none' : `blur(${v * unit}px)`; },
      });
      tween({
        from: 1.2, to: 1, duration: 4, easing: ease.cubicOut,
        onUpdate: (v) => { layer.style.transform = `scale(${v})`; },
        onComplete: () => {
          // mantém apenas a camada final e a anterior
          const layers = [...images.children];
          const idx = layers.indexOf(layer);
          layers.slice(0, Math.max(0, idx - 1)).forEach((c) => c.remove());
        },
      });
    };

    items.forEach((item, i) => {
      item.addEventListener('mouseenter', () => { if (state !== 'closed') showImage(i); });
      item.querySelector('a').addEventListener('focus', () => { if (state !== 'closed') showImage(i); });
    });

    const openMenu = () => {
      if (state === 'open' || state === 'opening') return;
      killAll();
      state = 'opening';
      if (lenis) lenis.stop();
      menu.classList.add('is-active');
      menu.setAttribute('aria-hidden', 'false');
      openBtn.setAttribute('aria-expanded', 'true');

      // estado inicial
      current = -1;
      images.innerHTML = '';
      showImage(0, false);
      clip(panel, 0, 100);
      clip(media, 0, 100);
      staggerEls.forEach((el) => { el.style.opacity = '0'; el.style.transform = `translate3d(0, ${40 * unit}px, 0)`; });

      requestAnimationFrame(() => {
        menu.classList.add('is-open');
        running.push(tween({ from: 100, to: 0, duration: 1.2, easing: ease.quintInOut, onUpdate: (v) => clip(panel, 0, v) }));
        running.push(tween({
          from: 100, to: 0, duration: 1.2, delay: 0.05, easing: ease.quintInOut,
          onUpdate: (v) => clip(media, 0, v),
          onComplete: () => { state = 'open'; },
        }));
        staggerEls.forEach((el, i) => {
          running.push(tween({
            from: 0, to: 1, duration: 1.0, delay: 0.6 + i * 0.05, easing: ease.quartOut,
            onUpdate: (p) => {
              el.style.opacity = p.toFixed(4);
              el.style.transform = `translate3d(0, ${((1 - p) * 40 * unit).toFixed(3)}px, 0)`;
            },
          }));
        });
        setTimeout(() => closeBtn.focus({ preventScroll: true }), 650);
      });
    };

    const closeMenu = () => {
      if (state === 'closed' || state === 'closing') return;
      // ponto de partida: quanto do painel já está fechado (inset inferior)
      const insetBottom = (el) => { const m = el.style.clipPath.match(/inset\(([\d.]+)% [\d.]+% ([\d.]+)%/); return m ? parseFloat(m[2]) : 0; };
      const pb = insetBottom(panel);
      const mb = insetBottom(media);
      killAll();
      state = 'closing';
      menu.classList.remove('is-open');
      openBtn.setAttribute('aria-expanded', 'false');

      running.push(tween({ from: mb, to: 100, duration: 1.1, easing: ease.quintInOut, onUpdate: (v) => clip(media, 0, v) }));
      running.push(tween({
        from: pb, to: 100, duration: 1.15, delay: 0.06, easing: ease.quintInOut,
        onUpdate: (v) => clip(panel, 0, v),
        onComplete: () => {
          state = 'closed';
          menu.classList.remove('is-active');
          menu.setAttribute('aria-hidden', 'true');
          clip(panel, 0, 100);
          clip(media, 0, 100);
          if (lenis) lenis.start();
          openBtn.focus({ preventScroll: true });
        },
      }));
    };

    openBtn.addEventListener('click', openMenu);
    closeBtn.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => {
      if (state === 'closed') return;
      if (e.key === 'Escape') { closeMenu(); return; }
      if (e.key === 'Tab') {
        const f = [...menu.querySelectorAll('a, button')];
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!menu.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* =========================================================
     NAV AO ROLAR (29/12/2026, todas as páginas; estilos em main.css)
     - topo da página: a nav fica como em cada página (absoluta, sem faixa) e rola junto com o conteúdo
     - passou do hero (fim do hero menos a altura da faixa; nas páginas sem hero alto, metade da altura da
       tela, no mínimo 120 px): a nav vira fixa e fica fora da tela, já na versão light (a troca é
       instantânea, ela já saiu de cena rolando)
     - rolando para cima: desce fixa no topo (faixa branca 80% + desfoque); rolando para baixo: sobe e some
     - voltando para o hero (scroll ≤ esse mesmo limite): a faixa sobe e some (mesma curva e duração da
       saída rolando para baixo) e não volta a descer ali; assim que ela sai inteira da tela (conferido a
       cada quadro), volta a ser a nav tradicional sem transição (rola junto com a página e aparece sozinha
       quando o topo chega, sem a faixa se dissolvendo por cima dela). Se o topo chega antes (rolagem muito
       rápida), a troca acontece na hora. Nas páginas sem hero alto o limite é metade da tela (não 120 px)
       para a faixa ter espaço de sair antes de a nav tradicional aparecer, sem salto. Salto direto ao topo
       com a faixa à vista (Home, âncora): a faixa se dissolve no lugar, como antes.
     O sentido do scroll só vale depois de 6 px seguidos no mesmo sentido (não pisca com o tremor do
     trackpad nem com a inércia do Lenis). Com o menu em tela cheia aberto nada muda; com foco do teclado
     numa nav escondida, ela aparece. Estado para as páginas: html.is-nav-stuck, html.is-nav-shown,
     --nav-h (altura da faixa) e XBRI.nav / XBRI.onNav(fn).
     ========================================================= */
  const navState = { stuck: false, shown: false, height: 0 };
  const navHandlers = [];
  const navEl = document.querySelector('.nav');
  if (navEl) {
    const menuEl = document.querySelector('[data-menu]');
    const DIR_MIN = 6; // px seguidos no mesmo sentido para mostrar/esconder
    const NO_HERO = 120; // px: limite mínimo nas páginas sem hero alto (o limite é metade da altura da tela)

    // logo claro (logo.svg, sobre o hero escuro): a versão escura entra por cima e se dissolve na faixa clara
    const logo = navEl.querySelector('.nav__logo');
    const logoImg = logo && logo.querySelector('img');
    const logoSrc = logoImg ? logoImg.getAttribute('src') || '' : '';
    if (logoImg && /(^|\/)logo\.svg([?#]|$)/.test(logoSrc)) {
      const alt = document.createElement('img');
      alt.className = 'nav__logo-alt';
      alt.src = logoSrc.replace(/logo\.svg/, 'logo-positive.svg');
      alt.alt = '';
      alt.setAttribute('aria-hidden', 'true');
      alt.decoding = 'async';
      logo.classList.add('nav__logo--swap');
      logo.appendChild(alt);
    }

    let limit = NO_HERO;
    let topH = navEl.offsetHeight / unit; // altura da nav tradicional (do topo), em px do Figma
    let slideMs = 0; // duração do deslocamento (--nav-dur); 0 com movimento reduzido
    const measure = () => {
      // altura da faixa: --nav-h (não a do ::before, que pode mudar por página; na Garantia, com o submenu preso, a faixa é a dele)
      navState.height = navH;
      if (!navEl.classList.contains('is-stuck')) topH = navEl.offsetHeight / unit;
      const dur = getComputedStyle(root).getPropertyValue('--nav-dur').trim();
      slideMs = reduceMotion ? 0 : (parseFloat(dur) || 0) * (/ms$/.test(dur) ? 1 : 1000);
      const heroH = hero ? hero.offsetHeight : 0;
      limit = heroH > 300
        ? Math.max(NO_HERO, hero.getBoundingClientRect().top + scrollY() + heroH - navState.height)
        : Math.max(NO_HERO, window.innerHeight * 0.5);
    };

    let stuck = false;
    let hidden = false;
    let lastY = scrollY();
    let acc = 0; // rolagem acumulada no sentido atual (+ desce, − sobe)
    let outEnd = 0; // fim (performance.now) da última saída da faixa para cima
    let releasing = false; // de volta ao hero: esperando a faixa sair da tela para virar a nav tradicional
    const render = (instant) => {
      if (instant) navEl.classList.add('is-instant');
      navEl.classList.toggle('is-stuck', stuck);
      navEl.classList.toggle('is-hidden', stuck && hidden);
      if (stuck) navEl.classList.add('was-stuck');
      root.classList.toggle('is-nav-stuck', stuck);
      root.classList.toggle('is-nav-shown', stuck && !hidden);
      if (instant) {
        void navEl.offsetWidth; // aplica sem transição antes de devolver as transições
        requestAnimationFrame(() => navEl.classList.remove('is-instant'));
      }
      navState.stuck = stuck;
      navState.shown = stuck && !hidden;
      navHandlers.forEach((fn) => fn({ ...navState }));
    };

    // faixa já fora da tela, de volta à área do hero: volta a ser a nav tradicional, sem transição
    const release = () => {
      releasing = false;
      if (!stuck || !hidden || scrollY() > limit) return;
      stuck = false;
      hidden = false;
      render(true);
    };
    frameHandlers.push(() => {
      if (!releasing) return;
      if (!stuck || !hidden || scrollY() > limit) { releasing = false; return; }
      if (performance.now() >= outEnd || navEl.getBoundingClientRect().bottom <= 0.5) release();
    });

    const onNavScroll = (y) => {
      const d = y - lastY;
      lastY = y;
      if (menuEl && menuEl.classList.contains('is-active')) { acc = 0; return; } // menu aberto: não esconde nada
      if (d) acc = (acc > 0) === (d > 0) && acc !== 0 ? acc + d : d;
      if (!stuck) {
        if (y > limit) { stuck = true; hidden = true; acc = 0; render(true); }
        return;
      }
      if (y <= limit) {
        // área do hero (ou topo das páginas sem hero alto): a faixa não fica à vista aqui
        acc = 0;
        const atTop = y <= topH * unit; // a nav tradicional já estaria aparecendo
        if (!hidden) {
          if (atTop) { stuck = false; render(); return; } // salto direto ao topo: a faixa se dissolve no lugar
          hidden = true;
          outEnd = performance.now() + slideMs;
          render();
        }
        if (atTop || performance.now() >= outEnd) release();
        else releasing = true;
        return;
      }
      if (acc >= DIR_MIN && !hidden) { hidden = true; outEnd = performance.now() + slideMs; render(); }
      else if (acc <= -DIR_MIN && hidden) { hidden = false; render(); }
    };

    navEl.addEventListener('focusin', () => {
      if (stuck && hidden && scrollY() > limit) { hidden = false; acc = 0; render(); }
    });
    measure();
    scrollHandlers.push(onNavScroll);
    resizeHandlers.push(() => { measure(); onNavScroll(scrollY()); });
    window.addEventListener('load', () => { measure(); onNavScroll(scrollY()); });
    onNavScroll(scrollY());
  }


  /* =========================================================
     AVISO DE COOKIES
     - abre uma vez por login: aparece na primeira página depois de entrar com login e senha e não volta
       nas páginas seguintes nem ao atualizar; só reaparece num novo login (nova aba ou janela)
     - a marca de "já exibido" e a escolha ficam no sessionStorage, que dura o mesmo que o acesso
       (a tela de login também guarda o acesso no sessionStorage da aba)
     - Aceitar grava os cookies de análise; Rejeitar (ou navegar sem escolher) mantém só os necessários
     - sem botão de fechar e sem preferências
     ========================================================= */
  const CONSENT_KEY = 'xbri-cookies';
  const POLICY_VERSION = '1';
  const readConsent = () => {
    try {
      const c = JSON.parse(sessionStorage.getItem(CONSENT_KEY) || 'null');
      return c && c.version === POLICY_VERSION ? c : null;
    } catch (e) { return null; }
  };
  const saveConsent = (c) => { try { sessionStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) {} };
  let consent = readConsent();
  const cookieBanner = () => {
    if (consent) return;
    // exibido: não volta mais neste acesso, mesmo sem escolha (vale "navegar sem escolher")
    consent = { choice: null, date: new Date().toISOString(), version: POLICY_VERSION };
    saveConsent(consent);
    const box = document.createElement('div');
    box.className = 'cookie';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Aviso de cookies');
    box.innerHTML = '<p class="cookie__text">Este site utiliza cookies necessários ao funcionamento e, com consentimento, cookies de análise. Consulte a <a class="cookie__link" href="' + SITE_ROOT + 'politica-de-cookies/">Política de Cookies</a>.</p>'
      + '<div class="cookie__actions">'
      + '<button class="btn-core btn-core--secondary" type="button" data-cookie-choice="rejected">Rejeitar</button>'
      + '<button class="btn-core btn-core--primary" type="button" data-cookie-choice="accepted">Aceitar</button>'
      + '</div>';
    const menuEl = document.querySelector('[data-menu]');
    if (menuEl) body.insertBefore(box, menuEl); else body.appendChild(box);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('is-in')));
    // o desfoque do fundo é refeito a cada quadro em que a página corre por baixo do aviso e pesa na
    // rolagem: durante a rolagem ele sai e volta suave quando a página para
    let idle = 0;
    scrollHandlers.push(() => {
      if (!box.isConnected) return;
      if (!idle) box.classList.add('is-scrolling');
      clearTimeout(idle);
      idle = setTimeout(() => { idle = 0; box.classList.remove('is-scrolling'); }, 160);
    });
    box.querySelectorAll('[data-cookie-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        consent = { choice: btn.dataset.cookieChoice, date: new Date().toISOString(), version: POLICY_VERSION };
        saveConsent(consent);
        document.dispatchEvent(new CustomEvent('xbri:consent', { detail: consent }));
        box.classList.add('is-out');
        box.classList.remove('is-in');
        setTimeout(() => box.remove(), 420);
      });
    });
  };
  // entra depois da abertura da página (o título do header já em cena)
  const scheduleCookie = () => setTimeout(cookieBanner, reduceMotion ? 0 : 900);

  /* ---------------- Banner do Manual de Uso e Garantia: abre o PDF em nova aba ---------------- */
  // caminho a partir do próprio main.js, para funcionar na home e nas páginas internas (menu)
  const mainSrc = [...document.scripts].map((s) => s.src).find((src) => /assets\/js\/main\.js/.test(src)) || location.href;
  const MANUAL_PDF = new URL('../docs/Manual-de-Uso-e-Garantia-XBRI-VR02.pdf', mainSrc).href;
  document.querySelectorAll('.card-manual').forEach((card) => {
    const link = card.closest('a');
    if (link) {
      link.href = MANUAL_PDF;
      link.target = '_blank';
      link.rel = 'noopener';
      link.removeAttribute('download');
      link.setAttribute('aria-label', 'Manual de Uso e Garantia (PDF, abre em nova aba)');
      return;
    }
    const openPdf = () => window.open(MANUAL_PDF, '_blank', 'noopener');
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', 'Manual de Uso e Garantia (PDF, abre em nova aba)');
    card.style.cursor = 'pointer';
    card.addEventListener('click', openPdf);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); openPdf(); } });
  });

  /* ---------------- API para os scripts de cada página ---------------- */
  window.XBRI = {
    get unit() { return unit; },
    get mobile() { return isMobile; },
    get lenis() { return lenis; },
    reduceMotion,
    ease,
    tween,
    scrollY,
    onScroll: (fn) => { scrollHandlers.push(fn); },
    onFrame: (fn) => { frameHandlers.push(fn); },
    onResize: (fn) => { resizeHandlers.push(fn); },
    onReady: (fn) => { if (isReady) fn(); else readyHandlers.push(fn); },
    get consent() { return consent; }, // { choice: 'accepted' | 'rejected' | null (exibido, sem escolha), date, version } ou null
    get nav() { return { ...navState }; }, // { stuck: fixa na versão light, shown: fixa e à vista, height: px da faixa }
    onNav: (fn) => { navHandlers.push(fn); },
  };
})();
