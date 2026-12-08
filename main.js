/* ==========================================================================
   Intragravity · main.js
   1. Productos (configuración editable)
   2. Render de cards
   3. Efectos de hover / foco (ondas y brillo)
   4. Campo de estrellas (canvas)
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   1. PRODUCTOS — edita aquí.
   name: nombre visible · url: a dónde lleva la card · logo: ruta del logo
   El orden del arreglo es el orden de las cards.
   Con menos de 6 productos, los huecos se rellenan con "Próximamente";
   con 6 o más, "Próximamente" desaparece solo.
   -------------------------------------------------------------------------- */
const PRODUCTS = [
  { name: 'Spark',          url: 'https://spark.intragravity.cyou',         logo: 'assets/logos/spark.svg' },
  { name: 'Prisma',         url: 'https://prisma.intragravity.cyou',        logo: 'assets/logos/prisma.svg' },
  { name: 'Padel Operator', url: 'https://padeloperator.intragravity.cyou', logo: 'assets/logos/padel-operator.svg' },
  { name: 'VisitRush',      url: 'https://visitrush.intragravity.cyou',     logo: 'assets/logos/visitrush.svg' },
  { name: 'Shotery',        url: 'https://shotery.com',                     logo: 'assets/logos/shotery.svg' },
];

const MIN_SLOTS = 6;          // 3 × 2 en desktop
const CARDS_DELAY = 420;      // ms tras la carga en que empiezan a entrar las cards
const CARDS_STAGGER = 80;     // ms entre card y card

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* --------------------------------------------------------------------------
   2. Render
   -------------------------------------------------------------------------- */

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function productCard({ name, url, logo }) {
  const card = el('a', 'card');
  card.href = url;

  const fx = el('span', 'card__fx');
  fx.setAttribute('aria-hidden', 'true');
  fx.append(el('span', 'card__wave'), el('span', 'card__wave card__wave--echo'));

  const media = el('span', 'card__media');
  const fallback = el('span', 'card__fallback');
  fallback.textContent = name.trim().charAt(0).toUpperCase();
  fallback.setAttribute('aria-hidden', 'true');
  fallback.hidden = Boolean(logo);

  if (logo) {
    const img = new Image();
    img.className = 'card__logo';
    img.alt = `Logo de ${name}`;
    img.width = 160;
    img.height = 160;
    img.decoding = 'async';
    img.addEventListener('error', () => {
      img.remove();
      fallback.hidden = false;
    }, { once: true });
    img.src = logo;
    media.append(img);
  }
  media.append(fallback);

  const label = el('span', 'card__name');
  label.textContent = name;

  card.append(fx, media, label);
  return card;
}

function comingSoonCard() {
  const card = el('div', 'card card--soon');
  const dot = el('span', 'soon__dot');
  dot.setAttribute('aria-hidden', 'true');
  const label = el('span', 'soon__label');
  label.textContent = 'Próximamente';
  card.append(dot, label);
  return card;
}

function renderProducts(grid) {
  const total = Math.max(PRODUCTS.length, MIN_SLOTS);
  const items = [];

  for (let i = 0; i < total; i++) {
    const item = el('li', 'grid__item reveal');
    item.style.setProperty('--delay', `${CARDS_DELAY + i * CARDS_STAGGER}ms`);
    item.append(i < PRODUCTS.length ? productCard(PRODUCTS[i]) : comingSoonCard());
    items.push(item);
  }

  grid.replaceChildren(...items);
}

/* --------------------------------------------------------------------------
   3. Ondas y brillo
   Las coordenadas se pasan en el espacio local de la card (sin el scale del hover).
   -------------------------------------------------------------------------- */

function localPoint(card, clientX, clientY) {
  const rect = card.getBoundingClientRect();
  const k = card.offsetWidth / rect.width;
  return { x: (clientX - rect.left) * k, y: (clientY - rect.top) * k };
}

function ripple(card, x, y) {
  if (reducedMotion.matches) return;
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));

  card.style.setProperty('--x', `${x}px`);
  card.style.setProperty('--y', `${y}px`);
  card.style.setProperty('--r', `${Math.ceil(r)}px`);

  // Reinicia la animación aunque siga en curso
  card.classList.remove('is-waving');
  void card.offsetWidth;
  card.classList.add('is-waving');
}

