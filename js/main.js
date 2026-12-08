/* =========================================================
   Boulangerie Le Hérisson — animations & interactions
   GSAP + ScrollTrigger + Lenis (défilement fluide)
   ========================================================= */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------- Année ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Ouvert / fermé (heure de Paris) ---------- */
  function parisNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      }).formatToParts(new Date());
      const get = t => parts.find(p => p.type === t).value;
      const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: days[get('weekday')], minutes: (+get('hour') % 24) * 60 + (+get('minute')) };
    } catch (e) {
      const d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  }
  function updateStatus() {
    const { day, minutes } = parisNow();
    const OPEN = 7 * 60, CLOSE = 19 * 60 + 30, CLOSED_DAY = 3; // mercredi
    const open = day !== CLOSED_DAY && minutes >= OPEN && minutes < CLOSE;
    let detail;
    if (open) detail = 'Ferme à 19h30';
    else if (day !== CLOSED_DAY && minutes < OPEN) detail = 'Ouvre à 7h00';
    else {
      const next = (day + 1) % 7 === CLOSED_DAY ? 'jeudi' : 'demain';
      detail = day === CLOSED_DAY && minutes < OPEN ? 'Réouverture jeudi à 7h00' : `Réouverture ${next} à 7h00`;
    }
    $$('[data-status]').forEach(el => {
      el.classList.toggle('is-closed', !open);
      el.querySelector('b').textContent = open ? 'Ouvert' : 'Fermé';
      const small = el.querySelector('small');
      if (small) small.textContent = '— ' + detail;
    });
    $$('#hours li').forEach(li => li.classList.toggle('is-today', +li.dataset.day === day));
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- Découpage du texte ---------- */
  $$('[data-lines]').forEach(el => {
    const target = el.querySelector('a') || el;
    const parts = target.innerHTML.split(/<br\s*\/?>/i);
    target.innerHTML = parts.map(p => `<span class="line"><span>${p.trim()}</span></span>`).join('');
  });
  $$('[data-words]').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(' '));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- Menu mobile ---------- */
  const burger = $('#burger');
  const menu = $('#menu');
  let menuOpen = false;
  let lenis = null;

  function setMenu(open) {
    menuOpen = open;
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (lenis) open ? lenis.stop() : lenis.start();
    if (hasGsap) {
      gsap.killTweensOf(menu);
      if (open) {
        gsap.set(menu, { visibility: 'visible' });
        gsap.to(menu, { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'expo.inOut' });
        gsap.fromTo($$('.menu__links a', menu), { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .9, ease: 'expo.out', stagger: .06, delay: .35 });
        gsap.fromTo('.menu__foot', { opacity: 0 }, { opacity: 1, duration: .8, delay: .7 });
      } else {
        gsap.to(menu, { clipPath: 'inset(0% 0% 100% 0%)', duration: .8, ease: 'expo.inOut', onComplete: () => gsap.set(menu, { visibility: 'hidden' }) });
      }
    } else {
      menu.style.visibility = open ? 'visible' : 'hidden';
      menu.style.clipPath = open ? 'inset(0 0 0 0)' : 'inset(0 0 100% 0)';
    }
  }
  burger.addEventListener('click', () => setMenu(!menuOpen));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  /* ---------- Liens d'ancre ---------- */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? document.body : $(id);
      if (!target) return;
      e.preventDefault();
      if (menuOpen) setMenu(false);
      if (lenis) lenis.scrollTo(target, { offset: id === '#top' ? 0 : -10, duration: 1.6 });
      else target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---------- Sans GSAP : on affiche tout et on s'arrête là ---------- */
  if (!hasGsap) {
    const loader = $('#loader');
    if (loader) loader.remove();
    root.classList.remove('js');
    startHeroSlides();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Défilement fluide ---------- */
  if (!reduced && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- États initiaux (cachés sous le préchargement) ---------- */
  const heroLines = $$('.hero__title .line > span');
  const heroFades = $$('[data-hero-fade]');
  if (!reduced) {
    gsap.set(heroLines, { yPercent: 115, rotate: 3 });
    gsap.set('.hero__logo-in', { yPercent: 110 });
    gsap.set(heroFades, { opacity: 0, y: 20 });
    gsap.set('.hero__media', { scale: 1.15 });
  }

  /* ---------- Préchargement ---------- */
  let firstVisit = true;
  try { firstVisit = !sessionStorage.getItem('herisson-visited'); sessionStorage.setItem('herisson-visited', '1'); } catch (e) { /* stockage indisponible */ }

  const loader = $('#loader');
  const loaderCount = $('#loaderCount');
  const state = { p: 0 };
  if (lenis) lenis.stop();

  const pageLoaded = new Promise(res => {
    if (document.readyState === 'complete') res();
    else window.addEventListener('load', res, { once: true });
    setTimeout(res, 4500);
  });

  const setP = () => {
    loader.style.setProperty('--p', state.p);
    loaderCount.textContent = Math.round(state.p * 100);
  };

  const quick = reduced || !firstVisit;
  gsap.to(state, {
    p: .82, duration: quick ? .5 : 1.8, ease: 'power2.inOut', onUpdate: setP,
    onComplete: () => pageLoaded.then(() => {
      gsap.to(state, { p: 1, duration: quick ? .25 : .5, ease: 'power2.out', onUpdate: setP, onComplete: exitLoader });
    })
  });
  gsap.from('.loader__brand', { yPercent: 40, opacity: 0, duration: 1, ease: 'expo.out' });

  function exitLoader() {
    const tl = gsap.timeline({
      onComplete: () => {
        loader.remove();
        if (lenis) lenis.start();
        ScrollTrigger.refresh();
        requestScroll();
      }
    });
    tl.to('.loader__inner', { yPercent: -30, opacity: 0, duration: .6, ease: 'power3.in' })
      .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=.15')
      .add(heroIntro(), '-=.55');
  }

  function heroIntro() {
    startHeroSlides();
    const tl = gsap.timeline();
    if (reduced) return tl;
    tl.to('.hero__media', { scale: 1, duration: 2.2, ease: 'expo.out' }, 0)
      .to('.hero__logo-in', { yPercent: 0, duration: 1.4, ease: 'expo.out' }, .1)
      .to(heroLines, { yPercent: 0, rotate: 0, duration: 1.3, ease: 'expo.out', stagger: .1 }, .3)
      .to(heroFades, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: .06 }, .7)
      .from('.nav__logo, .nav__links a, .nav__right > *', { y: -40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .05, clearProps: 'transform,opacity' }, .6);
    return tl;
  }

  /* ---------- Diaporama du hero ---------- */
  function startHeroSlides() {
    const slides = $$('.hero__slide');
    if (slides.length < 2 || startHeroSlides.started) return;
    startHeroSlides.started = true;
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      slides[i].classList.remove('is-active');
      i = (i + 1) % slides.length;
      slides[i].classList.add('is-active');
    }, 5200);
  }

  /* ---------- Parallaxe souris sur le hero ---------- */
  if (finePointer && !reduced) {
    const hero = $('#hero');
    const center = $('.hero__center');
    const media = $('.hero__media');
    const cx = gsap.quickTo(center, 'x', { duration: 1.2, ease: 'power3' });
    const cy = gsap.quickTo(center, 'y', { duration: 1.2, ease: 'power3' });
    const mx = gsap.quickTo(media, 'x', { duration: 1.6, ease: 'power3' });
    const my = gsap.quickTo(media, 'y', { duration: 1.6, ease: 'power3' });
    hero.addEventListener('mousemove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      cx(nx * -14); cy(ny * -10); mx(nx * 26); my(ny * 18);
    });
  }

  /* ---------- Hero : sortie au défilement ---------- */
  if (!reduced) {
    gsap.to('.hero__center', {
      yPercent: -18, opacity: .2, ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
    });
    gsap.to('.hero__veil', {
      opacity: 1.0, backgroundColor: 'rgba(36,25,18,.5)', ease: 'none',
      scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
    });
  }

  /* ---------- Bandeau défilant (réagit à la vitesse) ---------- */
  const track = $('.marquee__track');
  if (track && !reduced) {
    const loop = gsap.to(track, { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
    let dir = 1;
    ScrollTrigger.create({
      trigger: '.marquee', start: 'top bottom', end: 'bottom top',
      onUpdate: self => {
        const v = self.getVelocity();
        if (Math.abs(v) > 10) dir = v > 0 ? 1 : -1;
        const boost = gsap.utils.clamp(1, 6, 1 + Math.abs(v) / 400);
        gsap.to(loop, { timeScale: boost * dir, duration: .25, overwrite: true });
        gsap.to(loop, { timeScale: dir, duration: 1.2, delay: .25, ease: 'power2.out' });
      }
    });
  }

  /* ---------- Révélations ---------- */
  if (!reduced) {
    // Titres ligne par ligne
    $$('[data-lines]').forEach(el => {
      if (el.closest('.creations__head') && window.innerWidth >= 900) return; // gérés par la section épinglée
      gsap.from($$('.line > span', el), {
        yPercent: 115, rotate: 2.5, duration: 1.3, ease: 'expo.out', stagger: .09,
        scrollTrigger: { trigger: el, start: 'top 86%' }
      });
    });

    // Éléments simples
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%',
      onEnter: els => gsap.fromTo(els, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: .08, overwrite: true }),
    });
    gsap.set('[data-reveal]', { opacity: 0, y: 36 });

    // Manifeste : mot par mot au défilement
    $$('[data-words]').forEach(el => {
      gsap.fromTo($$('.w', el), { opacity: .12 }, {
        opacity: 1, ease: 'none', stagger: .05,
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: .6 }
      });
    });

    // Images : rideau + zoom
    $$('.img-reveal').forEach(fig => {
      const img = fig.querySelector('img, iframe');
      const tl = gsap.timeline({ scrollTrigger: { trigger: fig, start: 'top 85%' } });
      tl.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut' });
      if (img && img.tagName === 'IMG') tl.from(img, { scale: 1.35, duration: 1.8, ease: 'expo.out' }, '-=1');
    });

    // Parallaxe des images
    $$('[data-parallax]').forEach(img => {
      gsap.fromTo(img, { yPercent: -9 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // Raisons : légère rotation
    gsap.from('.reason__icon, .swatches', {
      rotate: -12, scale: .7, opacity: 0, duration: 1.2, ease: 'back.out(2)', stagger: .12,
      scrollTrigger: { trigger: '.reasons', start: 'top 80%' }
    });

    // Instagram : cascade
    gsap.from('.insta__item', {
      clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', stagger: { each: .08, from: 'start' },
      scrollTrigger: { trigger: '.insta__grid', start: 'top 85%' }
    });
    gsap.to('.insta__item:nth-child(2n)', {
      y: -30, ease: 'none',
      scrollTrigger: { trigger: '.insta__grid', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    // Noël : parallaxe du fond
    gsap.fromTo('.noel__bg', { yPercent: -8 }, {
      yPercent: 8, ease: 'none',
      scrollTrigger: { trigger: '.noel', start: 'top bottom', end: 'bottom top', scrub: true }
    });

    // Pied de page : logo géant
    gsap.from('.footer__logo img', {
      yPercent: 35, scale: .85, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.footer__logo', start: 'top bottom', end: 'bottom bottom', scrub: true }
    });

    // Avis : note qui monte de 0 à 4,8
    const score = $('[data-score]');
    if (score) {
      const o = { v: 0 };
      ScrollTrigger.create({
        trigger: score, start: 'top 90%', once: true,
        onEnter: () => gsap.to(o, { v: 4.8, duration: 1.8, ease: 'power3.out', onUpdate: () => { score.textContent = o.v.toFixed(1).replace('.', ','); } })
      });
      gsap.from('.stars--lg', { clipPath: 'inset(0 100% 0 0)', duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: score, start: 'top 90%' } });
    }
  } else {
    gsap.set('[data-reveal]', { opacity: 1, y: 0 });
  }

  /* ---------- Compteurs ---------- */
  $$('.stat [data-count]').forEach(el => {
    const end = +el.dataset.count;
    const start = end > 1000 ? end - 40 : 0;
    const obj = { v: start };
    el.textContent = reduced ? end : start;
    if (reduced) return;
    ScrollTrigger.create({
      trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(obj, { v: end, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(obj.v); } })
    });
  });

  /* ---------- Savoir-faire : étapes ---------- */
  const steps = $$('.step');
  const panels = $$('.steps__panel');
  const dots = $$('.steps__dots i');
  let currentStep = 0;
  function setStep(i) {
    if (i === currentStep) return;
    panels.forEach((p, k) => {
      p.classList.toggle('was-active', k === currentStep);
      p.classList.toggle('is-active', k === i);
    });
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    dots.forEach((d, k) => d.classList.toggle('is-active', k <= i));
    currentStep = i;
  }
  steps.forEach((step, i) => {
    ScrollTrigger.create({
      trigger: step,
      start: () => (window.innerWidth <= 860 ? 'bottom 100%' : 'top 55%'),
      end: () => (window.innerWidth <= 860 ? 'bottom 30%' : 'bottom 55%'),
      invalidateOnRefresh: true,
      onEnter: () => setStep(i),
      onEnterBack: () => setStep(i)
    });
  });

  /* ---------- Nos créations : défilement horizontal ---------- */
  const mm = gsap.matchMedia();
  const trackEl = $('#track');
  const trackBar = $('#trackBar');
  mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
    const distance = () => trackEl.scrollWidth - window.innerWidth;
    const tween = gsap.to(trackEl, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: '.creations', start: 'top top', end: () => '+=' + distance(),
        pin: '.creations__pin', scrub: .8, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: self => gsap.set(trackBar, { scaleX: self.progress })
      }
    });
    // Titre de la section
    gsap.from('.creations__head .line > span', {
      yPercent: 115, rotate: 2.5, duration: 1.3, ease: 'expo.out', stagger: .09,
      scrollTrigger: { trigger: '.creations', start: 'top 70%' }
    });
    // Cartes : légère montée pendant le défilement horizontal
    $$('.card').forEach(card => {
      gsap.from(card, {
        y: 80, opacity: 0, rotate: 2, ease: 'power2.out',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 65%', scrub: true }
      });
      const img = card.querySelector('.card__img img');
      if (img) gsap.fromTo(img, { xPercent: -6, scale: 1.12 }, {
        xPercent: 6, scale: 1.12, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
      });
    });
    return () => gsap.set(trackEl, { clearProps: 'x' });
  });
  mm.add('(max-width: 899px)', () => {
    const onScroll = () => {
      const max = trackEl.scrollWidth - trackEl.clientWidth;
      gsap.set(trackBar, { scaleX: max > 0 ? trackEl.scrollLeft / max : 0 });
    };
    trackEl.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => trackEl.removeEventListener('scroll', onScroll);
  });

  /* ---------- Rayons : image flottante ---------- */
  const floatBox = $('.float-img');
  if (floatBox && finePointer) {
    const floatImg = floatBox.querySelector('img');
    const fx = gsap.quickTo(floatBox, 'x', { duration: .7, ease: 'power3' });
    const fy = gsap.quickTo(floatBox, 'y', { duration: .7, ease: 'power3' });
    let lastX = 0;
    window.addEventListener('mousemove', e => {
      fx(e.clientX - 140); fy(e.clientY - 175);
      const dx = e.clientX - lastX; lastX = e.clientX;
      gsap.to(floatBox, { rotate: gsap.utils.clamp(-10, 10, dx * .6), duration: .6, ease: 'power3' });
    });
    $$('.rayon').forEach(r => {
      r.addEventListener('mouseenter', () => {
        if (!floatImg.src.endsWith(r.dataset.img)) {
          floatImg.src = r.dataset.img;
          gsap.fromTo(floatImg, { scale: 1.3 }, { scale: 1, duration: .8, ease: 'expo.out' });
        }
        gsap.to(floatBox, { opacity: 1, scale: 1, duration: .6, ease: 'expo.out' });
      });
    });
    $('.rayons__list').addEventListener('mouseleave', () => gsap.to(floatBox, { opacity: 0, scale: .6, duration: .5, ease: 'expo.out' }));
  }
  if (!reduced) {
    gsap.from('.rayon', {
      opacity: 0, y: 40, duration: 1, ease: 'power3.out', stagger: .08,
      scrollTrigger: { trigger: '.rayons__list', start: 'top 85%' }
    });
  }

  /* ---------- Noël : particules dorées ---------- */
  const canvas = $('.noel__snow');
  if (canvas && !reduced) {
    const ctx = canvas.getContext('2d');
    let w, h, flakes = [], running = false, raf;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(110, w * h / 9000));
      flakes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 2.2 + .4,
        s: Math.random() * .5 + .2, d: Math.random() * Math.PI * 2, a: Math.random() * .6 + .25,
        warm: Math.random() < .45
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s; f.d += .01; f.x += Math.sin(f.d) * .3;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.warm ? `rgba(227,196,140,${f.a})` : `rgba(246,241,231,${f.a})`;
        ctx.fill();
      }
      if (running) raf = requestAnimationFrame(draw);
    };
    resize();
    window.addEventListener('resize', resize);
    new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting;
      if (running) { cancelAnimationFrame(raf); draw(); }
    }).observe(canvas);
  }

  /* ---------- Navigation ---------- */
  const nav = $('#nav');
  const progress = $('.progress span');
  let lastY = 0, ticking = false;
  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    if (!menuOpen) nav.classList.toggle('is-hidden', y > lastY && y > 300);
    lastY = y;
    const probe = document.elementsFromPoint(innerWidth / 2, 30).find(el => !nav.contains(el));
    nav.classList.toggle('on-dark', !!(probe && probe.closest('.is-dark')));
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    ticking = false;
  }
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  if (lenis) lenis.on('scroll', requestScroll);
  window.addEventListener('scroll', requestScroll, { passive: true });
  onScroll();

  /* ---------- Curseur personnalisé ---------- */
  const cursor = $('.cursor');
  if (cursor && finePointer && !reduced) {
    const dot = $('.cursor__dot', cursor), ring = $('.cursor__ring', cursor), label = $('.cursor__label', cursor);
    const dx = gsap.quickTo(dot, 'x', { duration: .12, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: .12, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: .5, ease: 'power3' });
    const ry = gsap.quickTo(ring, 'y', { duration: .5, ease: 'power3' });
    window.addEventListener('mousemove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('mouseover', e => {
      const view = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, .rayon');
      cursor.classList.toggle('is-view', !!view);
      cursor.classList.toggle('is-link', !view && !!link);
      if (view) label.textContent = view.dataset.cursor;
    });
    document.addEventListener('mouseleave', () => gsap.to(cursor, { opacity: 0, duration: .3 }));
    document.addEventListener('mouseenter', () => gsap.to(cursor, { opacity: 1, duration: .3 }));
  }

  /* ---------- Boutons magnétiques ---------- */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach(btn => {
      const xTo = gsap.quickTo(btn, 'x', { duration: .6, ease: 'elastic.out(1, .4)' });
      const yTo = gsap.quickTo(btn, 'y', { duration: .6, ease: 'elastic.out(1, .4)' });
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * .3);
        yTo((e.clientY - r.top - r.height / 2) * .4);
      });
      btn.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Rafraîchissement après chargement des polices ---------- */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
