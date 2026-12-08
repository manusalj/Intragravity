/* ==========================================================================
   Intragravity · main.js
   1. Productos (configuración)
   2. Render de cards
   3. Efectos de hover / foco (ondas y brillo)
   4. Editor (lápiz)
   5. Hero: letras que se voltean
   6. Campo de estrellas (canvas)
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   1. PRODUCTOS por defecto.
   id: identificador fijo (minúsculas, sin espacios) · name: nombre visible
   url: a dónde lleva la card · image: imagen que cubre la card
   Si en el servidor existe data/products.json (se crea al editar con el lápiz),
   esa lista manda sobre esta.
   Con menos de 6 productos, los huecos se rellenan con "Próximamente".
   -------------------------------------------------------------------------- */
const PRODUCTS = [
  { id: 'spark',          name: 'Spark',          url: 'https://spark.intragravity.cyou',         image: 'assets/covers/spark.svg' },
  { id: 'prisma',         name: 'Prisma',         url: 'https://prisma.intragravity.cyou',        image: 'assets/covers/prisma.svg' },
  { id: 'padel-operator', name: 'Padel Operator', url: 'https://padeloperator.intragravity.cyou', image: 'assets/covers/padel-operator.svg' },
  { id: 'visitrush',      name: 'VisitRush',      url: 'https://visitrush.intragravity.cyou',     image: 'assets/covers/visitrush.svg' },
  { id: 'shotery',        name: 'Shotery',        url: 'https://shotery.com',                     image: 'assets/covers/shotery.svg' },
];

const DATA_URL = 'data/products.json';
const API = { products: 'api/products', images: 'api/images' };

const MIN_SLOTS = 6;          // 3 × 2 en desktop
const CARDS_DELAY = 260;      // ms en que empiezan a entrar las cards
const CARDS_STAGGER = 80;     // ms entre card y card

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const grid = document.getElementById('product-grid');
let products = PRODUCTS.map((p) => ({ ...p }));

const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>';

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

function editButton(product, index) {
  const button = el('button', 'card__edit');
  button.type = 'button';
  button.dataset.index = String(index);
  button.setAttribute('aria-label', `Editar ${product.name}`);
  button.title = 'Editar';
  button.innerHTML = PENCIL;
  return button;
}

function fillProductItem(item, product, index) {
  item.replaceChildren(productCard(product), editButton(product, index));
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
    const button = e.target instanceof Element && e.target.closest('.card__edit');
    if (button) openEditor(Number(button.dataset.index));
  });
}

/* --------------------------------------------------------------------------
   4. Editor: cambia imagen, nombre y URL y lo guarda en el servidor
   -------------------------------------------------------------------------- */

const editor = {
  dialog: document.getElementById('editor'),
  form: document.getElementById('editor-form'),
  drop: document.getElementById('editor-drop'),
  preview: document.getElementById('editor-preview'),
  file: document.getElementById('editor-file'),
  name: document.getElementById('editor-name'),
  url: document.getElementById('editor-url'),
  status: document.getElementById('editor-status'),
  save: document.getElementById('editor-save'),
  index: -1,
  image: null, // data URL de la imagen nueva, si se eligió una
};

function setStatus(message, isError = false) {
  editor.status.textContent = message;
  editor.status.classList.toggle('is-error', isError);
}

function openEditor(index) {
  const product = products[index];
  if (!product) return;
  editor.index = index;
  editor.image = null;
  editor.name.value = product.name;
  editor.url.value = product.url;
  editor.file.value = '';
  if (product.image) editor.preview.src = product.image;
  else editor.preview.removeAttribute('src');
  setStatus('');
  editor.save.disabled = false;
  editor.dialog.showModal();
}

// Redimensiona en el navegador (máx. 1600 px) y convierte a WebP, o a JPEG si no hay WebP
async function prepareImage(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      image.src = src;
    });
    const w0 = img.naturalWidth || 1600;
    const h0 = img.naturalHeight || 984;
    const scale = Math.min(1, 1600 / w0, 1600 / h0);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w0 * scale));
    canvas.height = Math.max(1, Math.round(h0 * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL('image/webp', 0.86);
    if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/jpeg', 0.88);
    return data;
  } finally {
    URL.revokeObjectURL(src);
  }
}

async function pickImage(file) {
  try {
    setStatus('Preparando imagen…');
    editor.image = await prepareImage(file);
    editor.preview.src = editor.image;
    setStatus('');
  } catch (err) {
    setStatus(err.message, true);
  }
}

async function api(path, method, body) {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

async function saveEditor(e) {
  e.preventDefault();
  if (!editor.form.reportValidity()) return;

  const current = products[editor.index];
  editor.save.disabled = true;
  setStatus('Guardando…');

  try {
    let image = current.image;
    if (editor.image) {
      ({ image } = await api(API.images, 'POST', { id: current.id, data: editor.image }));
    }
    const next = products.map((p, i) => (i === editor.index
      ? { ...p, name: editor.name.value.trim(), url: editor.url.value.trim(), image }
      : p));
    const saved = await api(API.products, 'PUT', next);
    products = saved.products;

    const item = grid.children[editor.index];
    fillProductItem(item, products[editor.index], editor.index);
    editor.dialog.close();
  } catch (err) {
    const offline = err instanceof TypeError; // fetch sin servidor
    setStatus(offline ? 'No hay conexión con el servidor de edición.' : err.message, true);
    editor.save.disabled = false;
  }
}

function bindEditor() {
  editor.form.addEventListener('submit', saveEditor);
  editor.file.addEventListener('change', () => pickImage(editor.file.files[0]));

  editor.dialog.addEventListener('click', (e) => {
    if (e.target === editor.dialog || (e.target instanceof Element && e.target.closest('[data-close]'))) {
      editor.dialog.close();
    }
  });

  // Arrastrar y soltar una imagen sobre la vista previa
  ['dragenter', 'dragover'].forEach((type) => editor.drop.addEventListener(type, (e) => {
    e.preventDefault();
    editor.drop.classList.add('is-dragging');
  }));
  ['dragleave', 'drop'].forEach((type) => editor.drop.addEventListener(type, () => {
    editor.drop.classList.remove('is-dragging');
  }));
  editor.drop.addEventListener('drop', (e) => {
    e.preventDefault();
    pickImage(e.dataTransfer.files[0]);
  });
}

/* --------------------------------------------------------------------------
   5. Hero: cada cierto tiempo una letra al azar se voltea de cabeza,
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

function flipLetters(chars) {
  if (!chars.length || typeof Element.prototype.animate !== 'function') return;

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
    if (!reducedMotion.matches && !document.hidden) flipOne();
    setTimeout(tick, 1500 + Math.random() * 1700);
  }

  setTimeout(tick, 2000); // después de la entrada
}

/* --------------------------------------------------------------------------
   6. Campo de estrellas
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
   Inicio
   -------------------------------------------------------------------------- */

document.getElementById('year').textContent = String(new Date().getFullYear());
bindCardEffects();
bindEditor();
flipLetters(splitHero(document.getElementById('hero')));

loadProducts().then((list) => {
  products = list;
  renderProducts();
});

// El fondo arranca cuando la página ya cargó, para no competir con el contenido
const startStarfield = () => starfield(document.getElementById('starfield'));
if (document.readyState === 'complete') startStarfield();
else window.addEventListener('load', startStarfield, { once: true });
