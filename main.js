/* ============================================================
   Intragravity — main.js
   Configuración de productos, renderizado de la cuadrícula,
   entrada escalonada de la página, efectos hover (ondas) y
   fondo canvas animado.
   ============================================================ */

/* ------------------------------------------------------------
   1. CONFIGURACIÓN DE PRODUCTOS (editar aquí)
   ------------------------------------------------------------
   Cada producto define: nombre, ruta del logo y URL de redirección.
   Las webs son nombre.intragravity.cyou (excepto shotery.com).
   Cuando compréis los .com definitivos, cambiad solo el campo `url`.
   Si añadís/borráis productos, la card "PRÓXIMAMENTE" se gestiona sola:
   - 6 o más productos → no se muestra.
   - menos de 6 → se rellenan los huecos de la última fila.
   ------------------------------------------------------------ */
const PRODUCTS = [
  { name: 'Spark', logo: 'assets/logos/spark.svg', url: 'https://spark.intragravity.cyou' },
  { name: 'Prisma', logo: 'assets/logos/prisma.svg', url: 'https://prisma.intragravity.cyou' },
  { name: 'Padel Operator', logo: 'assets/logos/padel-operator.svg', url: 'https://padeloperator.intragravity.cyou' },
  { name: 'VisitRush', logo: 'assets/logos/visitrush.svg', url: 'https://visitrush.intragravity.cyou' },
  { name: 'Shotery', logo: 'assets/logos/shotery.svg', url: 'https://shotery.com' },
];

const TOTAL_SLOTS = 6;          // slots de la cuadrícula (3 columnas × 2 filas)
const COLUMNS_DESKTOP = 3;      // para rellenar la última fila
const COMING_SOON_NAME = 'PRÓXIMAMENTE';

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_MOBILE = window.matchMedia('(max-width: 600px)').matches;

/* ------------------------------------------------------------
   Utilidades
   ------------------------------------------------------------ */
const rand = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

