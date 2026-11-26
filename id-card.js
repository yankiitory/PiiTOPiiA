const pencilRadius = 2.6;
const eraserRadius = 16;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createIdPage(motion, reducedMotion) {
  const page = document.querySelector('.id-page');
  const space = page.querySelector('.id-card-space');
  const entry = page.querySelector('.id-card-entry');
  const object = page.querySelector('.id-card-object');
  const portrait = page.querySelector('.id-portrait');
  const toolbar = page.querySelector('.id-toolbar');
  const complete = page.querySelector('.id-complete');
  const tools = [...toolbar.querySelectorAll('[data-mode]')];
  const fields = [...page.querySelectorAll('.id-field')];
  const canvas = page.querySelector('.id-ink');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const indicator = page.querySelector('.card-pencil-indicator');
  let ready;
  let interactive = false;
  let gesture;
  let mode;
  let yaw = 0;
  let rotating = false;
  let settleTimer;
  let hasInk = false;

  function prepare() {
    ready ??= Promise.all([...page.querySelectorAll('img')].map(image => {
      image.src = image.dataset.src;
      return image.decode();
    }));
    return ready;
  }

  function reveal(character) {
    const snapshot = character.cloneNode(true);
    snapshot.classList.replace('custom-pii', 'card-pii');
    snapshot.querySelector('.hair-sparkles')?.remove();
    const original = [...character.querySelectorAll('canvas')];
    snapshot.querySelectorAll('canvas').forEach((copy, index) => {
      copy.getContext('2d').drawImage(original[index], 0, 0);
    });
    portrait.replaceChildren(snapshot);
    page.hidden = false;
  }

  async function play() {
    await motion(entry, [
      { opacity: 0, transform: 'translateY(950px) rotateX(-38deg) rotateY(-205deg) rotateZ(-9deg) scale(.74)' },
      { opacity: 1, transform: 'translateY(-20px) rotateX(8deg) rotateY(12deg) rotateZ(1.2deg) scale(1.015)', offset: .77 },
      { opacity: 1, transform: 'translateY(0) rotateX(0) rotateY(0) rotateZ(0) scale(1)' },
    ], { duration: 1450 });
    interactive = true;
    await motion(toolbar, [
      { opacity: 0, transform: 'translateY(26px) scale(.92)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 390 });
    toolbar.inert = false;
  }

  function orient(angle, pitch) {
    object.style.transform = `rotateX(${pitch}deg) rotateY(${angle}deg)`;
    object.style.setProperty('--shine-x', `${50 + Math.sin(angle * Math.PI / 180) * 48}%`);
    object.style.setProperty('--shine-light', String(.15 + Math.abs(Math.sin(angle * Math.PI / 180)) * .38));
  }

  function settle(angle, focusField = false) {
    window.clearTimeout(settleTimer);
    rotating = true;
    space.classList.remove('card-dragging');
    orient(angle, 0);
    yaw = angle;
    const finish = () => {
      rotating = false;
      // Keep long sessions from accumulating unnecessary revolutions.
      const normalized = ((yaw % 360) + 360) % 360;
      if (normalized !== yaw) {
        space.classList.add('card-dragging');
        orient(normalized, 0);
        yaw = normalized;
        void object.offsetWidth;
        space.classList.remove('card-dragging');
      }
      if (focusField && mode === 'text') fields[0].focus({ preventScroll: true });
    };
    if (reducedMotion) finish();
    else settleTimer = window.setTimeout(finish, 540);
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
    if (!next) return;
    const front = Math.round(yaw / 360) * 360;
    if (front !== yaw || rotating) settle(front, next === 'text');
    else if (next === 'text') fields[0].focus({ preventScroll: true });
  }

  function updateComplete() {
    complete.disabled = !hasInk && !fields.some(field => field.value.trim());
  }

  function point(event) {
    const bounds = space.getBoundingClientRect();
    return {
      x: clamp((event.clientX - bounds.left) * canvas.width / bounds.width, 0, canvas.width),
      y: clamp((event.clientY - bounds.top) * canvas.height / bounds.height, 0, canvas.height),
    };
  }

  function indicate(event) {
    if (!interactive || rotating || (mode !== 'pen' && mode !== 'eraser') || event.pointerType === 'touch') return;
    const { x, y } = point(event);
    indicator.style.left = `${x / canvas.width * 100}%`;
    indicator.style.top = `${y / canvas.height * 100}%`;
    indicator.hidden = false;
  }

  function pencil(from, to, start) {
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
      hasInk = true;
      updateComplete();
    }
  }

  space.addEventListener('pointerdown', event => {
    if (!interactive || rotating || gesture || event.button !== 0 || mode === 'text') return;
    event.preventDefault();
    space.setPointerCapture(event.pointerId);
    if (mode) {
      const where = point(event);
      gesture = { id: event.pointerId, last: where, type: 'ink' };
      indicate(event);
      pencil(where, where, true);
    } else {
      gesture = { id: event.pointerId, start: point(event), angle: yaw, type: 'rotate' };
      space.classList.add('card-dragging');
    }
  });

  space.addEventListener('pointermove', event => {
    indicate(event);
    if (gesture?.id !== event.pointerId) return;
    if (gesture.type === 'ink') {
      const events = event.getCoalescedEvents?.();
      for (const sample of events?.length ? events : [event]) {
        const where = point(sample);
        pencil(gesture.last, where, false);
        gesture.last = where;
      }
      return;
    }
    const where = point(event);
    gesture.angle = yaw + clamp((where.x - gesture.start.x) * .49, -180, 180);
    orient(gesture.angle, clamp((gesture.start.y - where.y) * .17, -32, 32));
  });

  function end(pointer) {
    if (gesture?.id !== pointer.pointerId) return;
    const finished = gesture;
    gesture = undefined;
    if (finished.type === 'rotate') settle(Math.round(finished.angle / 180) * 180);
    if (finished.type === 'ink' && mode === 'eraser') {
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      hasInk = false;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i]) { hasInk = true; break; }
      }
      updateComplete();
    }
  }

  space.addEventListener('pointerup', end);
  space.addEventListener('lostpointercapture', end);
  space.addEventListener('pointercancel', end);
  space.addEventListener('pointerleave', () => { indicator.hidden = true; });
  space.addEventListener('keydown', event => {
    if (!interactive || mode || rotating || event.target !== space || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    settle(yaw + (event.key === 'ArrowLeft' ? -180 : 180));
  });
  tools.forEach(tool => tool.addEventListener('click', () => {
    if (!gesture) pickMode(tool.dataset.mode);
  }));
  fields.forEach(field => field.addEventListener('input', updateComplete));

  return { prepare, reveal, play };
}
