/* ═══════════════════════════════════════════════════════════════
   Devnandan Laboratory — main.js
   Professional pathology lab — Three.js bg + GSAP + interactions
   ═══════════════════════════════════════════════════════════════ */
'use strict';

/* ─── LOADER ──────────────────────────────────────────────────── */
(function initLoader() {
  const bar = document.getElementById('loader-bar');
  const loader = document.getElementById('loader');
  if (!bar || !loader) return;

  let pct = 0;
  const tick = () => {
    pct = Math.min(pct + Math.random() * 10, 98);
    bar.style.width = pct + '%';
    if (pct < 98) setTimeout(tick, 70 + Math.random() * 60);
  };
  tick();

  window.addEventListener('load', () => {
    bar.style.width = '100%';
    setTimeout(() => {
      if (typeof gsap !== 'undefined') {
        gsap.to(loader, {
          opacity: 0, y: -20, duration: 0.75,
          ease: 'power2.out',
          onComplete: () => { loader.remove(); startAnimations(); },
        });
      } else {
        loader.remove(); startAnimations();
      }
    }, 500);
  });
})();


/* ─── THREE.JS BACKGROUND ─────────────────────────────────────── */
(function initThree() {
  const container = document.getElementById('canvas-container');
  if (!container || typeof THREE === 'undefined') return;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Subtle teal-tinted fog for depth
  scene.fog = new THREE.FogExp2(0x020c0b, 0.04);
  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 6;

  // — Colour palette: deep teal atmosphere
  const C_TEAL = new THREE.Color('#0d9488');
  const C_TEAL2 = new THREE.Color('#0a6b8c');
  const C_EMRLD = new THREE.Color('#10b981');
  const C_GOLD = new THREE.Color('#c8a95e');
  const C_NAVY = new THREE.Color('#0f302b');  // now teal-dark
  const C_WHITE = new THREE.Color('#99f6e4');  // teal-white

  // ── 1. Soft floating particle field ──────────────────────────
  const N = 2800;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);

  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 20;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 3;

    const t = Math.random();
    let c;
    if (t < 0.4) c = C_NAVY.clone().lerp(C_TEAL, t * 2.5);
    else if (t < 0.7) c = C_TEAL.clone().lerp(C_EMRLD, (t - 0.4) * 3.3);
    else if (t < 0.9) c = C_EMRLD.clone().lerp(C_WHITE, (t - 0.7) * 5);
    else c = C_WHITE.clone().lerp(C_GOLD, (t - 0.9) * 10);

    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.028, vertexColors: true,
    transparent: true, opacity: 0.55,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });

  const cloud = new THREE.Points(geo, mat);
  scene.add(cloud);

  // ── 2. Circular DNA-ring shapes (like cell cross-sections) ────
  const rings = [];
  const ringConfigs = [
    { r: 1.2, thick: 0.012, col: C_TEAL, op: 0.30, y: 0.5 },
    { r: 2.0, thick: 0.008, col: C_EMRLD, op: 0.22, y: -0.5 },
    { r: 0.7, thick: 0.015, col: C_GOLD, op: 0.20, y: 1.2 },
    { r: 1.6, thick: 0.007, col: C_TEAL2, op: 0.18, y: -1.5 },
  ];
  ringConfigs.forEach(cfg => {
    const g = new THREE.TorusGeometry(cfg.r, cfg.thick, 8, 80);
    const m = new THREE.MeshBasicMaterial({ color: cfg.col.getHex(), transparent: true, opacity: cfg.op });
    const mesh = new THREE.Mesh(g, m);
    mesh.rotation.x = Math.PI / 2 + Math.random() * 0.5;
    mesh.rotation.z = Math.random() * Math.PI;
    mesh.position.set((Math.random() - 0.5) * 4, cfg.y, (Math.random() - 0.5) * 2 - 1);
    scene.add(mesh);
    rings.push(mesh);
  });

  // ── 3. Small grid of cross/plus shapes (medical cross motif) ──
  const crossGroup = new THREE.Group();
  const crossMat = new THREE.MeshBasicMaterial({ color: C_EMRLD.getHex(), transparent: true, opacity: 0.09 });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.PlaneGeometry(0.8, 0.12);
    const m1 = new THREE.Mesh(g, crossMat);
    const m2 = new THREE.Mesh(g, crossMat);
    m2.rotation.z = Math.PI / 2;
    const group = new THREE.Group();
    group.add(m1, m2);
    group.position.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, -3 + Math.random() * -3);
    crossGroup.add(group);
  }
  scene.add(crossGroup);

  // ── 4. Mouse parallax ─────────────────────────────────────────
  let mx = 0, my = 0;
  document.addEventListener('mousemove', e => {
    mx = (e.clientX / window.innerWidth - 0.5) * 1.5;
    my = (e.clientY / window.innerHeight - 0.5) * 1.5;
  }, { passive: true });

  // ── 5. Resize ─────────────────────────────────────────────────
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ── 6. Render loop ────────────────────────────────────────────
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Very slow, gentle drift — professional feel
    cloud.rotation.y = t * 0.012 + mx * 0.04;
    cloud.rotation.x = t * 0.006 + my * 0.02;
    cloud.position.y = Math.sin(t * 0.2) * 0.15;

    rings.forEach((r, i) => {
      r.rotation.x += 0.0015 * (i % 2 === 0 ? 1 : -0.7);
      r.rotation.y += 0.001 * (i % 2 === 0 ? 0.8 : -1);
      r.position.y = ringConfigs[i].y + Math.sin(t * 0.3 + i) * 0.12;
    });

    crossGroup.rotation.z = t * 0.008;

    renderer.render(scene, camera);
  }
  animate();
})();


