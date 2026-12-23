/* ==========================================================================
   Intragravity · wheel.js
   Rueda de cards. Adaptación a JavaScript puro de "Works Wheel" (ProfitizeBuild).

   Todo es un solo número, turn: 0 es el anillo con el título al centro, 1 es el
   tambor con la primera card al frente, y cada entero después es una card más.
   Una pasada por cuadro acerca turn al objetivo; con la rueda quieta, el bucle duerme.
   Gira con el scroll, arrastrando en vertical, con ↑ ↓ Inicio Fin y desde la lista.
   En los extremos el scroll vuelve a la página.
   ========================================================================== */

'use strict';

const WHEEL = {
  CARD_H: 0.38,        // alto de la card del frente, en relación con la rueda
  CARD_MAX_W: 0.34,    // ... y su ancho máximo
  CARD_MAX_W_NARROW: 0.6, // ... en pantallas angostas, donde el texto va debajo
  RATIO: 1000 / 690,
  STEP: 40,            // grados entre cards en el tambor
  DRUM: 2.22,          // radio del tambor, en altos de card
  LENS: 2.7,           // distancia de la perspectiva
  BOW: 1.82,           // arco que lleva a las vecinas hacia la izquierda
  RING_FIT: 0.47,      // radio exterior del anillo, en relación con el lado menor
  RING_FILL: 0.82,     // cuánto del círculo ocupan las cards
  CULL: 1.6,           // cards visibles a cada lado del frente
  UNITS: 900,          // px de scroll por card
  DRAG_SHARE: 0.45,    // arrastre por card, en altos de rueda
  SETTLE: 140,         // ms de silencio antes de asentarse
  EASE: 0.12,
  ENTER: 1100,         // ms de la entrada del anillo
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * root: elemento .wheel con .wheel__stage, .wheel__drum, .wheel__center, .wheel__detail y .wheel__index
 * items: [{ name, image, url, soon }] · onActive(item, detail): pinta el texto de la card del frente
 */
function createWheel(root, items, { reducedMotion, onActive }) {
  const stage = root.querySelector('.wheel__stage');
  const drum = root.querySelector('.wheel__drum');
  const center = root.querySelector('.wheel__center');
  const title = center.querySelector('.hero');
  const detail = root.querySelector('.wheel__detail');
  const index = root.querySelector('.wheel__index');
  const narrow = window.matchMedia('(max-width: 860px)');
  const count = items.length;
  const end = count; // última posición de turn

  let turn = 0;
  let target = 0;
  let active = -1;
  let size = null;
  let frame = 0;
  let then = 0;
  let enterAt = -1; // -1: sin entrada en curso
  let enter = 0;    // 1 = empieza a entrar, 0 = en su lugar

  const cards = items.map((item, i) => {
    const card = el(item.url ? 'a' : 'div', 'wcard');
    card.id = `${root.id}-card-${i}`;
    card.setAttribute('role', 'option');
    card.setAttribute('aria-label', item.name);
    if (item.url) {
      card.href = item.url;
      card.tabIndex = -1; // la rueda se recorre con las flechas; el enlace también está en el texto
      card.draggable = false;
      if (!item.url.startsWith('mailto:')) {
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }
    }

    const face = el('span', item.soon ? 'wcard__face wcard__face--soon' : 'wcard__face');
    const fallback = el('span', 'wcard__fallback');
    if (item.soon) {
      face.append(el('span', 'soon__dot'));
    } else {
      fallback.textContent = item.name.trim().charAt(0).toUpperCase();
      fallback.hidden = Boolean(item.image);
      if (item.image) {
        const img = new Image();
        img.className = 'wcard__img';
        img.alt = '';
        img.decoding = 'async';
        img.draggable = false;
        img.addEventListener('error', () => { img.remove(); fallback.hidden = false; }, { once: true });
        img.src = item.image;
        face.append(img);
      }
      face.append(fallback);
    }
    card.append(face);
    card.addEventListener('click', (e) => {
      if (Math.round(target) === i + 1) return; // al frente: se sigue el enlace
      e.preventDefault();
      to(i + 1);
    });
    drum.append(card);

    const li = el('li');
    const button = el('button');
    button.type = 'button';
    button.textContent = item.name;
    button.addEventListener('click', () => to(i + 1));
    li.append(button);
    index.append(li);
    return { card, face, button };
  });

  function measure() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) { size = null; return; }
    const W = WHEEL;
    const cardW = Math.min(h * W.CARD_H * W.RATIO, w * (narrow.matches ? W.CARD_MAX_W_NARROW : W.CARD_MAX_W));
    const cardH = cardW / W.RATIO;
    // El anillo se calcula aparte para que siempre quepa entero, con cualquier número de cards
    const n = Math.max(count, 5);
    const arc = 2 * Math.PI * W.RING_FILL / n;           // ancho de card / radio
    const outer = Math.hypot(1 + arc / W.RATIO / 2, arc / 2); // esquina más lejana / radio
    const ringR = (Math.min(w, h) * W.RING_FIT) / outer;
    const inner = ringR * (1 - arc / W.RATIO / 2);
    size = { ringR, ringScale: (ringR * arc) / cardW, drumR: cardH * W.DRUM, bow: cardH * W.BOW, h };

    root.style.setProperty('--card-w', `${cardW}px`);
    root.style.setProperty('--card-h', `${cardH}px`);
    root.style.setProperty('--inner', `${inner * 2}px`);
    const longest = Math.max(...title.dataset.text.split(' ').map((s) => s.length));
    title.style.fontSize = `${clamp((inner * 2 * 0.7) / (longest * 0.92), 13, 40)}px`;
    center.querySelector('.wheel__promise').hidden = inner * 2 < 160; // no cabe en pantallas muy bajas
    stage.style.perspective = `${cardH * W.LENS}px`;
  }

  function paint() {
    const { ringR, ringScale, drumR, bow } = size;
    const m = clamp(turn, 0, 1);
    const pos = Math.max(0, turn - 1);
    const spin = enter * -70;
    const radius = ringR * (1 - enter * 0.3);

    drum.style.transform = `translateZ(${-m * drumR}px)`;
    cards.forEach(({ card, face }, i) => {
      const d = i - pos;
      const deg = d * WHEEL.STEP;
      const shift = -bow * (1 - Math.cos((deg * Math.PI) / 180));
      card.style.transform =
        `translateX(${m * shift}px) rotateZ(${(1 - m) * (d * (360 / count) + spin)}deg)` +
        ` translateY(${-(1 - m) * radius}px) rotateX(${m * deg}deg) translateZ(${m * drumR}px)`;
      const hidden = m > 0.5 && Math.abs(d) > WHEEL.CULL;
      card.style.opacity = hidden ? '0' : String(1 - enter);
      card.style.visibility = hidden ? 'hidden' : '';
      card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
      face.style.transform = `scale(${lerp(ringScale, 1, m)})`;
    });

    const open = m > 0.5;
    center.style.opacity = String(clamp(1 - m * 1.6, 0, 1));
    center.style.visibility = open ? 'hidden' : '';
    // El texto se desvanece entre una card y la siguiente
    detail.style.opacity = String(open ? clamp(1 - Math.abs(pos - Math.round(pos)) * 2.6, 0, 1) * clamp(m * 2 - 1, 0, 1) : 0);
    detail.style.visibility = open ? '' : 'hidden';
    root.classList.toggle('is-open', open);

    setActive(open ? clamp(Math.round(pos), 0, count - 1) : -1);
  }

  function setActive(next) {
    if (next === active) return;
    active = next;
    cards.forEach(({ card, button }, i) => {
      card.setAttribute('aria-selected', String(i === active));
      if (i === active) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    if (active < 0) {
      stage.removeAttribute('aria-activedescendant');
      return;
    }
    stage.setAttribute('aria-activedescendant', cards[active].card.id);
    onActive(items[active], detail);
  }

  function step(now) {
    frame = 0;
    if (!size) return;
    const dt = then ? Math.min((now - then) / 1000, 0.1) : 1 / 60;
    then = now;
    const gap = target - turn;
    if (Math.abs(gap) < 0.0005) turn = target;
    else turn += gap * (reducedMotion.matches ? 1 : 1 - Math.pow(1 - WHEEL.EASE, dt * 60));

    if (enterAt >= 0) {
      const p = clamp((now - enterAt) / WHEEL.ENTER, 0, 1);
      enter = Math.pow(1 - p, 4);
      if (p === 1) { enterAt = -1; enter = 0; }
    }
    paint();
    if (turn !== target || enterAt >= 0) wake();
    else then = 0;
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  function to(next) {
    target = clamp(next, 0, end);
    wake();
  }

  /** Al soltar: se asienta en una card, al menos una más adelante en el sentido del gesto. */
  function settle(from, min) {
    const moved = target - from;
    const near = Math.round(target);
    if (moved > min) to(Math.max(near, from + 1));
    else if (moved < -min) to(Math.min(near, from - 1));
    else to(near);
  }

  // Scroll: solo se retiene con la rueda a la vista y mientras todavía tenga a dónde girar
  let settling = 0;
  let from = null;
  stage.addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const rect = stage.getBoundingClientRect();
    if (rect.top < -8 || rect.bottom > window.innerHeight + 8) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * size.h : e.deltaY;
    if ((dy > 0 && target >= end) || (dy < 0 && target <= 0) || !dy) return;
    e.preventDefault();
    if (from === null) from = Math.round(target);
    to(target + dy / WHEEL.UNITS);
    clearTimeout(settling);
    settling = setTimeout(() => {
      const start = from;
      from = null;
      settle(start, 0.04);
    }, WHEEL.SETTLE);
  }, { passive: false });

  // Arrastre (mouse o dedo)
  let drag = null;
  let dragged = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragged = false;
    drag = {
      id: e.pointerId, y: e.clientY, start: e.clientY, from: Math.round(target), moved: false,
      px: Math.max(stage.getBoundingClientRect().height * WHEEL.DRAG_SHARE, 1),
    };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved) {
      if (Math.abs(e.clientY - drag.start) < 4) return;
      drag.moved = true;
      dragged = true;
      stage.setPointerCapture(e.pointerId);
    }
    to(target + (drag.y - e.clientY) / drag.px);
    drag.y = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (!d.moved) return;
    settle(d.from, 0.1);
    setTimeout(() => { dragged = false; }, 0);
  });
  stage.addEventListener('pointercancel', () => {
    if (drag && drag.moved) to(Math.round(target));
    drag = null;
    dragged = false;
  });
  stage.addEventListener('click', (e) => {
    if (!dragged) return;
    dragged = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  stage.addEventListener('keydown', (e) => {
    const at = Math.round(target);
    if (e.key === 'ArrowDown') to(at + 1);
    else if (e.key === 'ArrowUp') to(at - 1);
    else if (e.key === 'Home' || e.key === 'Escape') to(0);
    else if (e.key === 'End') to(end);
    else if (e.key === 'Enter' && at >= 1) cards[at - 1].card.click();
    else return;
    e.preventDefault();
  });

  function resize() {
    measure();
    if (size) paint();
  }
  new ResizeObserver(resize).observe(stage);

  return {
    /** Muestra el anillo desde el principio, con su giro de entrada. */
    start() {
      turn = target = 0;
      then = 0;
      if (!reducedMotion.matches) {
        enter = 1;
        enterAt = performance.now();
      }
      resize();
      wake();
    },
    home: () => to(0),
    get atHome() { return target === 0; },
  };
}
