// Each source PNG contains one eye. The second eye mirrors the same art.
const eyeWidths = [28, 27, 26, 27, 24, 23, 26, 22, 23, 29, 27, 18];
const eyeHeights = [66, 66, 67, 67, 65, 62, 64, 62, 63, 65, 62, 62];

function makeEyePair(index) {
  const pair = document.createElement('span');
  pair.className = 'eye-pair';
  pair.setAttribute('aria-hidden', 'true');
  pair.style.setProperty('--eye-width', `${eyeWidths[index]}%`);
  pair.style.setProperty('--eye-level', `${eyeHeights[index]}%`);
  const eye = document.createElement('img');
  eye.src = `./assets/editor/eyes/${index + 1}.png`;
  eye.alt = '';
  eye.draggable = false;
  pair.append(eye, eye.cloneNode());
  return pair;
}

export function connectEditor(page, bubbles, motion) {
  const editor = page.querySelector('.custom-editor');
  const tabs = [...editor.querySelectorAll('.editor-tabs button')];
  const titles = [...editor.querySelectorAll('[data-title]')];
  const closeButton = editor.querySelector('.editor-close');
  const scroll = editor.querySelector('.editor-scroll');
  const boxes = editor.querySelector('.editor-boxes');
  const track = editor.querySelector('.editor-track');
  const thumb = editor.querySelector('.editor-thumb');
  let phase = 'closed';
  let returnFocus;
  let drag;
  let appliedEyes;
  const face = page.querySelector('.custom-pii .pii-face');

  const emptyBoxes = eyeWidths.map(() => document.createElement('div'));
  const eyeButtons = eyeWidths.map((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'eye-option';
    button.setAttribute('aria-label', `눈 ${index + 1}`);
    button.setAttribute('aria-pressed', 'false');
    button.append(makeEyePair(index));
    button.addEventListener('click', () => {
      eyeButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      appliedEyes?.remove();
      appliedEyes = makeEyePair(index);
      appliedEyes.classList.add('face-eyes');
      appliedEyes.dataset.eye = String(index + 1);
      face.append(appliedEyes);
    });
    return button;
  });

  const scrollRange = () => Math.max(0, scroll.scrollHeight - scroll.clientHeight);
  const thumbRange = () => track.clientHeight - thumb.offsetHeight;
  function updateThumb() {
    const fraction = scrollRange() ? scroll.scrollTop / scrollRange() : 0;
    thumb.style.transform = `translateY(${thumbRange() * fraction}px)`;
    thumb.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
  }

  scroll.addEventListener('scroll', updateThumb, { passive: true });
  thumb.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    event.preventDefault();
    thumb.focus({ preventScroll: true });
    const scale = track.getBoundingClientRect().height / track.clientHeight;
    drag = { pointerId: event.pointerId, y: event.clientY, scrollTop: scroll.scrollTop, scale };
    thumb.setPointerCapture(event.pointerId);
  });
  thumb.addEventListener('pointermove', event => {
    if (drag?.pointerId !== event.pointerId || !thumbRange()) return;
    const distance = (event.clientY - drag.y) / drag.scale;
    scroll.scrollTop = drag.scrollTop + distance / thumbRange() * scrollRange();
    updateThumb();
  });
  thumb.addEventListener('lostpointercapture', () => { drag = undefined; });
  thumb.addEventListener('keydown', event => {
    const targets = {
      ArrowDown: scroll.scrollTop + 60, ArrowUp: scroll.scrollTop - 60,
      PageDown: scroll.scrollTop + scroll.clientHeight,
      PageUp: scroll.scrollTop - scroll.clientHeight,
      Home: 0, End: scrollRange(),
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    scroll.scrollTop = targets[event.key];
    updateThumb();
  });

  function choose(category) {
    if (category !== page.dataset.category) {
      boxes.replaceChildren(...(category === 'eye' ? eyeButtons : emptyBoxes));
      scroll.scrollTop = 0;
    }
    page.dataset.category = category;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.category === category)));
    titles.forEach(title => { title.hidden = title.dataset.title !== category; });
    updateThumb();
  }

  async function open(bubble) {
    if (phase !== 'closed') return;
    phase = 'opening';
    returnFocus = bubble;
    bubbles.forEach(button => { button.inert = true; });
    await motion(bubble, [
      { transform: 'scale(1)' },
      { transform: 'scale(.9,.86)', offset: .45 },
      { transform: 'scale(1)' },
    ], { duration: 180, fill: 'none', easing: 'ease-out' });
    editor.hidden = false;
    choose(bubble.dataset.category);
    page.classList.add('editor-active');
    await motion(editor, [
      { opacity: 0, transform: 'translateX(420px) scale(.84,.79)' },
      { opacity: 1, transform: 'translateX(-18px) scale(1.024,.983)', offset: .67 },
      { opacity: 1, transform: 'translateX(4px) scale(.994,1.006)', offset: .87 },
      { opacity: 1, transform: 'translateX(0) scale(1)' },
    ], { duration: 580, fill: 'none', easing: 'cubic-bezier(.23,.78,.25,1)' });
    phase = 'open';
    editor.inert = false;
    tabs.find(tab => tab.dataset.category === page.dataset.category).focus({ preventScroll: true });
  }

  async function close(pressed = false) {
    if (phase !== 'open') return;
    phase = 'closing';
    if (pressed) {
      await motion(closeButton, [
        { transform: 'scale(1)' },
        { transform: 'scale(.72,.78)', offset: .35 },
        { transform: 'scale(1.12)', offset: .72 },
        { transform: 'scale(1)' },
      ], { duration: 240, fill: 'none', easing: 'ease-out' });
    }
    editor.inert = true;
    page.classList.remove('editor-active');
    await motion(editor, [
      { opacity: 1, transform: 'translateX(0) scale(1)' },
      { opacity: 0, transform: 'translateX(340px) scale(.92)' },
    ], { duration: 380, fill: 'both', easing: 'ease-in' });
    editor.hidden = true;
    editor.getAnimations().forEach(animation => animation.cancel());
    delete page.dataset.category;
    phase = 'closed';
    bubbles.forEach(button => { button.inert = false; });
    returnFocus.focus({ preventScroll: true });
  }

  bubbles.forEach(bubble => bubble.addEventListener('click', () => open(bubble)));
  tabs.forEach(tab => tab.addEventListener('click', () => choose(tab.dataset.category)));
  closeButton.addEventListener('click', () => close(true));
  editor.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
}
