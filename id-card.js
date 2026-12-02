import { showSparkles } from './color.js';

const pencilRadius = 2.6;
const eraserRadius = 16;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// Right edges of the letters in the 1589px speech artwork.
const guideLetterEnds = [
  54, 104, 149, 163, 178, 235, 276, 344, 386, 438, 474, 506,
  570, 612, 673, 737, 778, 808, 839, 914, 961, 996, 1024, 1066,
  1108, 1181, 1223, 1270, 1327, 1391, 1438, 1487, 1538, 1589,
];

export function createIdPage(motion, reducedMotion, onComplete) {
  const page = document.querySelector('.id-page');
  const space = page.querySelector('.id-card-space');
  const entry = page.querySelector('.id-card-entry');
  const object = page.querySelector('.id-card-object');
  const glints = object.querySelectorAll('.id-card-glint');
  const portrait = page.querySelector('.id-portrait');
  const toolbar = page.querySelector('.id-toolbar');
  const complete = page.querySelector('.id-complete');
  const stamp = page.querySelector('.id-stamp');
  const stampStars = page.querySelector('.id-stamp-stars');
  const guide = page.querySelector('.id-guide');
  const guideText = guide.querySelector('.id-guide-text');
  const rotateHints = page.querySelector('.id-rotate-hints');
  const npc = page.querySelector('.id-npc');
  const tools = [...toolbar.querySelectorAll('[data-mode]')];
  const fields = [...page.querySelectorAll('.id-field')];
  const fieldGroup = page.querySelector('.id-fields');
  const inks = [...page.querySelectorAll('.id-ink')].map(canvas => ({
    canvas, context: canvas.getContext('2d', { willReadFrequently: true }), hasInk: false,
  }));
  const canvas = inks[0].canvas;
  const effects = page.querySelector('.id-card-effects');
  const indicator = page.querySelector('.card-pencil-indicator');
  let ready;
  let interactive = false;
  let gesture;
  let mode;
  let yaw = 0;
  let rotating = false;
  let settleTimer;
  let hoverTilt = false;
  let orientationFrame = 0;
  let nextAngle, nextPitch;
  let stamping = false;

  function prepare() {
    ready ??= Promise.all([...page.querySelectorAll('img[data-src]')].map(image => {
      image.src = reducedMotion && image.dataset.still ? image.dataset.still : image.dataset.src;
      return image.decode();
    }));
    return ready;
  }

  async function animateGuide() {
    if (!reducedMotion) {
      const frames = [0, ...guideLetterEnds, guideText.naturalWidth].map(end => ({
        clipPath: `inset(0 ${(1 - end / guideText.naturalWidth) * 100}% 0 0)`,
        easing: 'step-end',
      }));
      await motion(guideText, frames, { duration: 1770, easing: 'linear' });
    }
    guideText.classList.add('guide-typed');
  }

  async function reveal(character) {
    const snapshot = character.cloneNode(true);
    snapshot.classList.replace('custom-pii', 'card-pii');
    snapshot.querySelector('.hair-sparkles')?.remove();
    const original = [...character.querySelectorAll('canvas')];
    snapshot.querySelectorAll('canvas').forEach((copy, index) => {
      copy.getContext('2d').drawImage(original[index], 0, 0);
    });
    await Promise.all([...snapshot.querySelectorAll('img')].map(image => image.decode()));
    portrait.replaceChildren(snapshot);
    page.hidden = false;
  }

  function burst(entrance = false) {
    if (reducedMotion) return;
    effects.replaceChildren();
    const colors = ['#d0a9ff', '#ffaedc', '#9ddedb', '#ffeaa8', '#b9c9ff'];
    const marks = entrance ? ['♪', '♫', '♩'] : ['✦', '♪', '★', '♫', '♩'];
    const anchors = [[320, 420], [410, 170], [595, 115], [1260, 118], [1500, 230], [1590, 440], [1470, 695], [410, 700], [280, 584]];
    anchors.forEach(([x, y], index) => {
      const particle = document.createElement('span');
      particle.textContent = marks[index % marks.length];
      particle.style.cssText = `left:${x}px;top:${y}px;color:${colors[index % colors.length]};font-size:${44 + index % 3 * 8}px`;
      effects.append(particle);
      const side = x < 960 ? -1 : 1;
      motion(particle, [
        { opacity: 0, transform: 'translateY(15px) scale(.25)' },
        { opacity: 1, transform: `translate(${20 * side}px,-18px) rotate(${12 * side}deg) scale(1.1)`, offset: .3 },
        { opacity: 0, transform: `translate(${50 * side}px,-93px) rotate(${25 * side}deg) scale(.76)` },
      ], { duration: 1100, delay: (entrance ? 320 : 0) + index % 5 * 78, fill: 'both' }).then(() => particle.remove());
    });
  }

  async function play() {
    burst(true);
    if (!reducedMotion) {
      for (const face of object.querySelectorAll('.id-card-side')) {
        motion(face, [
          { filter: 'blur(18px)' },
          { filter: 'blur(8px)', offset: .42 },
          { filter: 'blur(0px)', offset: .81 },
          { filter: 'blur(0px)' },
        ], { duration: 2100, fill: 'none' });
      }
    }
    await motion(entry, [
      { opacity: 0, transform: 'translateY(1000px) rotateX(-34deg) rotateY(-212deg) rotateZ(-12deg) scale(.66)', easing: 'cubic-bezier(.28,.57,.24,1)' },
      { opacity: 1, transform: 'translateY(-55px) rotateX(10deg) rotateY(14deg) rotateZ(2.4deg) scale(1.04)', offset: .69 },
      { opacity: 1, transform: 'translateY(13px) rotateX(-4deg) rotateY(-3deg) rotateZ(-.8deg) scale(.986)', offset: .86 },
      { opacity: 1, transform: 'translateY(0) rotateX(0) rotateY(0) rotateZ(0) scale(1)' },
    ], { duration: 2100 });
    interactive = true;
    await Promise.all([
      motion(toolbar, [
        { opacity: 0, transform: 'translateY(26px) scale(.92)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 390 }).then(() => { toolbar.inert = false; }),
      motion(guide, [
        { opacity: 0, transform: 'translateY(-14px) scale(.96)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 390 }).then(animateGuide),
      motion(rotateHints, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 80 }),
      motion(npc, [
        { opacity: 0, transform: 'translate(32px, 45px) scale(.93)' },
        { opacity: 1, transform: 'translate(0, 0) scale(1)' },
      ], { duration: 580, delay: 70 }),
    ]);
  }

  function orient(angle, pitch) {
    object.style.transform = `rotateX(${pitch}deg) rotateY(${angle}deg)`;
    const yawLight = Math.sin(angle * Math.PI / 180);
    const pitchLight = Math.sin(pitch * Math.PI / 180);
    const shift = yawLight * 34 + pitchLight * 22;
    const opacity = .25 + Math.min(.43, Math.abs(yawLight) * .38 + Math.abs(pitchLight) * .38);
    for (const glint of glints) {
      glint.style.transform = `translate3d(${shift}%, 0, 0)`;
      glint.style.opacity = opacity;
    }
  }

  function queueOrientation(angle, pitch) {
    nextAngle = angle;
    nextPitch = pitch;
    if (orientationFrame) return;
    orientationFrame = requestAnimationFrame(() => {
      orientationFrame = 0;
      orient(nextAngle, nextPitch);
    });
  }

  function cancelOrientation() {
    cancelAnimationFrame(orientationFrame);
    orientationFrame = 0;
  }

  function settle(angle, focusField = false, onSettled) {
    window.clearTimeout(settleTimer);
    cancelOrientation();
    rotating = true;
    space.classList.remove('card-dragging');
    orient(angle, 0);
    yaw = angle;
    fieldGroup.inert = true;
    const finish = () => {
      rotating = false;
      fieldGroup.inert = !frontFacing();
      if (focusField && mode === 'text') fields[0].focus({ preventScroll: true });
      onSettled?.();
    };
    if (reducedMotion) finish();
    else settleTimer = window.setTimeout(finish, 540);
  }

  function frontFacing() {
    return yaw % 360 === 0;
  }

  function pickMode(chosen) {
    const next = mode === chosen ? undefined : chosen;
    mode = next;
    space.dataset.mode = next ?? '';
    indicator.hidden = true;
    tools.forEach(tool => tool.setAttribute('aria-pressed', String(tool.dataset.mode === next)));
    fields.forEach(field => {
      field.readOnly = next !== 'text';
      field.tabIndex = next === 'text' ? 0 : -1;
    });
    if (next !== 'text') return;
    const front = Math.round(yaw / 360) * 360;
    if (front !== yaw || rotating) settle(front, next === 'text');
    else if (next === 'text') fields[0].focus({ preventScroll: true });
  }

  function updateComplete() {
    complete.disabled = !inks.some(ink => ink.hasInk) && !fields.some(field => field.value.trim());
  }

  function stampBurst() {
    showSparkles(stampStars, motion, reducedMotion);
    const colors = ['#ffeaa3', '#9cf7d7', '#fbbbf7', '#cdb5ff'];
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8 + .035) * 2 * Math.PI;
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      const star = document.createElement('i');
      star.style.cssText = `left:${50 + 17 * x}%;top:${57 + 20 * y}%;--star-size:${index % 2 ? 30 : 44}px;--star-color:${colors[index % colors.length]}`;
      stampStars.append(star);
      motion(star, [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(.18) rotate(-20deg)' },
        { opacity: 1, transform: `translate(-50%, -50%) translate(${x * 47}px,${y * 42}px) scale(1.18) rotate(14deg)`, offset: .27 },
        { opacity: 0, transform: `translate(-50%, -50%) translate(${x * 109}px,${y * 81 - 21}px) scale(.3) rotate(44deg)` },
      ], { duration: 745, delay: index % 3 * 42, fill: 'both' }).then(() => star.remove());
    }
  }

  async function applyStamp() {
    stamp.hidden = false;
    if (!reducedMotion) {
      await motion(stamp, [
        { opacity: 0, transform: 'translateY(-64px) scale(1.6) rotate(-12deg)', easing: 'ease-out' },
        { opacity: .94, transform: 'translateY(-43px) scale(1.48) rotate(-9deg)', offset: .52, easing: 'cubic-bezier(.53,.09,.83,.55)' },
        { opacity: 1, transform: 'translateY(0) scale(1.09, .83) rotate(0)' },
      ], { duration: 425 });
      stampBurst();
      await motion(stamp, [
        { transform: 'scale(1.09, .83)' },
        { transform: 'scale(1.075, .86)', offset: .17 },
        { transform: 'translateY(-6px) scale(.97, 1.075)', offset: .52 },
        { transform: 'scale(1.025, .98)', offset: .78 },
        { transform: 'scale(1)' },
      ], { duration: 470 });
    }
    const glow = document.createElement('div');
    glow.className = 'id-finish-glow';
    page.parentElement.append(glow);
    burst();
    await Promise.all([
      motion(toolbar, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(160px)' }], { duration: 500 }),
      motion(object, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(175deg) rotateZ(-3deg)', offset: .48 },
        { transform: 'rotateY(360deg)' }], { duration: 1450, easing: 'cubic-bezier(.45,.04,.2,1)' }),
    ]);
    await motion(glow, [{ opacity: 0 }, { opacity: 1 }], { duration: 530, easing: 'ease-in' });
    onComplete(glow);
  }

  function point(event, bounds = space.getBoundingClientRect()) {
    return {
      x: (event.clientX - bounds.left) * canvas.width / bounds.width,
      y: (event.clientY - bounds.top) * canvas.height / bounds.height,
    };
  }

  function indicate(event) {
    const { x, y } = point(event);
    const inside = x >= 0 && x <= canvas.width && y >= 0 && y <= canvas.height;
    indicator.hidden = !inside || !interactive || rotating ||
      gesture?.type === 'rotate' || (mode !== 'pen' && mode !== 'eraser') || event.pointerType === 'touch';
    if (indicator.hidden) return;
    indicator.style.left = `${x / canvas.width * 100}%`;
    indicator.style.top = `${y / canvas.height * 100}%`;
    indicator.hidden = false;
  }

  function pencil(ink, from, to, start) {
    const { context } = ink;
    const isEraser = mode === 'eraser';
    const radius = isEraser ? eraserRadius : pencilRadius;
    context.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    context.strokeStyle = isEraser ? '#000' : 'rgb(94 94 101 / .56)';
    context.fillStyle = context.strokeStyle;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = radius * 2;
    context.beginPath();
    if (start) {
      context.arc(to.x, to.y, radius, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(from.x, from.y);
      context.lineTo(to.x, to.y);
      context.stroke();
    }
    if (!isEraser) {
      context.fillStyle = 'rgb(89 88 98 / .17)';
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      for (let i = 0; i <= length; i += 2) {
        const t = length ? i / length : 0;
        const x = from.x + (to.x - from.x) * t;
        const y = from.y + (to.y - from.y) * t;
        context.fillRect(x + (Math.random() - .5) * 6, y + (Math.random() - .5) * 6, 1, 1);
      }
      if (!ink.hasInk) {
        ink.hasInk = true;
        updateComplete();
      }
    }
  }

  function levelHover() {
    if (!hoverTilt) return;
    hoverTilt = false;
    cancelOrientation();
    space.classList.add('card-dragging');
    orient(yaw, 0);
    void object.offsetWidth;
    space.classList.remove('card-dragging');
  }

  page.addEventListener('pointerdown', event => {
    if (!interactive || rotating || stamping || gesture || event.button !== 0 || event.target.closest('.id-toolbar, input')) return;
    const onCard = space.contains(event.target);
    if (onCard && mode === 'text' && frontFacing()) return;
    event.preventDefault();
    page.setPointerCapture(event.pointerId);
    levelHover();
    if (onCard && (mode === 'pen' || mode === 'eraser')) {
      const where = point(event);
      gesture = { id: event.pointerId, last: where, type: 'ink', ink: inks[frontFacing() ? 0 : 1] };
      indicate(event);
      pencil(gesture.ink, where, where, true);
    } else {
      indicator.hidden = true;
      gesture = { id: event.pointerId, start: point(event), angle: yaw, type: 'rotate' };
      space.classList.add('card-dragging');
      fieldGroup.inert = true;
    }
  });

  page.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) {
      indicate(event);
      if (space.contains(event.target) || event.target.closest('.id-toolbar')) {
        levelHover();
      } else if (interactive && !rotating && !gesture && !reducedMotion && event.pointerType === 'mouse') {
        const where = point(event);
        hoverTilt = true;
        queueOrientation(yaw + clamp((where.x / canvas.width - .5) * 15, -10, 10),
          clamp((.5 - where.y / canvas.height) * 12, -8, 8));
      }
      return;
    }
    if (gesture.type === 'ink') {
      indicate(event);
      const events = event.getCoalescedEvents?.();
      const bounds = space.getBoundingClientRect();
      for (const sample of events?.length ? events : [event]) {
        const where = point(sample, bounds);
        pencil(gesture.ink, gesture.last, where, false);
        gesture.last = where;
      }
      return;
    }
    const where = point(event);
    gesture.angle = yaw + clamp((where.x - gesture.start.x) * .49, -180, 180);
    if (!gesture.sparkled && Math.abs(gesture.angle - yaw) > 12) {
      gesture.sparkled = true;
      burst();
    }
    queueOrientation(gesture.angle, clamp((gesture.start.y - where.y) * .17, -32, 32));
  });

  function end(pointer) {
    if (gesture?.id !== pointer.pointerId) return;
    const finished = gesture;
    gesture = undefined;
    if (finished.type === 'rotate') settle(Math.round(finished.angle / 180) * 180);
    if (finished.type === 'ink' && mode === 'eraser') {
      const ink = finished.ink;
      const { data } = ink.context.getImageData(0, 0, canvas.width, canvas.height);
      ink.hasInk = false;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i]) { ink.hasInk = true; break; }
      }
      updateComplete();
    }
  }

  page.addEventListener('pointerup', end);
  page.addEventListener('lostpointercapture', end);
  page.addEventListener('pointercancel', end);
  page.addEventListener('pointerleave', () => {
    indicator.hidden = true;
    if (!gesture) levelHover();
  });
  space.addEventListener('keydown', event => {
    if (!interactive || rotating || stamping || event.target !== space || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    burst();
    settle(yaw + (event.key === 'ArrowLeft' ? -180 : 180));
  });
  tools.forEach(tool => tool.addEventListener('click', () => {
    if (!gesture && !stamping) pickMode(tool.dataset.mode);
  }));
  complete.addEventListener('click', () => {
    if (gesture || stamping || !stamp.hidden) return;
    stamping = true;
    import('./world.js').then(module => module.loadWorld()).catch(() => {});
    interactive = false;
    toolbar.inert = true;
    space.inert = true;
    indicator.hidden = true;
    levelHover();
    if (frontFacing() && !rotating) applyStamp();
    else settle(Math.round(yaw / 360) * 360, false, applyStamp);
  });
  fields.forEach(field => field.addEventListener('input', updateComplete));

  return { prepare, reveal, play };
}
