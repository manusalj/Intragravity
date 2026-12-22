/* ==========================================================================
   Intragravity · main.js
   1. Productos (configuración)
   2. Render de cards
   3. Efectos de hover / foco (ondas y brillo)
   4. Hero: letras que se voltean
   5. Campo de estrellas (canvas)
   6. Trabajos de cada servicio (la lista vive en works.js)
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   1. PRODUCTOS por defecto.
   id: identificador fijo (minúsculas, sin espacios) · name: nombre visible
   url: a dónde lleva la card · image: imagen que cubre la card
   description y mrr: lo que muestra el botón (i)
   Si en el servidor existe data/products.json,
   esa lista manda sobre esta.
   Con menos de 6 productos, los huecos se rellenan con "Próximamente".
   -------------------------------------------------------------------------- */
const PRODUCTS = [
  { id: 'spark',          name: 'Spark',          url: 'https://spark.intragravity.cyou',         image: 'assets/covers/spark.svg',          description: '', mrr: '' },
  { id: 'prisma',         name: 'Prisma',         url: 'https://prisma.intragravity.cyou',        image: 'assets/covers/prisma.svg',         description: '', mrr: '' },
  { id: 'padel-operator', name: 'Padel Operator', url: 'https://padeloperator.intragravity.cyou', image: 'assets/covers/padel-operator.svg', description: '', mrr: '' },
  { id: 'proximavisita',  name: 'Próxima Visita', url: 'https://proximavisita.com',               image: 'assets/covers/proximavisita.svg',  description: 'Ads + agentes para bienes raíces en México.', mrr: '' },
  { id: 'shotery',        name: 'Shotery',        url: 'https://shotery.com',                     image: 'assets/covers/shotery.svg',        description: '', mrr: '' },
];

const DATA_URL = 'data/products.json';

const MIN_SLOTS = 6;          // 3 × 2 en desktop
const CARDS_DELAY = 260;      // ms en que empiezan a entrar las cards
const CARDS_STAGGER = 80;     // ms entre card y card

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const grid = document.getElementById('product-grid');
let products = PRODUCTS.map((p) => ({ ...p }));

const INFO_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v6M12 7.25h.01"/></svg>';

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

async function loadProducts() {
  try {
    const res = await fetch(DATA_URL); // la precarga del <head> se reutiliza; el servidor fuerza a revalidar
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length) return data;
    }
  } catch {
    // Sin servidor (por ejemplo, abriendo index.html directo): se usan los de PRODUCTS
  }
  return PRODUCTS.map((p) => ({ ...p }));
}

/* --------------------------------------------------------------------------
   2. Render
   -------------------------------------------------------------------------- */

function productCard({ name, url, image }) {
  const card = el('a', 'card');
  card.href = url;
  // El software se abre en otra pestaña para no perder al visitante de la landing.
  card.target = '_blank';
  card.rel = 'noopener noreferrer';
  card.setAttribute('aria-label', `${name} (se abre en otra pestaña)`);

  const media = el('span', 'card__media');
  const fallback = el('span', 'card__fallback');
  fallback.textContent = name.trim().charAt(0).toUpperCase();
  fallback.setAttribute('aria-hidden', 'true');
  fallback.hidden = Boolean(image);

  if (image) {
    const img = new Image();
    img.className = 'card__img';
    img.alt = `Imagen de ${name}`;
    img.width = 800;
    img.height = 492;
    img.decoding = 'async';
    img.addEventListener('error', () => {
      img.remove();
      fallback.hidden = false;
    }, { once: true });
    img.src = image;
    media.append(img);
  }
  media.append(fallback);

  const label = el('span', 'card__name');
  label.textContent = name;

  const fx = el('span', 'card__fx');
  fx.setAttribute('aria-hidden', 'true');
  fx.append(el('span', 'card__wave'), el('span', 'card__wave card__wave--echo'));

  card.append(media, label, fx);
  return card;
}

