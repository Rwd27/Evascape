/* Ewascape site behaviour. Every page works without this file; it adds motion and the form. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = !calm && window.gsap && window.ScrollTrigger;
  const hover = matchMedia('(hover:hover) and (min-width:900px)').matches;
  const WA = '918113920104';
  const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  root.classList.add(motion ? 'run' : 'still');
  /* The garden gallery moves with the page on computers. On phones and tablets it is a plain finger swipe. */
  const DESK = '(min-width:901px) and (hover:hover)';
  if (motion) { root.classList.add('swipe'); gsap.matchMedia().add(DESK + ' and (min-height:480px)', () => { root.classList.remove('swipe'); return () => root.classList.add('swipe'); }); }

  /* smooth scroll */
  let lenis = null;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if (window.Lenis && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      // wheelMultiplier is the scroll speed: 1 is normal, .8 is 80%. lerp is the glide: higher is more direct. Phones keep their own touch scrolling.
      lenis = new Lenis({ lerp: .14, wheelMultiplier: .8, anchors: { offset: -80 } });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    }
  }

  /* header, menu, WhatsApp button. The header stays on screen everywhere except over the rain story. */
  const head = $('.head'), wa = $('.wa'), mbtn = $('.mbtn'), menu = $('.menu'), rainBox = $('.rain'), darks = $$('.hero,.dark,.call'), photos = $$('main .win');
  const covers = el => { const r = el.getBoundingClientRect(); return r.top <= 44 && r.bottom > 44; };
  const onScroll = () => {
    if (!root.classList.contains('menu-open')) { head.classList.toggle('over', darks.some(covers) || photos.some(p => p.offsetWidth > innerWidth * .6 && covers(p))); head.classList.toggle('up', !!rainBox && covers(rainBox)); }
    head.classList.toggle('solid', scrollY > 24);
    wa.classList.toggle('on', scrollY > innerHeight * .8);
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  const setMenu = open => {
    root.classList.toggle('menu-open', open); mbtn.setAttribute('aria-expanded', open); $('span', mbtn).textContent = open ? 'Close' : 'Menu';
    menu.inert = !open; $('main').inert = open; document.body.style.overflow = open ? 'hidden' : '';
    if (open) { head.classList.remove('up'); head.classList.add('over'); if (motion) gsap.from('.menu nav a', { yPercent: 60, opacity: 0, stagger: .07, duration: .8, delay: .2, ease: 'power3.out', clearProps: 'all' }); }
    else onScroll();
  };
  menu.inert = true;
  mbtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); mbtn.focus(); } });
  matchMedia('(min-width:901px)').addEventListener('change', e => e.matches && setMenu(false));

  /* split headings into words that rise */
  const split = el => { if (el._w) return el._w; const out = [];
    const walk = n => { [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (/^\s+$/.test(t)) return f.append(' '); const o = document.createElement('span'), i = document.createElement('span'); o.className = 'w'; i.textContent = t; o.append(i); f.append(o); out.push(i); }); c.replaceWith(f); }
      else if (c.nodeType === 1 && !c.classList.contains('pic') && c.tagName !== 'BR') walk(c); }); };
    walk(el); return el._w = out; };

  /* ---------- hero water ---------- */
  function water(canvas, img, maskUrl) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
    const N = 14;
    const vs = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const fs = `precision highp float;varying vec2 v;uniform sampler2D t,m;uniform vec4 c;uniform float T;uniform vec3 d[${N}];
    void main(){vec2 u=vec2(v.x,1.-v.y)*c.xy+c.zw;float k=texture2D(m,u).r;vec2 o=vec2(0.);float h=0.;
      if(k>.02){
        vec2 q=u*vec2(1.5,2.6);
        o+=vec2(sin(q.y*70.+T*1.3+sin(q.x*21.+T*.7)*1.4),cos(q.x*48.-T*1.05+sin(q.y*30.)*1.2))*.0011;
        h+=sin(q.y*58.+q.x*17.+T*1.2)*sin(q.x*39.-T*.8)*.05;
        for(int i=0;i<${N};i++){float a=T-d[i].z;if(a<0.||a>4.)continue;vec2 e=(u-d[i].xy)*vec2(1.5,2.6);float r=length(e)+1e-4,w=r-a*.17;
          float s=sin(w*190.)*exp(-w*w*900.)*exp(-a*1.25)*smoothstep(0.,.12,a);o+=e/r*s*.0075;h+=s*.55;}
        o*=k*texture2D(m,u+o).r;}
      vec3 col=texture2D(t,u+o).rgb;col+=h*k*vec3(.42,.5,.52);
      gl_FragColor=vec4(col,1.);}`;
    const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); } catch (e) { return null; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n), uc = U('c'), uT = U('T'), ud = U('d'); gl.uniform1i(U('t'), 0); gl.uniform1i(U('m'), 1);
    const tex = (unit, im) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); };
    const drops = new Float32Array(N * 3).fill(-99); let di = 0, crop = [1, 1, 0, 0], on = false, raf = 0, t0 = performance.now(), nextRain = .4, lastP = 0;
    const now = () => (performance.now() - t0) / 1000;
    const drop = (x, y) => { drops.set([x, y, now()], di * 3); di = (di + 1) % N; };
    const size = () => { const r = canvas.parentElement.getBoundingClientRect(), w = canvas.offsetWidth, h = canvas.offsetHeight, k = Math.min(devicePixelRatio, 1.5); const cw = Math.round(w * k), ch = Math.round(h * k); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; } gl.viewport(0, 0, canvas.width, canvas.height);
      const ia = 1.5, ca = w / h, [px, py] = getComputedStyle(canvas).objectPosition.split(' ').map(s => parseFloat(s) / 100); const sx = Math.min(1, ca / ia), sy = Math.min(1, ia / ca); crop = [sx, sy, (1 - sx) * px, (1 - sy) * py]; };
    const frame = () => { raf = on ? requestAnimationFrame(frame) : 0; const T = now();
      if (T > nextRain) { nextRain = T + .25 + Math.random() * .7; drop(crop[2] + Math.random() * crop[0], .66 + Math.random() * .34); }
      gl.uniform4fv(uc, crop); gl.uniform1f(uT, T); gl.uniform3fv(ud, drops); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!canvas.classList.contains('on')) canvas.classList.add('on'); };
    const mask = new Image(); mask.onload = async () => { try { await img.decode(); tex(0, img); tex(1, mask); } catch (e) { return; } size(); addEventListener('resize', size);
      new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) frame(); }).observe(canvas); };
    mask.src = maskUrl;
    const hero = canvas.closest('.hero');
    hero.addEventListener('pointermove', e => { const T = performance.now(); if (T - lastP < 75) return; lastP = T; const r = canvas.getBoundingClientRect(); drop(crop[2] + (e.clientX - r.left) / r.width * crop[0], crop[3] + (e.clientY - r.top) / r.height * crop[1]); }, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { on = false; canvas.classList.remove('on'); });
    return true;
  }
  const hc = $('.hero canvas'); if (hc && !calm) water(hc, $('.hero .scene img'), 'img/pond-mask.png');

  /* on the other pages, fetch the home picture quietly so it is ready before anyone goes there */
  if (!$('.hero')) addEventListener('load', () => setTimeout(() => { const i = new Image(); i.sizes = 'max(100vw, 150vh)'; i.srcset = 'img/pond-960.webp 960w, img/pond-1600.webp 1600w, img/pond-2400.webp 2400w'; }, 800));

  /* opening sequence, once per visit */
  const heroIn = (d = 0) => { if (!motion || !$('.hero')) return;
    gsap.from(split($('.hero h1')), { yPercent: 115, duration: 1.2, stagger: .11, ease: 'power4.out', delay: d });
    gsap.from('.hero .lead,.hero .act,.hero .hint', { opacity: 0, y: 24, duration: 1, stagger: .12, delay: d + .45, ease: 'power3.out', clearProps: 'transform' });
    gsap.fromTo('.hero .scene', { scale: 1.22 }, { scale: 1, duration: 2.2, delay: Math.max(0, d - .3), ease: 'power3.out' }); };
  if (root.classList.contains('has-intro')) {
    if (!motion) root.classList.remove('has-intro');
    else {
      const it = $('.intro'), st = $('.intro .stage'), S = st.offsetWidth, gap = S * .93, P = $$('.intro .g path');
      P.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
      const R = Math.hypot(innerWidth, innerHeight) / 2 + 20, r0 = S * 20.55 / 44; if (lenis) lenis.stop();
      const done = () => { root.classList.remove('has-intro'); if (lenis) lenis.start(); try { sessionStorage.setItem('ew-intro', '1'); } catch (e) {} };
      const tl = gsap.timeline({ onComplete: done });
      tl.set('.intro .g-e', { x: -gap }).set('.intro .g-a', { x: gap }).set('.intro .full', { opacity: 0 }).set('.intro b', { opacity: 0 })
        .to(P, { strokeDashoffset: 0, duration: 1, stagger: .16, ease: 'power2.inOut' })
        .to('.intro b', { opacity: 1, duration: .4, stagger: .16 }, .35)
        .to('.intro b', { opacity: 0, duration: .3 }, 1.75)
        .to('.intro .g', { x: 0, duration: .85, ease: 'power3.inOut' }, 1.8)
        .to('.intro .full', { opacity: 1, duration: .25 }, 2.5).to('.intro .g', { opacity: 0, duration: .25 }, 2.55)
        .set(it, { '--r': r0 - 5 + 'px' }, 2.85)
        .to(it, { '--r': R + 'px', duration: 1.25, ease: 'power3.inOut' }, 2.95).to(st, { scale: R / r0, duration: 1.25, ease: 'power3.inOut' }, 2.95).to('.intro .full', { opacity: 0, duration: .5 }, 3.45);
      ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, () => tl.timeScale(3.5), { once: true, passive: true }));
      heroIn(3.35);
    }
  } // coming back to the home page: the hero is simply there, so nothing jumps after it has been seen

  /* ---------- scroll choreography ---------- */
  if (motion) {
    // what is already on screen when a page opens stays still; only things further down animate in
    const below = el => el.getBoundingClientRect().top + scrollY > innerHeight * .86;
    $$('[data-rise]').filter(below).forEach(el => gsap.from(split(el), { yPercent: 115, duration: 1.1, stagger: .045, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 86%' } }));
    $$('[data-fade]').filter(below).forEach(el => gsap.from(el, { opacity: 0, y: 28, duration: 1, ease: 'power3.out', clearProps: 'transform', scrollTrigger: { trigger: el, start: 'top 90%' } }));
    const from = { up: 'inset(100% 0% 0% 0%)', left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)', lens: 'circle(0% at 50% 50%)' };
    $$('[data-win]').filter(below).forEach(el => { const k = el.dataset.win || 'up', im = $('img', el);
      gsap.fromTo(el, { clipPath: from[k] }, { clipPath: k === 'lens' ? 'circle(75% at 50% 50%)' : 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 84%' } });
      if (im) gsap.from(im, { scale: 1.3, duration: 1.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 84%' } }); });
    $$('.par img').forEach(im => gsap.fromTo(im, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: im.parentElement, scrub: true } }));
    $$('.glyph path').forEach(p => { const L = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: p.closest('svg'), start: 'top 82%' } }); });
    if ($('.hero')) gsap.to('.hero .scene', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    if ($('.giant')) gsap.from('.giant path', { yPercent: 110, stagger: .06, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: '.giant', start: 'top 98%' } });
  }

  /* rain that thins out into drought, then returns */
  const rain = $('.rain');
  if (rain && motion) {
    const cv = $('canvas', rain), cx = cv.getContext('2d'), S = { wet: 1 }; let W, H, D = [], live = false, id = 0;
    const size = () => { const k = Math.min(devicePixelRatio, 1.5); if (W === cv.offsetWidth && H === cv.offsetHeight) return; W = cv.offsetWidth; H = cv.offsetHeight; cv.width = W * k; cv.height = H * k; cx.setTransform(k, 0, 0, k, 0, 0); D = Array.from({ length: Math.round(W * .2) + 60 }, () => ({ x: Math.random() * W * 1.1, y: Math.random() * H, z: .35 + Math.random() * .65, q: Math.random() })); };
    const draw = () => { id = live ? requestAnimationFrame(draw) : 0; cx.clearRect(0, 0, W, H); cx.lineWidth = 1; cx.strokeStyle = '#b9d3dc';
      for (const d of D) { d.y += 21 * d.z; d.x -= 2.2 * d.z; if (d.y > H) { d.y = -40; d.x = Math.random() * W * 1.1; } if (d.q > S.wet) continue; cx.globalAlpha = .13 + d.z * .32; cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.x + 5 * d.z, d.y - 46 * d.z); cx.stroke(); } };
    size(); addEventListener('resize', size);
    new IntersectionObserver(([e]) => { live = e.isIntersecting; if (live && !id) draw(); }).observe(rain);
    const two = split($('.two p', rain)), three = split($('.three p', rain));
    gsap.set('.rain .two,.rain .three', { autoAlpha: 0 });
    gsap.timeline({ scrollTrigger: { trigger: rain, start: 'top top', end: 'bottom bottom', scrub: .6 }, defaults: { ease: 'none' } })
      .fromTo('.rain .one img', { scale: 1.14 }, { scale: 1, duration: 2.6 }, 0)
      .to('.rain .one .t', { opacity: 0, y: -70, duration: .8 }, 1.3).to(S, { wet: 0, duration: 1.5 }, .9)
      .to('.rain .two', { autoAlpha: 1, duration: 1 }, 1.6).fromTo('.rain .two img', { scale: 1.16 }, { scale: 1, duration: 3.6 }, 1.6)
      .from(two, { yPercent: 115, stagger: .1, duration: .6, ease: 'power2.out' }, 2.4)
      .to('.rain .two .t', { opacity: 0, y: -70, duration: .7 }, 4)
      .to('.rain .three', { autoAlpha: 1, duration: 1 }, 4.3).fromTo('.rain .three img', { scale: 1.16 }, { scale: 1, duration: 2.6 }, 4.3).to(S, { wet: .3, duration: 1 }, 4.6)
      .from(three, { yPercent: 115, stagger: .06, duration: .6, ease: 'power2.out' }, 5).from('.rain .three .line', { opacity: 0, duration: .4 }, 5.8).to({}, { duration: .9 });
  }

  /* earth, water, air: each picture rises over the last */
  const elems = $('.elems');
  if (elems && motion) {
    const [e1, e2, e3] = $$('.elp', elems), shut = 'inset(100% 0% 0% 0%)', open = 'inset(0% 0% 0% 0%)';
    const tl = gsap.timeline({ scrollTrigger: { trigger: elems, start: 'top top', end: 'bottom bottom', scrub: .5 }, defaults: { ease: 'none' } });
    tl.fromTo($('img', e1), { scale: 1.12 }, { scale: 1, duration: 1.6 }, 0)
      .fromTo(e2, { clipPath: shut }, { clipPath: open, duration: 1 }, .6).fromTo($('img', e2), { scale: 1.16 }, { scale: 1, duration: 2 }, .6)
      .fromTo(e3, { clipPath: shut }, { clipPath: open, duration: 1 }, 2.2).fromTo($('img', e3), { scale: 1.16 }, { scale: 1, duration: 1.6 }, 2.2).to({}, { duration: .6 }, 3.2);
    [e1, e2, e3].forEach((el, i) => el.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; const st = tl.scrollTrigger, y = st.start + (st.end - st.start) * [0, .47, 1][i]; lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }));
  }

  /* garden backdrop follows the project in view */
  const bgs = $$('.reel .bg img');
  const backdrop = p => { const lis = $$('.track li'), x = innerWidth * (.25 + .5 * p); let k = 0, d = 1e9; lis.forEach((li, i) => { const r = li.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - x); if (q < d) { d = q; k = i; } }); bgs.forEach((m, i) => { m.loading = 'eager'; m.classList.toggle('on', i === k); }); };
  if (bgs.length) $('.track').addEventListener('scroll', e => { if (root.classList.contains('swipe')) return; const t = e.currentTarget; backdrop(t.scrollLeft / Math.max(1, t.scrollWidth - t.clientWidth)); }, { passive: true });

  /* work reel: on a computer, scrolling the page moves it sideways. On phones and tablets it is a plain finger swipe. Arrows work on both. */
  const reel = $('.reel');
  if (reel) {
    const tr = $('.track', reel), lis = $$('li', tr); let step = d => tr.scrollBy({ left: d * lis[0].offsetWidth, behavior: calm ? 'auto' : 'smooth' });
    $('.pv', reel).addEventListener('click', () => step(-1)); $('.nx', reel).addEventListener('click', () => step(1));
    if (motion) gsap.matchMedia().add(DESK + ' and (min-height:480px)', () => {
      const native = step; reel.classList.add('pinned'); tr.scrollLeft = 0;
      const dist = () => Math.max(1, tr.scrollWidth - innerWidth), pad = () => lis[0].offsetLeft;
      const tw = gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: reel, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .5, invalidateOnRefresh: true, onUpdate: t => backdrop(t.progress) } });
      const to = (li, fast) => { const st = tw.scrollTrigger, y = st.start + Math.min(dist(), Math.max(0, li.offsetLeft - pad())); if (lenis) lenis.scrollTo(y, fast ? { immediate: true } : { duration: .9 }); else scrollTo({ top: y, behavior: fast ? 'auto' : 'smooth' }); };
      step = d => { const x = tw.scrollTrigger.progress * dist() + pad(), tol = 24; const t = d > 0 ? lis.find(l => l.offsetLeft > x + tol) : [...lis].reverse().find(l => l.offsetLeft < x - tol); to(t || lis[d > 0 ? lis.length - 1 : 0]); };
      const foc = e => { const li = e.target.closest('li'); if (li && e.target.matches(':focus-visible')) to(li, true); };
      tr.addEventListener('focusin', foc);
      return () => { step = native; reel.classList.remove('pinned'); tr.removeEventListener('focusin', foc); };
    });
  }

  /* service index: picture follows the pointer */
  const fl = $('.float');
  if (fl && hover && motion) { const im = $$('img', fl), xt = gsap.quickTo(fl, 'x', { duration: .7, ease: 'power3' }), yt = gsap.quickTo(fl, 'y', { duration: .7, ease: 'power3' });
    $('.svc').addEventListener('pointermove', e => { xt(Math.min(e.clientX + 30, innerWidth - fl.offsetWidth - 20)); yt(e.clientY - fl.offsetHeight / 2); });
    $$('.svc li').forEach((li, i) => li.addEventListener('pointerenter', () => { im.forEach((m, j) => m.classList.toggle('on', i === j)); fl.classList.add('on'); }));
    $('.svc').addEventListener('pointerleave', () => fl.classList.remove('on')); addEventListener('scroll', () => { if (!$('.svc:hover')) fl.classList.remove('on'); }, { passive: true }); }

  /* magnetic pull on the main call only */
  if (hover && motion) $$('[data-pull]').forEach(b => { b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .22, y: (e.clientY - r.top - r.height / 2) * .3, duration: .5 }); }); b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.45)' })); });

  /* drawing to garden */
  const cmp = $('.cmp');
  if (cmp) { const r = $('input', cmp), set = v => cmp.style.setProperty('--x', v + '%'); let touched = false; r.addEventListener('input', () => { touched = true; set(r.value); });
    if (motion) { const o = { v: 100 }; set(100); $$('.plan [data-d]', cmp).forEach(p => { const L = p.getTotalLength(); gsap.fromTo(p, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', scrollTrigger: { trigger: cmp, start: 'top 70%' } }); });
      gsap.to(o, { v: 46, duration: 1.8, delay: 1.7, ease: 'power3.inOut', onUpdate() { if (!touched) { set(o.v); r.value = o.v; } }, scrollTrigger: { trigger: cmp, start: 'top 70%' } }); } }

  /* projects: filter and viewer */
  const wall = $('.wall');
  if (wall) {
    const items = $$('li', wall), btns = $$('.filt button'), view = $('.view'), pics = $('.pics', view), cur = $('.cur'); let at = 0;
    btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', x === b)); const k = b.dataset.k; items.forEach(li => li.hidden = k !== 'all' && !li.dataset.k.includes(k)); wall.classList.toggle('some', k !== 'all'); $('.count').textContent = items.filter(l => !l.hidden).length + ' gardens shown';
      if (motion) { ScrollTrigger.refresh(); gsap.fromTo(items.filter(l => !l.hidden), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, stagger: .05, clearProps: 'all' }); } }));
    const shown = () => items.filter(l => !l.hidden);
    const show = li => { at = shown().indexOf(li); const name = $('b', li).textContent; $('h2', view).textContent = name; $('.d', view).textContent = $('.cap span', li).textContent; $('.cr', view).textContent = li.dataset.credit || '';
      pics.replaceChildren(...li.dataset.pics.split(',').map((s, i) => { const f = document.createElement('figure'), m = new Image(); m.src = 'img/' + s + '.webp'; m.alt = i ? name + ', another view' : $('img', li).alt; f.append(m); return f; })); pics.scrollLeft = 0;
      const many = li.dataset.pics.includes(','); $('.pg', view).hidden = !many; $('.ask', view).href = waLink(`Hello Ewascape, I saw "${name}" on your website and would like to discuss something similar.`); };
    items.forEach(li => $('button', li).addEventListener('click', () => { show(li); view.showModal(); root.classList.add('view-open'); lenis && lenis.stop(); document.body.style.overflow = 'hidden'; cur && cur.classList.remove('on'); }));
    const go = n => { const s = shown(); show(s[(at + n + s.length) % s.length]); if (motion) gsap.from('.view .pics img', { scale: 1.12, opacity: 0, duration: .9, ease: 'power3.out' }); };
    $('.nx', view).addEventListener('click', () => go(1)); $('.pv', view).addEventListener('click', () => go(-1)); $('.x', view).addEventListener('click', () => view.close());
    $('.pg', view).addEventListener('click', () => { const w = pics.clientWidth, end = pics.scrollLeft + w * 1.5 > pics.scrollWidth; pics.scrollTo({ left: end ? 0 : pics.scrollLeft + w, behavior: calm ? 'auto' : 'smooth' }); });
    view.addEventListener('keydown', e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
    view.addEventListener('close', () => { root.classList.remove('view-open'); document.body.style.overflow = ''; lenis && lenis.start(); });
    if (cur && hover && motion) { const x = gsap.quickTo(cur, 'x', { duration: .45, ease: 'power3' }), y = gsap.quickTo(cur, 'y', { duration: .45, ease: 'power3' }); wall.addEventListener('pointermove', e => { x(e.clientX); y(e.clientY); cur.classList.toggle('on', !!e.target.closest('.win')); }); wall.addEventListener('pointerleave', () => cur.classList.remove('on')); }
    const h = location.hash.slice(1), t = h && document.getElementById(h); if (t && items.includes(t)) setTimeout(() => { t.scrollIntoView({ block: 'center' }); $('button', t).click(); }, 300);
  }

  /* enquiry form */
  const form = $('.form');
  if (form) {
    const note = $('.note', form), KEY = 'ew-enquiry', err = (f, m) => { f.setAttribute('aria-invalid', !!m); $('#' + f.id + '-e').textContent = m; return !m; };
    const get = () => { const d = new FormData(form), o = {}; for (const k of ['name', 'phone', 'email', 'place', 'message']) o[k] = (d.get(k) || '').trim(); o.services = d.getAll('services[]'); return o; };
    const text = o => ['Hello Ewascape, I would like to discuss a project.', o.name && 'Name: ' + o.name, o.phone && 'Phone: ' + o.phone, o.email && 'Email: ' + o.email, o.services.length && 'Interested in: ' + o.services.join(', '), o.place && 'Site: ' + o.place, o.message].filter(Boolean).join('\n');
    const check = () => { const o = get(), F = form.elements; let ok = err(F.name, o.name ? '' : 'Enter your name.'); const digits = o.phone.replace(/\D/g, '').length;
      ok = err(F.phone, !o.phone ? 'Enter a phone number so we can call you back.' : digits < 8 || digits > 15 ? 'Check the phone number. It should have 8 to 15 digits.' : '') && ok; ok = err(F.email, o.email && !/^\S+@\S+\.\S+$/.test(o.email) ? 'Check the email address. It should look like name@example.com.' : '') && ok; if (!ok) $('[aria-invalid=true]', form).focus(); return ok && o; };
    try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s) { for (const k in s) if (k !== 'services' && form.elements[k]) form.elements[k].value = s[k]; $$('[type=checkbox]', form).forEach(c => c.checked = s.services.includes(c.value)); } } catch (e) {}
    const pre = { landscape: 'Landscape', hardscape: 'Hardscape', pools: 'Swimming pool', fountains: 'Water fountain', treatment: 'Water treatment' }[location.hash.slice(1)]; if (pre) $$('[type=checkbox]', form).forEach(c => { if (c.value === pre) c.checked = true; });
    form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') err(e.target, ''); try { sessionStorage.setItem(KEY, JSON.stringify(get())); } catch (x) {} $('.viawa', form).href = waLink(text(get())); });
    $('.viawa', form).href = waLink(text(get()));
    const say = (t, link) => { note.textContent = t + ' '; if (link) { const a = document.createElement('a'); a.href = waLink(text(get())); a.textContent = 'Send it on WhatsApp'; note.append(a, ' or email info@ewascape.com.'); } note.focus(); };
    form.addEventListener('submit', async e => { e.preventDefault(); const o = check(); if (!o) return; const b = $('[type=submit]', form), l = $('span', b); b.disabled = true; l.textContent = 'Sending'; note.textContent = '';
      try { if (form.dataset.send === 'netlify') { const d = new FormData(form); d.delete('services[]'); d.set('interested_in', o.services.join(', ')); const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(d).toString() }); if (!r.ok) throw 0; }
        else { const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }), j = await r.json(); if (!r.ok || !j.ok) throw 0; }
         form.reset(); try { sessionStorage.removeItem(KEY); } catch (x) {} say('Your enquiry has been sent. We will contact you on ' + o.phone + '.'); }
      catch (x) { say('Your enquiry was not sent. Your details are still here.', true); }
      b.disabled = false; l.textContent = 'Send enquiry'; });
  }

  if (motion) { addEventListener('load', () => ScrollTrigger.refresh()); document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh()); }
})();
