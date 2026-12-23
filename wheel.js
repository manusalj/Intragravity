/* ==========================================================================
   Intragravity · wheel.js
   Ruedas de cards. Adaptación a JavaScript puro de "Works Wheel" (ProfitizeBuild).

   createWheel  una rueda. Su estado es un número, turn: 0 es el anillo con el título
                al centro, 1 es la primera card al frente, y cada entero, una card más.
   createRide   encadena las ruedas con el scroll normal de la página: al terminar una,
                se pliega hacia el centro y de ahí mismo nace la siguiente.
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
  RING_FIT: 0.44,      // radio exterior del anillo, en relación con el lado menor
  RING_FILL: 0.82,     // cuánto del círculo ocupan las cards
  CULL: 1.6,           // cards visibles a cada lado del frente
  SCROLL: 460,         // px de scroll por card
  DRAG_SHARE: 0.45,    // arrastre por card, en altos de rueda
  SETTLE: 140,         // ms de silencio antes de asentarse
  EASE: 0.12,
  ENTER: 1100,         // ms de la entrada del primer anillo
  PASS: 1150,          // ms mínimos de la transición entre ruedas
  FOLD_SPIN: 150,      // grados que gira una rueda al plegarse
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * root: elemento .wheel con .wheel__stage, .wheel__drum, .wheel__center, .wheel__detail y .wheel__index
 * nav: lista lateral de la categoría · onPick(turn): se eligió una card
 * items: [{ name, image, url, soon }] · onActive(item, detail): pinta el texto de la card del frente
 */
function createWheel(root, items, { nav, reducedMotion, onActive, onPick }) {
  const stage = root.querySelector('.wheel__stage');
  const drum = root.querySelector('.wheel__drum');
  const center = root.querySelector('.wheel__center');
  const title = center.querySelector('.hero');
  const detail = root.querySelector('.wheel__detail');
  const index = root.querySelector('.wheel__index');
  const narrow = window.matchMedia('(max-width: 860px) and (orientation: portrait)');
  const count = items.length;

  let turn = 0;
  let active = -1;
  let size = null;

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
      if (active === i) return; // al frente: se sigue el enlace
      e.preventDefault();
      onPick(i + 1);
    });
    drum.append(card);

    const buttons = [index, nav].map((list) => {
      const li = el('li');
      const button = el('button');
      button.type = 'button';
      button.textContent = item.name;
      button.addEventListener('click', () => onPick(i + 1));
      li.append(button);
      list.append(li);
      return button;
    });
    return { card, face, buttons };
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
    // ... y sin tocar la navegación lateral (en vertical, el CSS ya le reserva su riel)
    const free = narrow.matches ? Infinity : nav.closest('.side').offsetLeft - w / 2 - 16;
    const ringR = Math.min(Math.min(w, h) * W.RING_FIT, Math.max(free, 90)) / outer;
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

  /**
   * fold: 0 = rueda en su lugar, 1 = plegada en el centro · dir: sentido del giro al plegarse
   * intro: primera entrada, con el título siempre a la vista
   */
  function paint(next, fold = 0, dir = 1, intro = false) {
    turn = next;
    if (!size) return;
    const { ringR, ringScale, drumR, bow } = size;
    const still = reducedMotion.matches; // sin movimiento, la transición es solo un fundido
    const k = still ? 0 : smooth(fold);
    const opened = clamp(turn, 0, 1);
    const m = still ? opened : opened * (1 - smooth(clamp(fold * 1.5, 0, 1)));
    const pos = Math.max(0, turn - 1);
    const spin = k * dir * WHEEL.FOLD_SPIN;
    const radius = ringR * (1 - k);
    const fade = 1 - clamp((fold - 0.6) / 0.4, 0, 1);

    drum.style.transform = `translateZ(${-m * drumR}px)`;
    cards.forEach(({ card, face }, i) => {
      const d = i - pos;
      const deg = d * WHEEL.STEP;
      const shift = -bow * (1 - Math.cos((deg * Math.PI) / 180));
      card.style.transform =
        `translateX(${m * shift}px) rotateZ(${(1 - m) * (d * (360 / count)) + spin}deg)` +
        ` translateY(${-(1 - m) * radius}px) rotateX(${m * deg}deg) translateZ(${m * drumR}px)`;
      const opacity = fade * (Math.abs(d) > WHEEL.CULL ? clamp(1 - m * 2, 0, 1) : 1);
      card.style.opacity = String(opacity);
      card.style.visibility = opacity ? '' : 'hidden';
      card.style.zIndex = String(Math.round(100 - Math.abs(d) * 2));
      face.style.transform = `scale(${lerp(ringScale, 1, m) * (1 - k * 0.8)})`;
    });

    const open = opened > 0.5;
    const titleFade = intro ? 1 : clamp(1 - fold * 2.5, 0, 1);
    center.style.opacity = String(clamp(1 - opened * 1.6, 0, 1) * titleFade);
    center.style.scale = String(intro || still ? 1 : 1 - k * 0.3);
    center.style.visibility = open ? 'hidden' : '';
    // El texto se desvanece entre una card y la siguiente, y al empezar a plegarse
    detail.style.opacity = String(open ? clamp(1 - Math.abs(pos - Math.round(pos)) * 2.6, 0, 1) * clamp(opened * 2 - 1, 0, 1) * clamp(1 - fold * 4, 0, 1) : 0);
    detail.style.visibility = open ? '' : 'hidden';
    root.classList.toggle('is-open', open);
    root.classList.toggle('is-folding', fold > 0.05 && !intro);

    setActive(open ? clamp(Math.round(pos), 0, count - 1) : -1);
  }

  function setActive(next) {
    if (next === active) return;
    active = next;
    cards.forEach(({ card, buttons }, i) => {
      card.setAttribute('aria-selected', String(i === active));
      for (const button of buttons) {
        if (i === active) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
    });
    if (active < 0) {
      stage.removeAttribute('aria-activedescendant');
      return;
    }
    stage.setAttribute('aria-activedescendant', cards[active].card.id);
    onActive(items[active], detail);
  }

  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && active >= 0) cards[active].card.click();
  });

  return {
    root,
    stage,
    count,
    measure,
    paint,
    get turn() { return turn; },
    show(on) {
      root.classList.toggle('is-shown', on);
      root.inert = !on;
    },
  };
}