function cardButton(kind, label, icon, index) {
  const button = el('button', `card__btn card__${kind}`);
  button.type = 'button';
  button.dataset.index = String(index);
  button.setAttribute('aria-label', label);
  button.title = 'Información';
  button.innerHTML = icon;
  if (kind === 'info') {
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', 'info');
    button.setAttribute('aria-expanded', 'false');
  }
  return button;
}

function fillProductItem(item, product, index) {
  item.replaceChildren(
    productCard(product),
    cardButton('info', `Información de ${product.name}`, INFO_ICON, index),
  );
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

function renderProducts() {
  const total = Math.max(products.length, MIN_SLOTS);
  grid.style.setProperty('--rows-3', String(Math.ceil(total / 3)));
  grid.style.setProperty('--rows-2', String(Math.ceil(total / 2)));

  const items = [];
  for (let i = 0; i < total; i++) {
    const item = el('li', 'grid__item reveal');
    item.style.setProperty('--delay', `${CARDS_DELAY + i * CARDS_STAGGER}ms`);
    if (i < products.length) {
      item.classList.add('is-product');
      fillProductItem(item, products[i], i);
    } else {
      item.append(comingSoonCard());
    }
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

function bindCardEffects() {
  const findItem = (target) => target instanceof Element && target.closest('.grid__item.is-product');

  grid.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const item = findItem(e.target);
    if (!item || item.contains(e.relatedTarget)) return; // solo al entrar
    const card = item.querySelector('.card');
    const p = localPoint(card, e.clientX, e.clientY);
    card.style.setProperty('--mx', `${p.x}px`);
    card.style.setProperty('--my', `${p.y}px`);
    ripple(card, p.x, p.y);
  });

  // El brillo sigue al cursor; se actualiza como mucho una vez por frame
  let pending = null;
  grid.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const item = findItem(e.target);
    if (!item) return;
    const first = pending === null;
    pending = { card: item.querySelector('.card'), x: e.clientX, y: e.clientY };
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
    const card = e.target instanceof Element && e.target.closest('.card');
    if (!card || card.classList.contains('card--soon') || !card.matches(':focus-visible')) return;
    card.style.setProperty('--mx', '50%');
    card.style.setProperty('--my', '50%');
    ripple(card, card.offsetWidth / 2, card.offsetHeight / 2);
  });

  grid.addEventListener('animationend', (e) => {
    if (e.target.classList.contains('card__wave--echo')) {
      e.target.closest('.card').classList.remove('is-waving');
    }
  });

  grid.addEventListener('click', (e) => {
    const button = e.target instanceof Element && e.target.closest('.card__btn');
    if (!button) return;
    const index = Number(button.dataset.index);
    toggleInfo(index);
  });
}

/* --------------------------------------------------------------------------
   Información (i): descripción breve y MRR, sobre la propia card.
   En cards angostas (móvil) el panel se ensancha para que el texto se lea bien.
   -------------------------------------------------------------------------- */

const info = {
  panel: document.getElementById('info'),
  close: document.getElementById('info-close'),
  title: document.getElementById('info-title'),
  desc: document.getElementById('info-desc'),
  mrr: document.getElementById('info-mrr'),
  index: -1,
};

const MIN_INFO_WIDTH = 270;

function infoItem() {
  return grid.children[info.index];
}

function placeInfo() {
  const item = infoItem();
  if (!item) return;
  const card = item.querySelector('.card');
  const rect = card.getBoundingClientRect();
  // Tamaño final de la card (con el zoom de 1.04 aunque la transición siga en curso)
  const k = reducedMotion.matches ? 1 : 1.04;
  const w = card.offsetWidth * k;
  const h = card.offsetHeight * k;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;

  const width = Math.min(Math.max(w, MIN_INFO_WIDTH), vw - 16);
  info.panel.style.width = `${width}px`;
  info.panel.style.minHeight = `${h}px`;
  const left = Math.min(Math.max(cx - width / 2, 8), vw - width - 8);
  const top = Math.min(Math.max(cy - h / 2, 8), Math.max(8, vh - info.panel.offsetHeight - 8));
  info.panel.style.left = `${left}px`;
  info.panel.style.top = `${top}px`;
}