function bindCardEffects(grid) {
  const findCard = (target) => target instanceof Element && target.closest('.card:not(.card--soon)');

  grid.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const card = findCard(e.target);
    if (!card || card.contains(e.relatedTarget)) return; // solo al entrar
    const p = localPoint(card, e.clientX, e.clientY);
    card.style.setProperty('--mx', `${p.x}px`);
    card.style.setProperty('--my', `${p.y}px`);
    ripple(card, p.x, p.y);
  });

  // El brillo sigue al cursor; se actualiza como mucho una vez por frame
  let pending = null;
  grid.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const card = findCard(e.target);
    if (!card) return;
    const first = pending === null;
    pending = { card, x: e.clientX, y: e.clientY };
    if (!first) return;
    requestAnimationFrame(() => {
      const p = localPoint(pending.card, pending.x, pending.y);
      pending.card.style.setProperty('--mx', `${p.x}px`);
      pending.card.style.setProperty('--my', `${p.y}px`);
      pending = null;
    });
  });

  // Teclado: la onda nace en el centro
  grid.addEventListener('focusin', (e) => {
    const card = findCard(e.target);
    if (!card || !card.matches(':focus-visible')) return;
    card.style.setProperty('--mx', '50%');
    card.style.setProperty('--my', '50%');
    ripple(card, card.offsetWidth / 2, card.offsetHeight / 2);
  });

  grid.addEventListener('animationend', (e) => {
    if (e.target.classList.contains('card__wave--echo')) {
      e.target.closest('.card').classList.remove('is-waving');
    }
  });
}

/* --------------------------------------------------------------------------
   4. Campo de estrellas
   -------------------------------------------------------------------------- */