/**
 * Recorrido continuo. pos es la posición en toda la página: cada rueda ocupa sus cards
 * y entre una y otra hay un tramo de 1 para la transición.
 * track: elemento alto que da el scroll · onWheel(i): cambió la rueda a la vista
 * onPull(0..1): fuerza de la transición, para el destello y las estrellas
 */
function createRide(track, wheels, { reducedMotion, onWheel, onPull }) {
  const starts = [];
  let total = 0;
  for (const w of wheels) {
    starts.push(total);
    total += w.count + 1;
  }
  const end = total - 1; // la última rueda no tiene transición de salida
  track.style.setProperty('--ride', `${end * WHEEL.SCROLL}px`);

  let pos = 0;
  let target = 0;
  let settled = 0;  // última parada
  let shown = -1;
  let frame = 0;
  let then = 0;
  let jump = null;  // salto directo entre ruedas lejanas: { a, turnA, b, turnB, start }
  let introAt = -1;
  let held = false; // dedo o mouse sosteniendo la página
  let timer = 0;

  const last = wheels.length - 1;
  function locate(p) {
    let i = last;
    while (i > 0 && p < starts[i]) i -= 1;
    const local = p - starts[i];
    const { count } = wheels[i];
    return local > count ? { i, turn: count, pass: local - count } : { i, turn: local, pass: 0 };
  }
  const wheelAt = (p) => {
    const { i, pass } = locate(p);
    return pass > 0.5 ? i + 1 : i;
  };

  function show(...visible) {
    wheels.forEach((w, i) => w.show(visible.includes(i)));
  }

  function setWheel(i) {
    if (i === shown) return;
    shown = i;
    onWheel(i);
  }

  // Primera mitad: a se pliega. Segunda: b nace del mismo punto, girando en el mismo sentido.
  function paintPass(a, turnA, b, turnB, t) {
    const dir = b > a ? 1 : -1;
    show(a, b);
    wheels[a].paint(turnA, clamp(t / 0.54, 0, 1), dir);
    wheels[b].paint(turnB, 1 - clamp((t - 0.46) / 0.54, 0, 1), -dir);
    onPull(reducedMotion.matches ? 0 : Math.sin(Math.PI * t) ** 2, t);
    setWheel(t < 0.5 ? a : b);
  }

  function paint(now) {
    if (jump) {
      paintPass(jump.a, jump.turnA, jump.b, jump.turnB, clamp((now - jump.start) / WHEEL.PASS, 0, 1));
      return;
    }
    const { i, turn, pass } = locate(pos);
    if (pass) {
      paintPass(i, turn, i + 1, 0, pass);
      return;
    }
    let fold = 0;
    if (introAt >= 0) {
      const p = clamp((now - introAt) / WHEEL.ENTER, 0, 1);
      fold = (1 - p) ** 3 * 0.9;
      if (p === 1) introAt = -1;
    }
    show(i);
    wheels[i].paint(turn, fold, -1, fold > 0);
    onPull(0, 0);
    setWheel(i);
  }

  function advance(now, dt) {
    if (jump) {
      if (now - jump.start < WHEEL.PASS) return;
      pos = starts[jump.b] + jump.turnB;
      jump = null;
    }
    const gap = target - pos;
    if (reducedMotion.matches || Math.abs(gap) < 0.0005) {
      pos = target;
      return;
    }
    const dir = Math.sign(gap);
    const ahead = locate(pos + dir * 1e-4);
    const a = wheelAt(pos);
    const b = wheelAt(target);
    if (!ahead.pass && a !== b && Math.abs(gap) > 2.5) {
      const local = Math.round(clamp(target - starts[b], 0, wheels[b].count));
      jump = { a, turnA: clamp(pos - starts[a], 0, wheels[a].count), b, turnB: local, start: now };
      return;
    }
    let move = Math.abs(gap) * (1 - (1 - WHEEL.EASE) ** (dt * 60));
    if (ahead.pass) move = Math.min(move, (dt * 1000) / WHEEL.PASS);
    // No se salta la frontera de la transición: ahí cambia la velocidad
    const base = starts[ahead.i] + (ahead.pass ? wheels[ahead.i].count : 0);
    const edge = dir > 0 ? base + (ahead.pass ? 1 : wheels[ahead.i].count) : base;
    pos += dir * Math.min(move, Math.max(Math.abs(edge - pos), 1e-4));
  }

  function step(now) {
    frame = 0;
    const dt = then ? Math.min((now - then) / 1000, 0.1) : 1 / 60;
    then = now;
    advance(now, dt);
    paint(now);
    if (pos !== target || jump || introAt >= 0) wake();
    else then = 0;
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  /* --- Scroll: la posición de la página es el objetivo; al quedarse quieta, se asienta --- */

  const top = () => track.getBoundingClientRect().top + window.scrollY;
  const scrollFor = (p) => top() + p * WHEEL.SCROLL;

  function go(stop) {
    settled = target = clamp(stop, 0, end);
    clearTimeout(timer);
    window.scrollTo({ top: scrollFor(target), behavior: 'instant' });
    wake();
  }

  function settle() {
    if (held) return;
    const raw = (window.scrollY - top()) / WHEEL.SCROLL;
    if (raw > end) { settled = target = end; return; } // en el pie de página no se corrige
    // Al menos una parada más en el sentido del gesto
    const moved = raw - settled;
    const near = Math.round(raw);
    let stop = near;
    if (moved > 0.04) stop = Math.max(near, settled + 1);
    else if (moved < -0.04) stop = Math.min(near, settled - 1);
    settled = target = clamp(stop, 0, end);
    if (Math.abs(window.scrollY - scrollFor(target)) > 1) {
      window.scrollTo({ top: scrollFor(target), behavior: 'instant' });
    }
    wake();
  }

  function settleSoon() {
    clearTimeout(timer);
    timer = setTimeout(settle, WHEEL.SETTLE);
  }

  window.addEventListener('scroll', () => {
    target = clamp((window.scrollY - top()) / WHEEL.SCROLL, 0, end);
    wake();
    settleSoon();
  }, { passive: true });

  window.addEventListener('touchstart', () => { held = true; }, { passive: true });
  for (const type of ['touchend', 'touchcancel']) {
    window.addEventListener(type, (e) => {
      held = e.touches.length > 0;
      if (!held) settleSoon();
    }, { passive: true });
  }

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    const move = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (move) {
      const inFooter = window.scrollY > scrollFor(end) + 1;
      if (inFooter || settled + move > end || settled + move < 0) return; // el resto es de la página
      e.preventDefault();
      go(settled + move);
    } else if (e.key === 'Escape') {
      go(starts[wheelAt(target)]);
    }
  });

  // Arrastre con el mouse; con el dedo basta el scroll de la página
  for (const { stage } of wheels) {
    let drag = null;
    let dragged = false;
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType === 'touch') return;
      dragged = false;
      drag = { id: e.pointerId, start: e.clientY, scroll: window.scrollY, moved: false };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.moved) {
        if (Math.abs(e.clientY - drag.start) < 4) return;
        drag.moved = dragged = held = true;
        stage.setPointerCapture(e.pointerId);
      }
      const share = WHEEL.SCROLL / Math.max(stage.clientHeight * WHEEL.DRAG_SHARE, 1);
      window.scrollTo({ top: drag.scroll + (drag.start - e.clientY) * share, behavior: 'instant' });
    });
    const release = () => {
      if (!drag) return;
      const { moved } = drag;
      drag = null;
      if (!moved) return;
      held = false;
      settleSoon();
      setTimeout(() => { dragged = false; }, 0);
    };
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('lostpointercapture', release);
    stage.addEventListener('click', (e) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  new ResizeObserver(() => {
    for (const w of wheels) w.measure();
    paint(performance.now());
  }).observe(track.firstElementChild);

  return {
    /** Lleva a una rueda (turn 0 = su anillo). */
    open: (i, turn = 0) => go(starts[i] + turn),
    /** Primera pintada; en la primera rueda, el anillo entra girando. */
    start(i = 0) {
      for (const w of wheels) w.measure();
      go(starts[i]);
      pos = target;
      if (i === 0 && !reducedMotion.matches) introAt = performance.now();
      paint(performance.now());
      wake();
    },
  };
}