function openInfo(index) {
  const product = products[index];
  if (!product) return;
  closeInfo(false);
  info.index = index;

  info.title.textContent = product.name;
  const description = (product.description || '').trim();
  info.desc.textContent = description || 'Descripción próximamente.';
  info.desc.classList.toggle('is-empty', !description);
  info.mrr.textContent = (product.mrr || '').trim() || '—';

  const item = infoItem();
  item.classList.add('is-info-open');
  item.querySelector('.card__info').setAttribute('aria-expanded', 'true');
  info.panel.hidden = false;
  placeInfo();
  info.close.focus({ preventScroll: true });
}

function closeInfo(returnFocus = true) {
  if (info.index < 0) return;
  const item = infoItem();
  const button = item && item.querySelector('.card__info');
  if (item) item.classList.remove('is-info-open');
  if (button) button.setAttribute('aria-expanded', 'false');
  info.panel.hidden = true;
  info.index = -1;
  if (returnFocus && button) button.focus({ preventScroll: true });
}

function toggleInfo(index) {
  if (info.index === index) closeInfo();
  else openInfo(index);
}

function bindInfo() {
  info.close.addEventListener('click', () => closeInfo());

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && info.index >= 0) closeInfo();
  });

  // Clic fuera del panel: se cierra (el clic en otra (i) abre la suya)
  document.addEventListener('pointerdown', (e) => {
    if (info.index < 0 || !(e.target instanceof Element)) return;
    if (info.panel.contains(e.target) || e.target.closest('.card__info')) return;
    closeInfo(false);
  });

  // Si el foco sale del panel con el teclado, también se cierra
  info.panel.addEventListener('focusout', (e) => {
    const next = e.relatedTarget;
    if (next instanceof Element && !info.panel.contains(next) && !next.closest('.card__info')) closeInfo(false);
  });

  window.addEventListener('resize', placeInfo);
  window.addEventListener('scroll', placeInfo, { passive: true });
}

/* --------------------------------------------------------------------------
   4. Hero: cada cierto tiempo una letra al azar se voltea de cabeza,
      se queda así un momento y vuelve. Lento y una por una.
   -------------------------------------------------------------------------- */

function splitHero(title) {
  const text = title.textContent.trim();
  title.setAttribute('aria-label', text);
  // Las letras se agrupan por palabra para que el título nunca se corte a media palabra
  const nodes = [];
  text.split(/\s+/).forEach((word, i) => {
    if (i) nodes.push(document.createTextNode(' '));
    const wrap = el('span', 'hero__word');
    wrap.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const span = el('span', 'hero__char');
      span.textContent = ch;
      wrap.append(span);
    }
    nodes.push(wrap);
  });
  title.replaceChildren(...nodes);
  return [...title.querySelectorAll('.hero__char')];
}

// El título se parte en letras justo antes del primer volteo: hasta entonces es un solo
// bloque de texto, que el navegador pinta de inmediato (y cuenta como LCP).
function flipLetters(title) {
  if (typeof Element.prototype.animate !== 'function') return;
  let chars = null;

  const FLIP = 1700;  // ms en voltearse
  const HOLD = 2600;  // ms de cabeza
  const total = FLIP * 2 + HOLD;
  const ease = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const busy = new Set();

  function flipOne() {
    const free = chars.filter((c) => !busy.has(c));
    const char = free[Math.floor(Math.random() * free.length)];
    if (!char) return;
    busy.add(char);
    const anim = char.animate([
      { transform: 'perspective(500px) rotateX(0deg)', easing: ease },
      { transform: 'perspective(500px) rotateX(180deg)', offset: FLIP / total },
      { transform: 'perspective(500px) rotateX(180deg)', offset: (FLIP + HOLD) / total, easing: ease },
      { transform: 'perspective(500px) rotateX(360deg)' },
    ], { duration: total });
    anim.finished.catch(() => {}).finally(() => busy.delete(char));
  }

  function tick() {
    if (!reducedMotion.matches && !document.hidden) {
      chars ??= splitHero(title);
      flipOne();
    }
    setTimeout(tick, 1500 + Math.random() * 1700);
  }

  setTimeout(tick, 2000); // después de la entrada
}

