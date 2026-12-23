'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { db } from '../lib/supabase';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

export default function Effects() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* scroll progress + back to top (persistent across routes) */
    let bar = $('#scrollProgress');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'scroll-progress';
      bar.id = 'scrollProgress';
      document.body.prepend(bar);
    }
    let toTop = $('#toTop');
    if (!toTop) {
      toTop = document.createElement('button');
      toTop.className = 'to-top';
      toTop.id = 'toTop';
      toTop.setAttribute('aria-label', 'Back to top');
      toTop.textContent = '↑';
      toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }));
      document.body.appendChild(toTop);
    }
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || document.documentElement.scrollTop;
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        bar.style.width = Math.min(100, (y / max) * 100).toFixed(2) + '%';
        const header = $('.site-header');
        if (header) header.classList.toggle('scrolled', y > 18);
        toTop.classList.toggle('show', y > 380);
        if (!reduced) {
          const hv = $('.hero-visual');
          if (hv && y < window.innerHeight * 1.3) {
            hv.style.transform = `translate3d(0, ${Math.min(42, y * 0.09).toFixed(1)}px, 0)`;
          }
        }
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* scroll reveal */
    const autoTargets = $$('.section > .wrap > .grid-2, .section > .wrap > .grid-3, .section > .wrap > .grid-4, .section > .wrap > .steps, .section > .wrap > .card, .section > .wrap > .founder-grid, .section > .wrap > .join-banner, .section > .wrap > .section-head, .section > .wrap > .gallery, .section > .wrap > .campout-teaser, .section > .wrap > .panel');
    autoTargets.forEach((el) => {
      if (!el.closest('.reveal') && !el.classList.contains('reveal')) el.classList.add('reveal');
    });
    $$('.grid-3 > *, .grid-4 > *, .steps > *, .gallery > *, .trust-grid > *, .two-col > *, .stats > *').forEach((el) => {
      if (!el.classList.contains('reveal')) {
        el.classList.add('reveal');
        const idx = Array.from(el.parentElement.children).indexOf(el);
        el.style.setProperty('--delay', Math.min(idx * 90, 450) + 'ms');
      }
    });
    $$('.reveal').forEach((el) => { if (el.dataset.delay) el.style.setProperty('--delay', el.dataset.delay + 'ms'); });
    const revealEls = $$('.reveal');
    let io;
    if (reduced || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          // Reveal on entry, or if a fast scroll/anchor jump already carried the element past the viewport.
          if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
      revealEls.forEach((el) => io.observe(el));
    }

    /* cursor spotlight & 3D tilt */
    let fine = !reduced && window.matchMedia('(pointer: fine)').matches;
    const onMove = (e) => {
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      if (el.dataset.tilt) {
        const dx = (e.clientX - r.left) / r.width - .5;
        const dy = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(1000px) rotateY(${(dx * 8).toFixed(2)}deg) rotateX(${(-dy * 8).toFixed(2)}deg) translateY(-6px)`;
      }
    };
    const onLeave = (e) => { if (e.currentTarget.dataset.tilt) e.currentTarget.style.transform = ''; };
    const spotEls = fine ? $$('.card, .book-card, .panel, .stat, .content-card, [data-tilt]') : [];
    spotEls.forEach((el) => { el.addEventListener('pointermove', onMove); el.addEventListener('pointerleave', onLeave); });

    /* button ripple */
    const onRipple = (e) => {
      if (reduced) return;
      const btn = e.target.closest('.btn');
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const dot = document.createElement('span');
      dot.className = 'ripple';
      const size = Math.max(r.width, r.height);
      dot.style.width = dot.style.height = size + 'px';
      dot.style.left = (e.clientX - r.left - size / 2) + 'px';
      dot.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(dot);
      setTimeout(() => dot.remove(), 620);
    };
    document.addEventListener('click', onRipple);

    /* FAQ accordion */
    const faqs = $$('.faq-q');
    faqs.forEach((btn) => {
      btn.setAttribute('aria-expanded', btn.closest('.faq-item')?.classList.contains('open') ? 'true' : 'false');
    });
    const onFaq = (e) => {
      const btn = e.target.closest('.faq-q');
      if (!btn) return;
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      $$('.faq-item').forEach((i) => {
        i.classList.remove('open');
        const q = $('.faq-q', i);
        if (q) q.setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    };
    document.addEventListener('click', onFaq);

    /* sign out */
    const onSignOut = async (e) => {
      const el = e.target.closest('[data-signout]');
      if (!el) return;
      e.preventDefault();
      await db.auth.signOut();
      location.href = '/';
    };
    document.addEventListener('click', onSignOut);

    /* stat count-up */
    let nio;
    if (!reduced && 'IntersectionObserver' in window) {
      nio = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          const m = (el.textContent || '').trim().match(/^(\d+)%?$/);
          if (m) {
            const target = parseInt(m[1], 10);
            const suffix = el.textContent.trim().endsWith('%') ? '%' : '';
            const start = performance.now();
            const tick = (now) => {
              const p = Math.min(1, (now - start) / 850);
              el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
          nio.unobserve(el);
        });
      }, { threshold: .5 });
      $$('.stat .value').forEach((n) => nio.observe(n));
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onRipple);
      document.removeEventListener('click', onFaq);
      document.removeEventListener('click', onSignOut);
      if (io) io.disconnect();
      if (nio) nio.disconnect();
      spotEls.forEach((el) => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); });
    };
  }, [pathname]);

  return <Lightbox />;
}

function Lightbox() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [list, setList] = useState([]);

  useEffect(() => {
    const onClick = (e) => {
      const img = e.target.closest('img[data-zoom]');
      if (!img) return;
      const items = $$('img[data-zoom]').map((i) => ({
        src: i.getAttribute('src'),
        alt: i.alt || '',
        cap: i.dataset.caption || $('figcaption', i.parentElement)?.textContent || i.alt || '',
      }));
      const idx = items.findIndex((x) => x.src === img.getAttribute('src'));
      if (idx < 0) return;
      setList(items);
      setIndex(idx);
      setOpen(true);
      document.body.style.overflow = 'hidden';
    };
    const onKey = (e) => {
      if (!open) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + list.length) % list.length);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % list.length);
    };
    const close = () => { setOpen(false); document.body.style.overflow = ''; };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, list.length]);

  if (!open || !list.length) return null;
  const item = list[index];
  return (
    <div className="lightbox show" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) { setOpen(false); document.body.style.overflow = ''; } }}>
      <button className="lb-close" aria-label="Close" onClick={() => { setOpen(false); document.body.style.overflow = ''; }}>×</button>
      <button className="lb-prev" aria-label="Previous" onClick={() => setIndex((i) => (i - 1 + list.length) % list.length)}>‹</button>
      <img src={item.src} alt={item.alt} />
      <button className="lb-next" aria-label="Next" onClick={() => setIndex((i) => (i + 1) % list.length)}>›</button>
      <div className="lb-cap">{item.cap}</div>
    </div>
  );
}
