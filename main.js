/* ==========================================================================
   Intragravity · main.js
   1. Productos (configuración)
   2. Texto de la card del frente
   3. Categorías (la rueda vive en wheel.js; Servicios y Founder, en content.js)
   4. Hero: letras que se voltean
   5. Campo de estrellas (canvas)
   6. Trabajos de cada servicio (la lista vive en works.js)
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   1. PRODUCTOS por defecto.
   id: identificador fijo (minúsculas, sin espacios) · name: nombre visible
   url: a dónde lleva la card · image: imagen que cubre la card
   description y mrr: lo que se lee cuando la card está al frente
   Si en el servidor existe data/products.json,
   esa lista manda sobre esta.
   Con menos de 6 productos, la rueda termina con una card "Próximamente".
   -------------------------------------------------------------------------- */
const PRODUCTS = [
  { id: 'spark',          name: 'Spark',          url: 'https://spark.intragravity.cyou',         image: 'assets/covers/spark.svg',          description: 'Booking con IA. Un inventario, un calendario y un agente de atención al cliente. Nunca vuelvas a perder una reservación.', mrr: '0' },
  { id: 'prisma',         name: 'Prisma',         url: 'https://prisma.intragravity.cyou',        image: 'assets/covers/prisma.svg',         description: 'ERP, POS, CRM y agentes en un mismo lugar. Deja de pagar 15 softwares distintos. Software empresarial totalmente personalizado.', mrr: '0' },
  { id: 'padel-operator', name: 'Padel Operator', url: 'https://padelize.app', image: 'assets/covers/padel-operator.svg', description: 'Anteriormente llamado Padelize. Plataforma todo en uno para la gestión de tu club, con agentes de IA que captan tus reservas las 24 horas del día.', mrr: '0' },
  { id: 'proximavisita',  name: 'Próxima Visita', url: 'https://proximavisita.com',               image: 'assets/covers/proximavisita.svg',  description: 'Ads + agentes para bienes raíces en México.', mrr: '0' },
  { id: 'shotery',        name: 'Shotery',        url: 'https://shotery.com',                     image: 'assets/covers/shotery.svg',        description: 'Plataforma para ideación de contenido corto. Investiga a tu competencia, descubre qué hooks funcionan en tu nicho y crea tus guiones con neurociencia.', mrr: '0' },
];

const DATA_URL = 'data/products.json';

const MIN_SLOTS = 6; // con menos productos se agrega "Próximamente"

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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
   2. Texto de la card del frente: nombre, descripción, MRR, lista y enlace
   -------------------------------------------------------------------------- */

const LINK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';

function textEl(tag, className, text) {
  const node = el(tag, className);
  node.textContent = text;
  return node;
}

function renderDetail(item, detail) {
  const nodes = [textEl('h3', 'detail__name', item.name)];
  const description = (item.description || '').trim();
  nodes.push(textEl('p', 'detail__desc', description || 'Descripción próximamente.'));

  if (item.isProduct) {
    const mrr = el('p', 'detail__mrr');
    mrr.append(textEl('span', 'detail__label', 'MRR'), textEl('span', 'detail__value', String(item.mrr ?? '').trim() || '—'));
    nodes.push(mrr);
  }

  if (item.list && item.list.length) {
    const list = el('ul', 'detail__list');
    for (const { text, done } of item.list) {
      const li = textEl('li', done ? 'is-done' : '', text);
      if (done) li.append(textEl('span', 'visually-hidden', ' (cumplida)'));
      list.append(li);
    }
    nodes.push(list);
  }

  if (item.gallery && item.gallery.length) {
    const open = textEl('button', 'detail__link', 'Ver cuadros');
    open.type = 'button';
    open.addEventListener('click', () => openGallery(item));
    nodes.push(open);
  }

  if (item.url) {
    const link = textEl('a', 'detail__link', item.cta || `Abrir ${item.name}`);
    link.href = item.url;
    if (!item.url.startsWith('mailto:')) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.insertAdjacentHTML('beforeend', LINK_ICON);
      link.append(textEl('span', 'visually-hidden', ' (se abre en otra pestaña)'));
    }
    nodes.push(link);
  }
  detail.replaceChildren(...nodes);
}

function openGallery({ name, gallery }) {
  const dialog = document.getElementById('gallery');
  document.getElementById('gallery-title').textContent = name;
  dialog.querySelector('.gallery__grid').replaceChildren(...gallery.map(({ image, title, author }) => {
    const figure = el('figure', 'gallery__item');
    const img = el('img');
    img.src = image;
    img.alt = [title, author].filter(Boolean).join(', ');
    img.loading = 'lazy';
    figure.append(img, textEl('figcaption', '', img.alt));
    return figure;
  }));
  dialog.showModal();
}

/* --------------------------------------------------------------------------
   3. Categorías: Software, Servicios y Founder. Cada una es una rueda.
   Elegir la categoría activa otra vez regresa al anillo.
   -------------------------------------------------------------------------- */

const wheels = {};

function addWheel(id, items) {
  const root = document.getElementById(id);
  wheels[id] = createWheel(root, items, { reducedMotion, onActive: renderDetail });
  if (!root.hidden) wheels[id].start();
}

function bindTabs() {
  const tabs = [...document.querySelectorAll('.tab')];

  function select(tab) {
    const id = tab.getAttribute('aria-controls');
    if (tab.getAttribute('aria-selected') === 'true') {
      if (wheels[id]) wheels[id].home();
      return;
    }
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
    }
    if (wheels[id]) wheels[id].start();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!move) return;
      e.preventDefault();
      const next = tabs[(i + move + tabs.length) % tabs.length];
      next.focus();
      select(next);
    });
  });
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
    if (!reducedMotion.matches && !document.hidden && title.checkVisibility({ visibilityProperty: true })) {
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
bindTabs();
addWheel('soluciones', SERVICES);
addWheel('founder', FOUNDER);
document.querySelectorAll('.hero').forEach(flipLetters);

renderWorks();

loadProducts().then((list) => {
  const items = list.map((p) => ({ ...p, isProduct: true }));
  if (items.length < MIN_SLOTS) {
    items.push({ name: 'Próximamente', description: 'El siguiente producto de la fábrica.', soon: true });
  }
  addWheel('software', items);
});

// El fondo arranca cuando la página ya cargó, para no competir con el contenido
const startStarfield = () => starfield(document.getElementById('starfield'));
if (document.readyState === 'complete') startStarfield();
else window.addEventListener('load', startStarfield, { once: true });