/* --------------------------------------------------------------------------
   5. Campo de estrellas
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
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      r: size / 2,
      depth,
      alpha: 0.16 + Math.random() * 0.42 + depth * 0.32,
      speed: 1.2 + depth * 5.5, // px/s: las grandes se mueven un poco más rápido
      twinkle: Math.random() < 0.28,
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
   6. Trabajos de cada servicio
   -------------------------------------------------------------------------- */

const IS_LOCAL = ['', 'localhost', '127.0.0.1'].includes(location.hostname);
const EMPTY_SLOTS = { renders: 3, websites: 2, leads: 3, maps: 2 };
const LINK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';

function emptyWork(text) {
  const frame = el('span', 'work__frame work__frame--empty');
  frame.textContent = text;
  return frame;
}

function workMedia({ title, media }) {
  if (/\.(mp4|webm)$/i.test(media)) {
    const video = el('video', 'work__media');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.controls = reducedMotion.matches; // sin reproducción automática, la persona decide
    video.setAttribute('aria-label', title);
    video.src = media;
    return video;
  }
  const img = el('img', 'work__media');
  img.alt = title;
  img.loading = 'lazy';
  img.decoding = 'async';
  img.src = media;
  return img;
}

function workItem(work) {
  const item = el('li');
  const box = el(work.url ? 'a' : 'div', 'work');
  if (work.url) {
    box.href = work.url;
    box.target = '_blank';
    box.rel = 'noopener noreferrer';
    box.setAttribute('aria-label', `${work.title} (se abre en otra pestaña)`);
  }

  const frame = el('span', 'work__frame');
  const media = workMedia(work);
  media.addEventListener('error', () => {
    if (IS_LOCAL) {
      frame.replaceWith(emptyWork(`No se encontró ${work.media}`));
      return;
    }
    const list = item.parentElement;
    item.remove();
    if (list && !list.children.length) list.hidden = true;
  }, { once: true });
  frame.append(media);

  const caption = el('span', 'work__caption');
  const title = el('span', 'work__title');
  title.textContent = work.title;
  if (work.url) title.insertAdjacentHTML('beforeend', LINK_ICON);
  caption.append(title);
  if (work.note) {
    const note = el('span', 'work__note');
    note.textContent = work.note;
    caption.append(note);
  }

  box.append(frame, caption);
  item.append(box);
  return item;
}

function renderWorks() {
  for (const list of document.querySelectorAll('[data-works]')) {
    const key = list.dataset.works;
    const works = (WORKS[key] || []).filter((w) => w.title && w.media);
    if (works.length) {
      list.replaceChildren(...works.map(workItem));
    } else if (IS_LOCAL) {
      list.replaceChildren(...Array.from({ length: EMPTY_SLOTS[key] }, () => {
        const item = el('li');
        item.append(emptyWork(`assets/works/${key}/`));
        return item;
      }));
    } else {
      continue;
    }
    list.hidden = false;
  }

  // Los videos solo se reproducen mientras están a la vista
  if (reducedMotion.matches) return;
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    }
  }, { threshold: 0.35 });
  document.querySelectorAll('video.work__media').forEach((v) => watcher.observe(v));
}

/* --------------------------------------------------------------------------
   Inicio
   -------------------------------------------------------------------------- */

document.getElementById('year').textContent = String(new Date().getFullYear());
bindCardEffects();
bindInfo();
flipLetters(document.getElementById('hero'));

renderWorks();

loadProducts().then((list) => {
  products = list;
  renderProducts();
});

// El fondo arranca cuando la página ya cargó, para no competir con el contenido
const startStarfield = () => starfield(document.getElementById('starfield'));
if (document.readyState === 'complete') startStarfield();
else window.addEventListener('load', startStarfield, { once: true });
