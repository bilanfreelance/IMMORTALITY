/* IMMORTALITY — interactions & motion (GSAP + ScrollTrigger + SplitText + Lenis) */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const STATIC = params.has('static');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDesk = () => innerWidth >= 1100;

  /* ---------- fluid unit: 1u = 1px of the 1920 frame (scrollbar-safe) ---------- */
  const setU = () => html.style.setProperty('--u', (html.clientWidth / 1920) + 'px');
  setU(); addEventListener('resize', setU);

  /* ---------- roll-text markup (buttons, nav) ---------- */
  $$('.btn__t, .nav__link span').forEach(el => {
    const t = el.textContent.trim();
    el.innerHTML = `<span class="roll-in">${t}</span><span class="roll-in" aria-hidden="true">${t}</span>`;
  });
  $$('.cta-bar .roll').forEach(el => {
    const t = el.textContent.trim();
    el.innerHTML = `<span style="display:block">${t}</span><span style="display:block" aria-hidden="true">${t}</span>`;
  });

  /* ---------- menu ---------- */
  const burger = $('.nav__burger');
  const menu = $('.menu');
  const toggleMenu = (open) => {
    const o = open ?? !html.classList.contains('menu-open');
    html.classList.toggle('menu-open', o);
    menu.setAttribute('aria-hidden', !o);
    burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
    if (window.lenis) o ? lenis.stop() : lenis.start();
    if (o && window.gsap) gsap.fromTo('.menu__links a', { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, stagger: .06, delay: .25, ease: 'expo.out' });
  };
  burger.addEventListener('click', () => toggleMenu());

  /* ---------- static / no-gsap fallback ---------- */
  if (STATIC || REDUCED || !window.gsap) {
    html.classList.add('no-motion');
    document.body.classList.remove('is-loading');
    $('.preloader')?.remove();
    initSlider(null);
    initAccordion();
    initMarqueesCSS();
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.clearScrollMemory('manual');
  window.scrollTo(0, 0);
  addEventListener('beforeunload', () => window.scrollTo(0, 0));
  gsap.defaults({ ease: 'expo.out' });

  /* ---------- smooth scroll ---------- */
  const lenis = new Lenis({ lerp: .09, smoothWheel: true, syncTouch: false });
  window.lenis = lenis;
  lenis.stop();
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = $(id); if (!target) return;
    e.preventDefault(); toggleMenu(false);
    lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
  }));
  $('.js-top').addEventListener('click', e => { e.preventDefault(); lenis.scrollTo(0, { duration: 2.2, easing: t => 1 - Math.pow(1 - t, 4) }); });

  /* ---------- split text ---------- */
  const splits = [];
  document.fonts.ready.then(() => {
    $$('.js-chars').forEach(el => splits.push(new SplitText(el, { type: 'chars', charsClass: 'char' })));
    $$('.js-lines').forEach(el => splits.push(new SplitText(el, { type: 'lines', linesClass: 'split-line', mask: 'lines' })));
    boot();
  });

  /* ---------- preloader ---------- */
  function boot() {
    const pre = $('.preloader');
    const word = new SplitText('.preloader__word', { type: 'chars', charsClass: 'char' });
    const count = { v: 0 }, cEl = $('.js-count');
    const heroImg = $('.hero__img');
    const imgReady = heroImg.complete ? Promise.resolve() : new Promise(r => { heroImg.onload = heroImg.onerror = r; });

    let loaded = false;
    const tl = gsap.timeline();
    tl.from(word.chars, { yPercent: 110, duration: 1, stagger: .035, ease: 'expo.out' })
      .to(count, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => { cEl.textContent = String(Math.round(count.v)).padStart(3, '0'); } }, 0)
      .to('.preloader__bar i', { scaleX: 1, duration: 1.6, ease: 'power2.inOut' }, 0)
      .add(() => { if (!loaded) tl.pause(); }, 1.7)
      .to(word.chars, { yPercent: -110, duration: .7, stagger: .02, ease: 'expo.in' }, 1.75)
      .to(pre, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '-=.25')
      .add(() => { pre.remove(); document.body.classList.remove('is-loading'); lenis.start(); ScrollTrigger.refresh(); }, '-=.1')
      .add(heroIntro(), '-=.85');
    imgReady.then(() => { loaded = true; if (tl.paused()) tl.play(); });
    gsap.set(pre, { clipPath: 'inset(0 0 0% 0)' });

    initCursor();
    initMagnetic();
    initMarquees();
    initScroll();
    initAccordion();
    initSlider(gsap);
    initFooterWord();
    initLabParallax();
    if (FINE && isDesk() && window.HeroGL) { try { HeroGL($('.hero__gl'), heroImg.currentSrc || heroImg.src); } catch (e) { console.warn(e); } }
    ScrollTrigger.refresh();
  }

  /* ---------- hero intro ---------- */
  function heroIntro() {
    const tl = gsap.timeline();
    const title = $('.hero__title .char') ? $$('.hero__title .char') : [$('.hero__title')];
    tl.from('.hero__media', { scale: 1.18, opacity: 0, duration: 2, ease: 'expo.out' }, 0)
      .from(title, { yPercent: 120, rotate: 12, opacity: 0, duration: 1.4, stagger: { each: .045, from: 'center' } }, .1)
      .from('.nav > *', { y: -30, opacity: 0, duration: 1.1, stagger: .08 }, .35)
      .from('.crop', { scale: 0, rotate: -90, duration: 1, stagger: .06 }, .5)
      .from('.hero__eyebrow, .hero__sub .line, .hero .btn', { yPercent: 60, opacity: 0, duration: 1.2, stagger: .08 }, .55)
      .from('.hero__side, .hero__coords, .hero__scroll', { opacity: 0, duration: 1.2 }, .8)
      .from('.marquee--band', { yPercent: 100, duration: 1.2, ease: 'expo.out' }, .5);
    return tl;
  }

  /* ---------- cursor ---------- */
  function initCursor() {
    if (!FINE) return;
    html.classList.add('has-cursor');
    const c = $('.cursor'), ring = $('.cursor__ring'), dot = $('.cursor__dot'), label = $('.cursor__label');
    const rx = gsap.quickTo(ring, 'x', { duration: .55, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .55, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    addEventListener('pointermove', e => { rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], a, button, input, .svc');
      c.classList.remove('is-label', 'is-link', 'is-hidden');
      if (!t) return;
      const v = t.getAttribute('data-cursor');
      if (v === 'hide') c.classList.add('is-hidden');
      else if (v) { label.textContent = v; c.classList.add('is-label'); }
      else c.classList.add('is-link');
    });
    // dark cursor over lime sections
    $$('.manifesto, .quote, .stats__lime').forEach(sec => {
      sec.addEventListener('pointerenter', () => c.classList.add('is-dark'));
      sec.addEventListener('pointerleave', () => c.classList.remove('is-dark'));
    });
    document.addEventListener('pointerleave', () => gsap.to(c, { opacity: 0, duration: .3 }));
    document.addEventListener('pointerenter', () => gsap.to(c, { opacity: 1, duration: .3 }));
  }

  /* ---------- magnetic ---------- */
  function initMagnetic() {
    if (!FINE) return;
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .8, ease: 'elastic.out(1,.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: .8, ease: 'elastic.out(1,.4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .3); yTo((e.clientY - r.top - r.height / 2) * .4);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- marquees (velocity-reactive) ---------- */
  function fillMarquee(m) {
    const track = $('.marquee__track', m), g = $('.marquee__group', m);
    const need = Math.ceil((m.offsetWidth * 2) / Math.max(1, g.offsetWidth)) + 1;
    while (track.children.length < need) { const cl = g.cloneNode(true); cl.setAttribute('aria-hidden', 'true'); track.appendChild(cl); }
    return { track, w: () => g.offsetWidth };
  }
  function initMarqueesCSS() { /* static mode: keep design layout */ }
  function initMarquees() {
    const items = $$('.marquee').map(m => ({ m, ...fillMarquee(m), x: 0, base: parseFloat(m.dataset.speed || 1) }));
    let vel = 0, dir = 1;
    lenis.on('scroll', ({ velocity, direction }) => { vel = velocity; if (direction) dir = direction; });
    gsap.ticker.add((t, dt) => {
      const boost = 1 + Math.min(Math.abs(vel) * .12, 6);
      items.forEach(it => {
        const w = it.w(); if (!w) return;
        it.x -= it.base * dir * boost * dt * .06;
        it.x = gsap.utils.wrap(-w, 0, it.x);
        it.track.style.transform = `translate3d(${it.x}px,0,0)`;
      });
      vel *= .9;
    });
    addEventListener('resize', () => items.forEach(it => fillMarquee(it.m)));
  }

  /* ---------- scroll-driven ---------- */
  function initScroll() {
    const mm = gsap.matchMedia();

    // generic char reveals (excluding hero, handled by intro)
    $$('.js-chars').forEach(el => {
      if (el.closest('.hero') || el.closest('.footer__word')) return;
      gsap.from($$('.char', el), { yPercent: 105, rotate: 6, opacity: 0, duration: 1.3, stagger: .03,
        scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    gsap.from('.footer__word .char', { yPercent: 100, opacity: 0, duration: 1.4, stagger: .04, scrollTrigger: { trigger: '.footer__word', start: 'top 95%' } });
    $$('.js-lines').forEach(el => {
      gsap.from($$('.split-line > *', el).length ? $$('.split-line > *', el) : $$('.split-line', el), { yPercent: 105, duration: 1.2, stagger: .08, scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    // labels & small copy fade-up
    gsap.utils.toArray('main .lbl, main .sec-note, main .body:not(.step__d):not(.svc__desc)').forEach(el => {
      if (el.closest('.hero') || el.closest('.marquee') || el.closest('.stat') || el.closest('.case')) return;
      gsap.from(el, { y: 24, opacity: 0, duration: 1.1, scrollTrigger: { trigger: el, start: 'top 92%' } });
    });

    // image reveals + parallax
    $$('.reveal-img').forEach(fr => {
      const img = $('img', fr);
      gsap.fromTo(fr, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: fr, start: 'top 85%' } });
      gsap.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: fr, start: 'top 85%' } });
    });
    $$('.parallax-img').forEach(img => {
      const fr = img.parentElement;
      gsap.fromTo(fr, { '--py': -6 }, { '--py': 6, ease: 'none', scrollTrigger: { trigger: fr, start: 'top bottom', end: 'bottom top', scrub: true } });
      img.style.translate = '0 calc(var(--py, 0) * 1%)';
      img.style.scale = '1.12';
    });

    /* HERO: scroll-out parallax */
    mm.add('(min-width:1100px)', () => {
      gsap.to('.hero__media', { yPercent: 14, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero__title-wrap', { yPercent: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero__copy', { y: -80, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '30% top', end: '80% top', scrub: true } });
      // mouse parallax
      if (FINE) {
        const tx = gsap.quickTo('.hero__title', 'x', { duration: 1.2, ease: 'power3' }), ty = gsap.quickTo('.hero__title', 'y', { duration: 1.2, ease: 'power3' });
        const ix = gsap.quickTo('.hero__media', 'x', { duration: 1.6, ease: 'power3' });
        const h = e => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; tx(-nx * 40); ty(-ny * 24); ix(nx * 22); };
        $('.hero').addEventListener('pointermove', h);
        return () => $('.hero').removeEventListener('pointermove', h);
      }
    });

    /* MANIFESTO */
    $$('.st-line').forEach((line, i) => {
      const words = $$('.st-w', line), pills = $$('.pill', line);
      const tl = gsap.timeline({ scrollTrigger: { trigger: line, start: 'top 85%' } });
      tl.from(words, { yPercent: 70, opacity: 0, rotateX: -70, transformOrigin: '50% 100%', duration: 1.3, stagger: .12 });
      if (pills.length) tl.from(pills, { scaleX: 0, duration: 1.2, ease: 'expo.inOut' }, .1).from($$('img', line), { scale: 1.6, duration: 1.6 }, .25);
    });
    $$('.pill--img img').forEach(img => gsap.to(img, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
    // "forever": a liquid fill sweeps across and leaves the outline (design state) behind
    sweep('.st-outline', 'x');
    gsap.from('.fact .rule', { scaleX: 0, duration: 1.4, stagger: .12, ease: 'expo.inOut', scrollTrigger: { trigger: '.facts', start: 'top 90%' } });

    /* STATS */
    gsap.from('.stats__lime', { scaleY: 0, duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '.stats', start: 'top 80%' } });
    gsap.from('.stats .vrule', { scaleY: 0, duration: 1.4, stagger: .1, ease: 'expo.inOut', scrollTrigger: { trigger: '.stats', start: 'top 80%' } });
    gsap.from('.stat__v > span', { yPercent: 100, duration: 1.3, stagger: .1, scrollTrigger: { trigger: '.stats', start: 'top 75%' } });
    $$('.js-num').forEach(el => {
      const to = +el.dataset.to, o = { v: 0 };
      gsap.to(o, { v: to, duration: 2.2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
    });
    gsap.to('.inf', { scaleX: -1, duration: 2.4, repeat: -1, yoyo: true, ease: 'sine.inOut', scrollTrigger: { trigger: '.stats', toggleActions: 'play pause resume pause' } });
    setInterval(() => { const g = $('.glitch'); g.classList.add('is-glitch'); setTimeout(() => g.classList.remove('is-glitch'), 420); }, 3200);

    /* SERVICES */
    sweep('.services__t2', 'y');
    gsap.from('.svc', { opacity: 0, y: 40, duration: 1.2, stagger: .08, scrollTrigger: { trigger: '.svc-list', start: 'top 85%' } });
    gsap.from('.svc__rule', { scaleX: 0, duration: 1.5, stagger: .08, ease: 'expo.inOut', scrollTrigger: { trigger: '.svc-list', start: 'top 85%' } });

    /* WORKS */
    mm.add('(min-width:1100px)', () => {
      gsap.to('.works__t2', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.works__head', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.to('.works__t1', { xPercent: 6, ease: 'none', scrollTrigger: { trigger: '.works__head', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.case--tall', { y: 120 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.cases', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.case--sm:nth-of-type(4)', { y: 100 }, { y: -60, ease: 'none', scrollTrigger: { trigger: '.case--sm', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.sticker', { rotate: -14, y: 40 }, { rotate: 30, y: -40, ease: 'none', scrollTrigger: { trigger: '.case--xl', start: 'top bottom', end: 'bottom top', scrub: 1 } });
      gsap.from('.sticker-wrap', { scale: 0, duration: 1.2, ease: 'back.out(2)', scrollTrigger: { trigger: '.case--xl', start: 'top 70%' } });
    });
    if (FINE) $$('.case').forEach(c => { const im = $('.case__cover img', c);
      c.addEventListener('pointerenter', () => gsap.to(im, { scale: 1.07, duration: 1.2, ease: 'expo.out', overwrite: 'auto' }));
      c.addEventListener('pointerleave', () => gsap.to(im, { scale: 1, duration: 1.2, ease: 'expo.out', overwrite: 'auto' })); });
    gsap.from('.case__meta > *', { y: 30, opacity: 0, duration: 1.1, stagger: .04, scrollTrigger: { trigger: '.cases', start: 'top 70%' } });

    /* PROCESS */
    const steps = $$('.step');
    mm.add('(min-width:1100px)', () => {
      gsap.fromTo('.rail__p', { scaleY: 1 }, { scaleY: 1050 / 262, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 55%', end: 'bottom 55%', scrub: true } });
    });
    steps.forEach((st, i) => ScrollTrigger.create({ trigger: st, start: 'top 60%', end: 'bottom 60%',
      onToggle: s => { if (s.isActive) steps.forEach((x, j) => x.classList.toggle('is-active', j <= i)); },
      onLeaveBack: () => { if (i > 0) steps.forEach((x, j) => x.classList.toggle('is-active', j < i)); } }));
    gsap.from('.step__rule', { scaleX: 0, duration: 1.4, stagger: .1, ease: 'expo.inOut', scrollTrigger: { trigger: '.steps', start: 'top 85%' } });
    gsap.from('.step__t, .step__d', { y: 30, opacity: 0, duration: 1.2, stagger: .06, scrollTrigger: { trigger: '.steps', start: 'top 80%' } });

    /* LAB */
    gsap.from('.tile-wrap', { yPercent: 35, rotation: (i) => [8, -6, 5, -8, 6][i], opacity: 0, duration: 1.6, stagger: .09, scrollTrigger: { trigger: '.lab__strip', start: 'top 85%' } });

    /* QUOTE */
    gsap.from('.quote__mark', { scale: 0, rotate: -40, transformOrigin: '20% 80%', duration: 1.4, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.quote', start: 'top 70%' } });

    /* CTA */
    mm.add('(min-width:1100px)', () => {
      gsap.fromTo('.cta__img', { yPercent: -12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.cta__t1', { xPercent: -10 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cta__head', start: 'top bottom', end: 'center center', scrub: true } });
      gsap.fromTo('.cta__t2', { xPercent: 10 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cta__head', start: 'top bottom', end: 'center center', scrub: true } });
    });
    gsap.from('.cta__row > *', { y: 50, opacity: 0, duration: 1.2, stagger: .1, scrollTrigger: { trigger: '.cta__row', start: 'top 92%' } });
  }

  // a fill that passes through an outline word and leaves it as designed
  function sweep(sel, axis) {
    const el = $(sel); if (!el) return;
    el.style.setProperty('--a', '0%'); el.style.setProperty('--b', '100%');
    const st = document.createElement('style');
    st.textContent = axis === 'x'
      ? `${sel}::after{clip-path:inset(0 var(--b) 0 var(--a))!important}`
      : `${sel}::after{clip-path:inset(var(--a) 0 var(--b) 0)!important}`;
    document.head.appendChild(st);
    const o = { a: 0, b: 100 };
    const upd = () => { el.style.setProperty('--a', o.a + '%'); el.style.setProperty('--b', o.b + '%'); };
    if (axis === 'y') { o.a = 100; o.b = 0; upd(); }
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 75%' }, onUpdate: upd });
    if (axis === 'x') tl.to(o, { b: 0, duration: 1.1, ease: 'expo.inOut' }).to(o, { a: 100, duration: 1.1, ease: 'expo.inOut' }, '+=.35');
    else tl.to(o, { a: 0, duration: 1.2, ease: 'expo.inOut' }).to(o, { b: 100, duration: 1.2, ease: 'expo.inOut' }, '+=.35');
    if (FINE) el.addEventListener('pointerenter', () => { if (!tl.isActive()) tl.restart(); });
  }

  /* ---------- services accordion ---------- */
  function initAccordion() {
    const rows = $$('.svc');
    let t;
    const open = (row, toggle) => {
      if (row.classList.contains('is-open')) { if (toggle && !isDesk()) { row.classList.remove('is-open'); row.setAttribute('aria-expanded', 'false'); refresh(); } return; }
      rows.forEach(r => { const o = r === row; r.classList.toggle('is-open', o); r.setAttribute('aria-expanded', o); });
      refresh();
    };
    const refresh = () => { if (!isDesk() && window.ScrollTrigger) { clearTimeout(refresh.t); refresh.t = setTimeout(() => ScrollTrigger.refresh(), 900); } };
    rows.forEach(row => {
      if (FINE) {
        row.addEventListener('pointerenter', () => { clearTimeout(t); t = setTimeout(() => { if (isDesk()) open(row); }, 110); });
        row.addEventListener('pointerleave', () => clearTimeout(t));
      }
      row.addEventListener('click', () => open(row, true));
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(row, true); } });
      // open media follows the cursor a little
      if (FINE && window.gsap) {
        const m = $('.svc__media', row);
        const xTo = gsap.quickTo(m, 'x', { duration: 1, ease: 'power3' }), yTo = gsap.quickTo(m, 'y', { duration: 1, ease: 'power3' });
        row.addEventListener('pointermove', e => { if (!isDesk()) return; const r = row.getBoundingClientRect(); xTo(((e.clientX - r.left) / r.width - .5) * 40); yTo(((e.clientY - r.top) / r.height - .5) * 24); });
        row.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      }
    });
  }

  /* ---------- lab: pointer parallax ---------- */
  function initLabParallax() {
    if (!FINE) return;
    const lab = $('.lab'), wraps = $$('.tile-wrap');
    const tos = wraps.map(w => ({ x: gsap.quickTo(w, 'x', { duration: 1.4, ease: 'power3' }), y: gsap.quickTo(w, 'y', { duration: 1.4, ease: 'power3' }) }));
    const depth = [1, -.6, .8, -1, .5];
    lab.addEventListener('pointermove', e => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; tos.forEach((t, i) => { t.x(nx * 40 * depth[i]); t.y(ny * 30 * depth[i]); }); });
    lab.addEventListener('pointerleave', () => tos.forEach(t => { t.x(0); t.y(0); }));
  }

  /* ---------- footer word wave ---------- */
  function initFooterWord() {
    if (!FINE) return;
    $$('.footer__word .char').forEach((c, i, all) => c.addEventListener('pointerenter', () => {
      all.forEach((o, j) => { const d = Math.abs(i - j); if (d < 3) gsap.to(o, { yPercent: -18 + d * 6, duration: .35, ease: 'power3.out', overwrite: 'auto', onComplete: () => gsap.to(o, { yPercent: 0, duration: 1.1, ease: 'elastic.out(1,.35)' }) }); });
    }));
  }

  /* ---------- testimonial slider ---------- */
  function initSlider(g) {
    const Q = [
      { t: "They didn't redesign our brand. They resurrected it — and now it refuses to age.", n: 'Marta Koval', r: 'CMO — Pantheon fashion house', a: 'assets/img/avatar.webp' },
      { t: 'Our launch went from forgettable to folklore. The identity still trends two years later.', n: 'Oskar Nowak', r: 'Founder — Asteroid Labs', a: 'assets/img/case-asteroid.webp' },
      { t: 'They treat a website like a monument. Every scroll feels carved, not coded.', n: 'Iryna Melnyk', r: 'Head of brand — Halo Records', a: 'assets/img/case-halo.webp' },
      { t: 'Ten weeks. One myth. Our community now quotes our brand back to us.', n: 'Kacper Wiśniewski', r: 'CEO — Glitch Arcade', a: 'assets/img/case-glitch.webp' },
      { t: 'The AI content engine they built publishes while we sleep — and it sounds like us.', n: 'Sofiia Bondar', r: 'Growth lead — Tape 404', a: 'assets/img/case-tape.webp' },
      { t: 'Mortals sell products. Immortality made us a reason to exist.', n: 'Andrii Hrytsenko', r: 'Partner — Olympos capital', a: 'assets/img/statue.webp' }
    ];
    let i = 0, busy = false, timer;
    const T = $('.js-qt'), N = $('.js-qn'), R = $('.js-qr'), A = $('.js-qa'), I = $('.js-qi');
    const set = k => { T.textContent = Q[k].t; N.textContent = Q[k].n; R.textContent = Q[k].r; A.src = Q[k].a; I.textContent = String(k + 1).padStart(2, '0'); };
    const go = d => {
      if (busy) return; const k = (i + d + Q.length) % Q.length;
      if (!g) { i = k; set(k); return; }
      busy = true;
      g.timeline({ onComplete: () => { busy = false; } })
        .to([T, '.quote__who'], { yPercent: -30, opacity: 0, duration: .45, ease: 'expo.in', stagger: .04 })
        .add(() => { i = k; set(k); })
        .fromTo([T, '.quote__who'], { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .06 })
        .fromTo('.quote__mark', { rotate: d * 20 }, { rotate: 0, duration: 1, ease: 'elastic.out(1,.4)' }, '<');
      restart();
    };
    const restart = () => { clearInterval(timer); if (g) timer = setInterval(() => go(1), 7000); };
    $('.qbtn--next').addEventListener('click', () => go(1));
    $('.qbtn--prev').addEventListener('click', () => go(-1));
    // swipe
    let sx = null; const q = $('.quote');
    q.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    q.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); sx = null; });
    Q.slice(1).forEach(x => { const im = new Image(); im.src = x.a; });
    restart();
  }
})();
