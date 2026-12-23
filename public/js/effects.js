/* =========================================================
   The Trailblazers — Motion & interaction effects
   ========================================================= */
(function () {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* --- inject scroll progress bar + back to top --- */
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.id = 'scrollProgress';
  document.body.prepend(bar);

  const toTop = document.createElement('button');
  toTop.className = 'to-top';
  toTop.id = 'toTop';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.textContent = '↑';
  document.body.appendChild(toTop);
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));

  /* --- header morph + scroll progress (rAF throttled) --- */
  const header = $('.site-header');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.width = (Math.min(100, (y / max) * 100)).toFixed(2) + '%';
      header && header.classList.toggle('scrolled', y > 18);
      toTop.classList.toggle('show', y > 380);
      if (!reduced) parallax(y);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- subtle hero parallax --- */
  const heroVisual = $('.hero-visual');
  const heroBefore = null;
  function parallax(y) {
    if (heroVisual && y < window.innerHeight * 1.3) {
      const shift = Math.min(42, y * 0.09);
      heroVisual.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    }
  }

  /* --- enhanced hero markup (poster frame + floating badges + scroll cue) --- */
  const heroImg = $('.hero-visual > img.pic');
  if (heroImg) {
    const frame = document.createElement('div');
    frame.className = 'hero-frame';
    const badgeTop = document.createElement('div');
    badgeTop.className = 'hero-badge top';
    badgeTop.innerHTML = 'December Camp Out<small>Retreat · Reset · Go</small>';
    const badgeBottom = document.createElement('div');
    badgeBottom.className = 'hero-badge bottom';
    badgeBottom.innerHTML = 'The Trailblazers<small>Learn · Grow · Become</small>';
    heroImg.parentNode.insertBefore(frame, heroImg);
    frame.appendChild(heroImg);
    frame.appendChild(badgeTop);
    frame.appendChild(badgeBottom);
  }
  const heroSection = $('.hero');
  if (heroSection && !$('.hero-scroll', heroSection)) {
    const cue = document.createElement('a');
    cue.className = 'hero-scroll';
    cue.href = '#about';
    cue.innerHTML = '<i></i> Scroll to explore';
    const grid = $('.hero-grid', heroSection);
    if (grid) grid.appendChild(cue);
  }

  /* --- marquee ribbon after trust strip --- */
  const trust = $('.trust-strip');
  if (trust && !$('.marquee')) {
    const words = ['Learn · Grow · Become', 'Free & by Invitation', 'Ages 16+', 'No Graduation · No End Date', 'Read · Listen · Watch · Reflect', 'Founder-Led Mentorship'];
    const m = document.createElement('div');
    m.className = 'marquee';
    m.setAttribute('aria-hidden', 'true');
    const track = document.createElement('div');
    track.className = 'marquee-track';
    track.innerHTML = [...words, ...words].map(w => `<span>${w}</span>`).join('');
    m.appendChild(track);
    trust.after(m);
  }

  /* --- give gallery images captions + figure wrappers --- */
  const captions = ['Teaching at the retreat', 'Speaking with a headset microphone'];
  $$('.gallery > img.pic').forEach((img, i) => {
    const fig = document.createElement('figure');
    img.parentNode.insertBefore(fig, img);
    fig.appendChild(img);
    const cap = document.createElement('figcaption');
    cap.textContent = captions[i] || img.alt || 'From the retreat';
    fig.appendChild(cap);
  });

  /* --- scroll reveal with stagger --- */
  const revealEls = $$('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('is-visible'));
  } else {
    // auto-tag key elements that aren't explicitly tagged
    $$('.section > .wrap > .grid-2, .section > .wrap > .grid-3, .section > .wrap > .grid-4, .section > .wrap > .steps, .section > .wrap > .card, .section > .wrap > .founder-grid, .section > .wrap > .join-banner, .section > .wrap > .section-head, .section > .wrap > .gallery, .hero-visual')
      .forEach(el => { if (!el.closest('.reveal') && !el.classList.contains('reveal')) el.classList.add('reveal'); });
    $$('.grid-3 > *, .grid-4 > *, .steps > *, .gallery > *, .trust-grid > *, .two-col > *, .stats > *')
      .forEach((el, i, arr) => {
        if (!el.classList.contains('reveal')) {
          el.classList.add('reveal');
          const parentStep = Array.from(el.parentElement.children).indexOf(el);
          el.style.setProperty('--delay', Math.min(parentStep * 90, 450) + 'ms');
        }
      });
    const all = $$('.reveal');
    // inherit inline delay into CSS var if present
    all.forEach(el => {
      if (el.dataset.delay) el.style.setProperty('--delay', el.dataset.delay + 'ms');
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    all.forEach(el => io.observe(el));
  }

  /* --- cursor spotlight & 3D tilt (pointer devices only) --- */
  if (!reduced && window.matchMedia('(pointer: fine)').matches) {
    $$('.card, .book-card, .panel, .stat, .content-card').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    $$('.book-card, .hero-frame').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width - .5;
        const dy = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(1000px) rotateY(${(dx * 8).toFixed(2)}deg) rotateX(${(-dy * 8).toFixed(2)}deg) translateY(-6px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* --- button ripple --- */
  document.addEventListener('click', e => {
    const btn = e.target.closest('.btn');
    if (!btn || reduced) return;
    const r = btn.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.className = 'ripple';
    const size = Math.max(r.width, r.height);
    dot.style.width = dot.style.height = size + 'px';
    dot.style.left = (e.clientX - r.left - size / 2) + 'px';
    dot.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.appendChild(dot);
    setTimeout(() => dot.remove(), 620);
  });

  /* --- FAQ smooth accordion (replaces display toggle) --- */
  $$('.faq-q').forEach(btn => {
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      $$('.faq-item').forEach(i => {
        i.classList.remove('open');
        const q = $('.faq-q', i);
        if (q) q.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* --- image lightbox --- */
  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.innerHTML = '<button class="lb-close" aria-label="Close">×</button><button class="lb-prev" aria-label="Previous">‹</button><img alt=""><button class="lb-next" aria-label="Next">›</button><div class="lb-cap"></div>';
  document.body.appendChild(lightbox);
  const lbImg = $('img', lightbox), lbCap = $('.lb-cap', lightbox);
  let lbItems = [], lbIndex = 0;
  function showLB(i) {
    lbIndex = (i + lbItems.length) % lbItems.length;
    const item = lbItems[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt || '';
    lbCap.textContent = item.cap || item.alt || '';
  }
  function openLB(target) {
    lbItems = $$('.gallery img.pic, .founder-photo img.pic, .hero-visual img.pic, .auth-card img.pic').map(img => ({
      src: img.getAttribute('src'),
      alt: img.alt || '',
      cap: $('figcaption', img.parentElement)?.textContent || img.alt || ''
    }));
    const idx = lbItems.findIndex(x => x.src === target.getAttribute('src'));
    if (idx < 0) return;
    showLB(idx);
    lightbox.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeLB() {
    lightbox.classList.remove('show');
    document.body.style.overflow = '';
  }
  document.addEventListener('click', e => {
    const img = e.target.closest('.gallery img.pic, .founder-photo img.pic, .hero-visual img.pic, .auth-card img.pic');
    if (img) { e.preventDefault(); openLB(img); }
  });
  $('.lb-close', lightbox).addEventListener('click', closeLB);
  $('.lb-prev', lightbox).addEventListener('click', () => showLB(lbIndex - 1));
  $('.lb-next', lightbox).addEventListener('click', () => showLB(lbIndex + 1));
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLB(); });
  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('show')) return;
    if (e.key === 'Escape') closeLB();
    if (e.key === 'ArrowLeft') showLB(lbIndex - 1);
    if (e.key === 'ArrowRight') showLB(lbIndex + 1);
  });

  /* --- count-up for numeric stat values --- */
  if (!reduced && 'IntersectionObserver' in window) {
    const nums = $$('.stat .value');
    const nio = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const match = (el.textContent || '').trim().match(/^(\d+)%?$/);
        if (match) {
          const target = parseInt(match[1], 10);
          const suffix = el.textContent.trim().endsWith('%') ? '%' : '';
          const start = performance.now(), dur = 900;
          const tick = now => {
            const p = Math.min(1, (now - start) / dur);
            el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
        nio.unobserve(el);
      });
    }, { threshold: .5 });
    nums.forEach(n => nio.observe(n));
  }
})();