function starfield(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const compact = window.matchMedia('(max-width: 640px), (pointer: coarse)');
  const INK = '237, 235, 230';
  const AMBER_TAIL = '240, 206, 156'; // tinte ámbar suave, nunca ámbar pleno
  const PARALLAX = 12;                // px máximos de desplazamiento por el mouse
  const DRIFT = { x: -0.92, y: 0.38 }; // dirección común del desplazamiento

  let w = 0;
  let h = 0;
  let dpr = 1;
  let stars = [];
  let raf = 0;
  let last = 0;
  let meteor = null;
  let nextMeteorAt = 0;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const rand = (min, max) => min + Math.random() * (max - min);

  function targetCount() {
    const density = Math.round((w * h) / 7000);
    return compact.matches
      ? Math.min(100, Math.max(60, Math.round(density * 0.6)))
      : Math.min(250, Math.max(150, density));
  }

  function makeStar() {
    const size = 0.5 + 1.3 * Math.pow(Math.random(), 2.2); // más estrellas pequeñas que grandes
    const depth = (size - 0.5) / 1.3;                      // 0 = lejos, 1 = cerca
    const twinkle = Math.random() < 0.28;
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: size / 2,
      depth,
      alpha: 0.16 + Math.random() * 0.42 + depth * 0.32,
      speed: 1.2 + depth * 5.5, // px/s: las grandes se mueven un poco más rápido
      twinkle,
      period: rand(3200, 9000),
      phase: Math.random() * Math.PI * 2,
    };
  }

  function resize() {
    const nw = canvas.clientWidth;
    const nh = canvas.clientHeight;
    if (!nw || !nh) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(nw * dpr);
    canvas.height = Math.round(nh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Conserva las estrellas existentes, reescaladas, en lugar de regenerarlas
    if (w && h) {
      for (const s of stars) {
        s.x *= nw / w;
        s.y *= nh / h;
      }
    }
    w = nw;
    h = nh;

    const count = targetCount();
    while (stars.length < count) stars.push(makeStar());
    stars.length = count;

    if (!raf) draw(performance.now(), true);
  }

  function scheduleMeteor(now) {
    nextMeteorAt = now + rand(12000, 35000);
  }

  function spawnMeteor(now) {
    const fromLeft = Math.random() < 0.5;
    const angle = rand(0.3, 0.62); // 17°–35° de inclinación
    meteor = {
      x: fromLeft ? rand(0.05, 0.5) * w : rand(0.5, 0.95) * w,
      y: rand(0.04, 0.42) * h,
      dx: Math.cos(angle) * (fromLeft ? 1 : -1),
      dy: Math.sin(angle),
      travel: Math.min(Math.max(w * 0.32, 240), 620),
      tail: rand(90, 170),
      start: now,
      duration: rand(600, 900),
      tint: Math.random() < 0.2 ? AMBER_TAIL : INK,
    };
  }

  function drawMeteor(now) {
    const m = meteor;
    const p = (now - m.start) / m.duration;
    if (p >= 1) {
      meteor = null;
      scheduleMeteor(now);
      return;
    }
    const eased = 1 - Math.pow(1 - p, 1.6);
    const fade = Math.pow(Math.sin(Math.PI * p), 0.7);
    const hx = m.x + m.dx * m.travel * eased;
    const hy = m.y + m.dy * m.travel * eased;
    const len = m.tail * Math.min(1, p * 2.5);
    const tx = hx - m.dx * len;
    const ty = hy - m.dy * len;

    const trail = ctx.createLinearGradient(tx, ty, hx, hy);
    trail.addColorStop(0, `rgba(${m.tint}, 0)`);
    trail.addColorStop(1, `rgba(${m.tint}, ${0.7 * fade})`);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = trail;
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 7);
    glow.addColorStop(0, `rgba(${INK}, ${0.45 * fade})`);
    glow.addColorStop(1, `rgba(${INK}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${INK}, ${fade})`;
    ctx.beginPath();
    ctx.arc(hx, hy, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(now, still) {
    const dt = still ? 0 : Math.min(now - last, 50) / 1000;
    last = now;

    // Suavizado del parallax del mouse
    const ease = 1 - Math.exp(-dt * 2.5);
    pointer.x += (pointer.tx - pointer.x) * ease;
    pointer.y += (pointer.ty - pointer.y) * ease;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = `rgb(${INK})`;

    const m = PARALLAX + 4;
    for (const s of stars) {
      if (dt) {
        s.x += DRIFT.x * s.speed * dt;
        s.y += DRIFT.y * s.speed * dt;
        if (s.x < -m) s.x += w + 2 * m;
        else if (s.x > w + m) s.x -= w + 2 * m;
        if (s.y < -m) s.y += h + 2 * m;
        else if (s.y > h + m) s.y -= h + 2 * m;
      }

      let a = s.alpha;
      if (s.twinkle && !still) {
        a *= 0.55 + 0.45 * Math.sin((now / s.period) * Math.PI * 2 + s.phase);
      }

      const k = PARALLAX * (0.25 + 0.75 * s.depth);
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.beginPath();
      ctx.arc(s.x + pointer.x * k, s.y + pointer.y * k, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!still) {
      if (meteor) drawMeteor(now);
      else if (now >= nextMeteorAt) spawnMeteor(now);
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    draw(now, false);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf || reducedMotion.matches || document.hidden) return;
    last = performance.now();
    if (!nextMeteorAt || nextMeteorAt < last) scheduleMeteor(last);
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.tx = -(e.clientX / w - 0.5) * 2;
    pointer.ty = -(e.clientY / h - 0.5) * 2;
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else {
      meteor = null;
      nextMeteorAt = 0;
      start();
    }
  });

  reducedMotion.addEventListener('change', () => {
    stop();
    meteor = null;
    draw(performance.now(), true);
    start();
  });

  new ResizeObserver(resize).observe(canvas);
  resize();
  start();
}

/* --------------------------------------------------------------------------
   Inicio
   -------------------------------------------------------------------------- */

const grid = document.getElementById('product-grid');
renderProducts(grid);
bindCardEffects(grid);
document.getElementById('year').textContent = String(new Date().getFullYear());

// El fondo arranca cuando la página ya cargó, para no competir con el contenido
const startStarfield = () => starfield(document.getElementById('starfield'));
if (document.readyState === 'complete') startStarfield();
else window.addEventListener('load', startStarfield, { once: true });