/* ─── CUSTOM CURSOR ───────────────────────────────────────────── */
(function initCursor() {
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;

  let cx = -200, cy = -200, rx = -200, ry = -200;

  document.addEventListener('mousemove', e => {
    cx = e.clientX; cy = e.clientY;
    dot.style.transform = `translate(calc(${cx}px - 50%), calc(${cy}px - 50%))`;
  }, { passive: true });

  (function trackRing() {
    rx += (cx - rx) * 0.1;
    ry += (cy - ry) * 0.1;
    ring.style.transform = `translate(calc(${rx}px - 50%), calc(${ry}px - 50%))`;
    requestAnimationFrame(trackRing);
  })();

  document.querySelectorAll('a, button, .service-card, .team-card, .pkg-card, .why-item, .testi-card, select')
    .forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('cursor-grow'));
      el.addEventListener('mouseleave', () => ring.classList.remove('cursor-grow'));
    });
})();


/* ─── MAGNETIC BUTTONS ────────────────────────────────────────── */
(function initMagnetic() {
  document.querySelectorAll('.magnetic').forEach(btn => {
    const strength = Number(btn.dataset.strength ?? 30);
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      btn.style.transform = `translate(${dx / strength}px, ${dy / strength}px) scale(1.03)`;
    });
    btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
  });
})();


/* ─── GSAP ANIMATIONS ─────────────────────────────────────────── */
function startAnimations() {
  if (typeof gsap === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  // Hero entrance
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.to('#navbar', { opacity: 1, y: 0, duration: 0.7 }, 0)
    .to('.hero-badge', { opacity: 1, y: 0, duration: 0.65 }, 0.15)
    .to('.hero-title .l1', { opacity: 1, y: 0, duration: 0.8 }, 0.3)
    .to('.hero-title .l2', { opacity: 1, y: 0, duration: 0.8 }, 0.45)
    .to('.hero-title .l3', { opacity: 1, y: 0, duration: 0.8 }, 0.6)
    .to('.hero-sub', { opacity: 1, y: 0, duration: 0.7 }, 0.8)
    .to('.hero-actions', { opacity: 1, y: 0, duration: 0.7 }, 0.95)
    .to('.hero-stats', { opacity: 1, y: 0, duration: 0.7 }, 1.1);

  // Hero card visuals
  gsap.to(['.hv-card-1', '.hv-card-2', '.hv-card-3', '.hv-badge-accred'], {
    opacity: 1, duration: 0.7,
    stagger: 0.2, delay: 1.3,
    ease: 'back.out(1.5)',
  });

  // Section labels / titles on scroll
  gsap.utils.toArray('.section-label, .section-title, .section-sub').forEach(el => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 88%' },
      opacity: 0, y: 40, duration: 0.8, ease: 'power3.out',
    });
  });

  // Services cards stagger
  gsap.from('.service-card', {
    scrollTrigger: { trigger: '.services-grid', start: 'top 80%' },
    opacity: 0, y: 60, duration: 0.65,
    stagger: 0.08, ease: 'power3.out',
  });

  // Stats strip counters triggered on scroll
  // (counters handled separately in initCounters)

  // Packages
  gsap.from('.pkg-card', {
    scrollTrigger: { trigger: '.packages-grid', start: 'top 78%' },
    opacity: 0, y: 50, scale: 0.96,
    duration: 0.7, stagger: 0.1, ease: 'back.out(1.3)',
  });

  // Why items
  gsap.from('.why-item', {
    scrollTrigger: { trigger: '.why-right', start: 'top 80%' },
    opacity: 0, x: 30, duration: 0.6,
    stagger: 0.1, ease: 'power3.out',
  });
  gsap.from('.why-left', {
    scrollTrigger: { trigger: '.why-grid', start: 'top 80%' },
    opacity: 0, x: -40, duration: 0.8, ease: 'power3.out',
  });

  // Team cards
  gsap.from('.team-card', {
    scrollTrigger: { trigger: '.team-grid', start: 'top 80%' },
    opacity: 0, y: 50, scale: 0.95,
    duration: 0.7, stagger: 0.12, ease: 'back.out(1.4)',
  });

  // Testimonials
  gsap.from('.testi-card', {
    scrollTrigger: { trigger: '.testimonials-grid', start: 'top 80%' },
    opacity: 0, y: 40, duration: 0.6,
    stagger: 0.12, ease: 'power3.out',
  });

  // Contact
  gsap.from('.contact-info', {
    scrollTrigger: { trigger: '#contact', start: 'top 78%' },
    opacity: 0, x: -50, duration: 0.8, ease: 'power3.out',
  });
  gsap.from('.contact-form-wrap', {
    scrollTrigger: { trigger: '#contact', start: 'top 78%' },
    opacity: 0, x: 50, duration: 0.8, ease: 'power3.out',
  });

  // Footer
  gsap.from('.footer-brand, .footer-col', {
    scrollTrigger: { trigger: '#footer', start: 'top 90%' },
    opacity: 0, y: 30, duration: 0.6,
    stagger: 0.08, ease: 'power3.out',
  });
}