function initialOf(name) {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/* ------------------------------------------------------------
   Render de cards desde la configuración
   ------------------------------------------------------------ */
const grid = document.getElementById('grid');

function comingSoonCount() {
  const len = PRODUCTS.length;
  if (len >= TOTAL_SLOTS) return 0;
  const occupied = len % COLUMNS_DESKTOP;
  return occupied === 0 ? 0 : COLUMNS_DESKTOP - occupied;
}

function createComingSoonCard() {
  const card = document.createElement('li');
  card.className = 'card card-coming-soon';
  card.role = 'listitem';
  card.ariaLabel = 'Próximamente';

  const dot = document.createElement('span');
  dot.className = 'coming-dot';
  dot.setAttribute('aria-hidden', 'true');

  const title = document.createElement('p');
  title.className = 'coming-title';
  title.textContent = COMING_SOON_NAME;

  card.appendChild(dot);
  card.appendChild(title);
  return card;
}

function createCardElement(product) {
  const card = document.createElement('li');
  card.className = 'card';
  card.role = 'listitem';
  card.tabIndex = 0;
  card.ariaLabel = product.name;

  const link = document.createElement('a');
  link.className = 'card-link';
  link.href = product.url;
  link.target = '_self'; // misma pestaña
  link.rel = 'noopener';

  const wrap = document.createElement('div');
  wrap.className = 'card-logo-wrap';

  const img = document.createElement('img');
  img.className = 'card-logo';
  img.src = product.logo;
  img.alt = `${product.name} — logo`;
  img.width = 160;
  img.height = 160;
  img.loading = 'lazy';
  img.decoding = 'async';

  const fallback = document.createElement('div');
  fallback.className = 'logo-fallback';
  fallback.textContent = initialOf(product.name);
  fallback.setAttribute('aria-hidden', 'true');

  img.addEventListener('error', () => {
    img.hidden = true;
    fallback.hidden = false;
  });

  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = product.name;

  wrap.appendChild(img);
  wrap.appendChild(fallback);
  link.appendChild(wrap);
  link.appendChild(title);
  card.appendChild(link);

  if (!REDUCED_MOTION) {
    const glow = document.createElement('div');
    glow.className = 'card-glow';
    card.appendChild(glow);

    const onMove = (ev) => {
      const rect = card.getBoundingClientRect();
      const x = ev.clientX - rect.left;
      const y = ev.clientY - rect.top;
      card.style.setProperty('--x', `${x}px`);
      card.style.setProperty('--y', `${y}px`);
      glow.style.left = `${x}px`;
      glow.style.top = `${y}px`;
    };

    link.addEventListener('mousemove', onMove);

    link.addEventListener('mouseenter', () => {
      glow.style.opacity = '0.55';
      const rect = card.getBoundingClientRect();
      spawnWaves(card, { x: rect.width / 2, y: rect.height / 2 });
    });

    link.addEventListener('mouseleave', () => {
      glow.style.opacity = '0';
    });
  }

  /* Teclado: onda al centro al enfocar la card */
  link.addEventListener('focusin', () => {
    if (!REDUCED_MOTION) {
      const rect = card.getBoundingClientRect();
      spawnWaves(card, { x: rect.width / 2, y: rect.height / 2 });
    }
  });

  return card;
}

function renderGrid() {
  grid.innerHTML = '';
  const visible = PRODUCTS.slice(0, TOTAL_SLOTS);
  const soon = comingSoonCount();

  [...visible, ...Array(soon).fill(null)].forEach((product) => {
    const el = product ? createCardElement(product) : createComingSoonCard();
    grid.appendChild(el);
  });
}

/* ------------------------------------------------------------
   Ondas de onda gravitacional originadas en el cursor (o al centro)
   ------------------------------------------------------------ */
function spawnWaves(origin, { x, y }) {
  const rect = origin.getBoundingClientRect();
  // base de 4 px de ancho (wave-1); escala para cubrir la diagonal de la card
  const cover = Math.hypot(rect.width, rect.height) / 4;

  const waves = [
    { cls: 'card-wave card-wave-1', opacity: 0.34, delay: 0 },
    { cls: 'card-wave card-wave-2', opacity: 0.16, delay: 120 },
  ];

  waves.forEach(({ cls, opacity, delay }) => {
    const wave = document.createElement('div');
    wave.className = cls;
    wave.style.left = `${x}px`;
    wave.style.top = `${y}px`;
    wave.style.opacity = String(opacity);
    wave.style.transform = `translate(-50%, -50%) scale(0)`;
    origin.appendChild(wave);

    // arranca la animación en el siguiente frame
    requestAnimationFrame(() => {
      wave.style.transition = 'transform 700ms ease-out, opacity 700ms ease-out';
      wave.style.transform = `translate(-50%, -50%) scale(${cover})`;
      wave.style.opacity = '0';
    });

    setTimeout(() => wave.remove(), 900 + delay);
  });
}

/* ------------------------------------------------------------
   Entrada de la página: logo → título → cards con stagger de 80ms
   ------------------------------------------------------------ */
function playEntry() {
  const logoImg = document.querySelector('.logo-link img');
  const sectionTitle = document.getElementById('section-title');
  const decorLine = document.querySelector('.decor-line');
  const cards = Array.from(grid.querySelectorAll('.card'));

  if (logoImg) logoImg.classList.add('is-visible');

  setTimeout(() => {
    if (decorLine) decorLine.classList.add('is-visible');
    if (sectionTitle) sectionTitle.classList.add('is-visible');
  }, 150);

  cards.forEach((card, index) => {
    setTimeout(() => {
      card.classList.add('is-visible');
    }, 300 + index * 80);
  });
}

/* ------------------------------------------------------------
   Año en el footer
   ------------------------------------------------------------ */
document.getElementById('year').textContent = new Date().getFullYear();

/* ------------------------------------------------------------
   Fondo animado: partículas, parallax sutil y estrella fugaz
   ------------------------------------------------------------ */
function initCanvas() {
  const canvas = document.getElementById('bg');
  const ctx = canvas.getContext('2d');

  let dpr = window.devicePixelRatio || 1;
  let width = 0;
  let height = 0;
  let particles = [];
  let mouse = { x: null, y: null };
  let parallaxX = 0;
  let parallaxY = 0;
  let targetParallaxX = 0;
  let targetParallaxY = 0;
  let running = true;
  let rafId = null;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let shootingStar = null;
  let nextStarTime = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    width = rect.width;
    height = rect.height;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  function newParticle() {
    const size = 0.5 + Math.random() * 1.3; // 0.5 a 1.8 px
    const depth = size / 1.8; // más grande = más rápido y más parallax
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.10 * depth,
      vy: (Math.random() - 0.5) * 0.10 * depth,
      size,
      opacity: 0.25 + Math.random() * 0.65,
      twinkle: Math.random() < 0.4,
      twinkleSpeed: 0.0012 + Math.random() * 0.003,
      twinkleOffset: Math.random() * Math.PI * 2,
    };
  }

  function initParticles() {
    const count = IS_MOBILE ? randInt(60, 100) : randInt(150, 250);
    particles = Array.from({ length: count }, newParticle);
  }

  function spawnShootingStar() {
    const margin = 40;
    const edge = randInt(0, 3);
    let sx, sy, ex, ey;
    if (edge === 0) { sx = rand(0, width); sy = -margin; }
    else if (edge === 1) { sx = width + margin; sy = rand(0, height); }
    else if (edge === 2) { sx = rand(0, width); sy = height + margin; }
    else { sx = -margin; sy = rand(0, height); }

    ex = width - sx + rand(-180, 180);
    ey = height - sy + rand(-180, 180);
    ex = Math.max(-100, Math.min(width + 100, ex));
    ey = Math.max(-100, Math.min(height + 100, ey));

    const dx = ex - sx;
    const dy = ey - sy;
    const dist = Math.hypot(dx, dy);

    shootingStar = {
      x: sx,
      y: sy,
      dirX: dx / dist,
      dirY: dy / dist,
      dist,
      start: performance.now(),
      duration: rand(600, 900),
      length: rand(140, 300),
      amber: Math.random() < 0.25,
    };
    nextStarTime = performance.now() + rand(12000, 35000);
  }

  function drawShootingStar(now) {
    if (!shootingStar) {
      if (now >= nextStarTime) spawnShootingStar();
      return;
    }

    const s = shootingStar;
    const elapsed = now - s.start;
    const t = Math.min(elapsed / s.duration, 1);
    const x = s.x + s.dirX * s.dist * t;
    const y = s.y + s.dirY * s.dist * t;

    if (t >= 1) {
      shootingStar = null;
      return;
    }

    const base = s.amber ? 'rgba(232, 180, 106,' : 'rgba(237, 235, 230,';

    // cabeza brillante
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = base + '0.95)';
    ctx.fill();

    // estela que se desvanece
    const gx = x - s.dirX * s.length;
    const gy = y - s.dirY * s.length;
    const grad = ctx.createLinearGradient(gx, gy, x, y);
    grad.addColorStop(0, base + '0)');
    grad.addColorStop(1, base + '0.5)');
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function loop(now) {
    if (!running) {
      rafId = requestAnimationFrame(loop);
      return;
    }

    ctx.clearRect(0, 0, width, height);

    // parallax muy sutil con el ratón (máximo ~12 px)
    targetParallaxX = mouse.x != null ? (mouse.x / width - 0.5) * 12 : 0;
    targetParallaxY = mouse.y != null ? (mouse.y / height - 0.5) * 12 : 0;
    parallaxX += (targetParallaxX - parallaxX) * 0.08;
    parallaxY += (targetParallaxY - parallaxY) * 0.08;

    if (!reduced) {
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x += width;
        if (p.x > width) p.x -= width;
        if (p.y < 0) p.y += height;
        if (p.y > height) p.y -= height;

        if (p.twinkle) {
          p.opacity =
            0.3 +
            0.55 *
              (0.5 + 0.5 * Math.sin(now * p.twinkleSpeed + p.twinkleOffset));
        }
      }
    }

    ctx.save();
    ctx.translate(parallaxX, parallaxY);

    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(237, 235, 230, ${p.opacity})`;
      ctx.fill();
    }

    if (!reduced) {
      drawShootingStar(now);
    }

    ctx.restore();

    rafId = requestAnimationFrame(loop);
  }

  function pause() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function resume() {
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (ev) => {
    mouse.x = ev.clientX;
    mouse.y = ev.clientY;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else resume();
  });

  resize();
  rafId = requestAnimationFrame(loop);
}

/* ------------------------------------------------------------
   Inicialización
   ------------------------------------------------------------ */
document.addEventListener('DOMContentLoaded', async () => {
  await document.fonts.ready; // evita desplazamiento de texto (CLS)
  renderGrid();
  playEntry();
  initCanvas();
});