/* ─── NAVBAR SCROLL ───────────────────────────────────────────── */
(function initNavScroll() {
  const nav = document.getElementById('navbar');
  const prog = document.getElementById('scroll-progress');

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const maxY = document.body.scrollHeight - window.innerHeight;
    nav?.classList.toggle('scrolled', y > 70);
    if (prog) prog.style.width = (y / maxY * 100) + '%';
  }, { passive: true });
})();


/* ─── ACTIVE NAV LINK ─────────────────────────────────────────── */
(function initActiveLink() {
  const links = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(l => l.classList.remove('active'));
      document.querySelector(`.nav-link[href="#${e.target.id}"]`)?.classList.add('active');
    });
  }, { threshold: 0.4 });

  sections.forEach(s => io.observe(s));
})();


/* ─── SMOOTH SCROLL ───────────────────────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('mobile-nav')?.classList.remove('open');
    document.getElementById('hamburger')?.classList.remove('open');
  });
});


/* ─── HAMBURGER ───────────────────────────────────────────────── */
(function () {
  const btn = document.getElementById('hamburger');
  const nav = document.getElementById('mobile-nav');
  btn?.addEventListener('click', () => {
    btn.classList.toggle('open');
    nav?.classList.toggle('open');
  });
})();


/* ─── ANIMATED COUNTERS ───────────────────────────────────────── */
(function initCounters() {
  const els = document.querySelectorAll('.sstrip-num');

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const el = entry.target;
      const target = Number(el.dataset.target ?? 0);
      const suffix = el.dataset.suffix ?? '';
      const dur = 2000;
      const start = performance.now();

      const tick = now => {
        const pct = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - pct, 3);
        const val = Math.round(eased * target);
        // Format large numbers
        el.textContent = (val >= 1000 ? (val / 1000).toFixed(0) + 'K' : val) + suffix;
        if (pct < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.5 });

  els.forEach(e => io.observe(e));
})();


/* ─── SERVICE / TILT CARD MOUSE GLOW ─────────────────────────── */
document.querySelectorAll('.service-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const rx = ((e.clientY - (r.top + r.height / 2)) / r.height) * -15;
    const ry = ((e.clientX - (r.left + r.width / 2)) / r.width) * 15;
    card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-7px)`;
  });
  card.addEventListener('mouseleave', () => { card.style.transform = ''; });
});


/* ─── CONTACT FORM ────────────────────────────────────────────── */
(function initForm() {
  const form = document.getElementById('contact-form');
  const success = document.getElementById('form-success');
  const btn = document.getElementById('btn-submit');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.querySelector('[name="name"]');
    const msg = form.querySelector('[name="message"]');
    let valid = true;

    [name, msg].forEach(f => {
      if (!f.value.trim()) {
        valid = false;
        f.style.borderColor = '#dc2626';
        f.addEventListener('input', () => f.style.borderColor = '', { once: true });
      }
    });
    if (!valid) return;

    const btnText = btn.querySelector('.btn-text');
    btnText.textContent = 'Sending…';
    btn.disabled = true;

    setTimeout(() => {
      btnText.textContent = 'Send Message';
      btn.disabled = false;
      form.reset();
      success?.classList.add('visible');
      setTimeout(() => success?.classList.remove('visible'), 5000);
    }, 1600);
  });
})();


/* ─── BOOK BUTTONS ────────────────────────────────────────────── */
['btn-book-hero', 'btn-tests'].forEach(id => {
  document.getElementById(id)?.addEventListener('click', () => {
    document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' });
  });
});
