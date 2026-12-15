import { showSparkles } from './color.js';

// Each source PNG contains one eye. The second eye mirrors the same art.
const eyeWidths = [28, 27, 26, 27, 24, 23, 26, 22, 23, 29, 27, 18];
const eyeHeights = [66, 66, 67, 67, 65, 62, 64, 62, 63, 65, 62, 62];

// Width, top and center are measured against the face ellipse in the reference.
const hairFits = [
  [162, -31], [116, -15, 51], [121, -16], [125, -17],
  [142, -38], [180, -34], [149, -63, 60], [207, -50, 51],
  [146, -36], [101, -4], [144, -33, 49], [106, -17],
];
const hairSeams = new Set([2, 7, 8, 9, 11]);

// Width, center and top are percentages of the face bounds.
const accessoryFits = [
  [94, 50, -29], [46, 69, -8], [31, 77, 3], [86, 50, -9],
  [39, 80, 1], [85, 50, -41], [35, 75, 8], [35, 77, 10],
  [37, 66, 83], [31, 76, 5], [101, 50, 0],
];

function hairImage(index, color) {
  const image = new Image();
  image.src = `./assets/editor/hair/${index + 1}-${color + 1}.png`;
  image.alt = '';
  image.draggable = false;
  return image;
}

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

export function connectEditor(page, bubbles, motion, reducedMotion, onSelection) {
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
  const parts = {};
  const requested = {};
  const face = page.querySelector('.custom-pii .pii-face');
  const legs = page.querySelector('.custom-pii .pii-legs');
  const palette = page.querySelector('.hair-palette');
  const swatches = [...palette.querySelectorAll('button')];
  const hairLayer = document.createElement('span');
  hairLayer.className = 'face-hair-layer';
  hairLayer.setAttribute('aria-hidden', 'true');
  const sparkleLayer = document.createElement('span');
  sparkleLayer.className = 'hair-sparkles';
  sparkleLayer.setAttribute('aria-hidden', 'true');
  face.append(hairLayer, sparkleLayer);
  let selectedHair;
  let faceSeam;
  let seamHair;

  // Fill enclosed seams with the adjacent skin, leaving the reference silhouette intact.
  function fitFaceSeam(mask) {
    const skin = face.querySelector('canvas');
    const canvas = document.createElement('canvas');
    canvas.width = mask.naturalWidth;
    canvas.height = mask.naturalHeight;
    canvas.className = 'face-seam';
    const context = canvas.getContext('2d');
    context.drawImage(mask, 0, 0);
    const seam = context.getImageData(0, 0, canvas.width, canvas.height);
    const { data: original } = skin.getContext('2d').getImageData(0, 0, skin.width, skin.height);
    const pad = (canvas.width - skin.width) / 2;
    for (let y = 0; y < skin.height; y++) {
      let left = 0;
      let right = skin.width - 1;
      const row = y * skin.width;
      while (left < right && original[(row + left) * 4 + 3] < 248) left++;
      while (right > left && original[(row + right) * 4 + 3] < 248) right--;
      for (let x = 0; x < canvas.width; x++) {
        const dest = (y * canvas.width + x) * 4;
        if (!seam.data[dest + 3]) continue;
        const source = (row + Math.min(right, Math.max(left, x - pad))) * 4;
        for (let channel = 0; channel < 3; channel++) seam.data[dest + channel] = original[source + channel];
      }
    }
    context.putImageData(seam, 0, 0);
    return canvas;
  }

  function optionButton(label, kind, artwork, choose) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = kind;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', 'false');
    button.append(artwork);
    button.addEventListener('click', choose);
    return button;
  }

  function markSelected(buttons, index) {
    buttons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
  }

  function record(category, value) {
    parts[category] = value;
    onSelection(parts);
  }

  const eyeButtons = eyeWidths.map((_, index) => optionButton(
    `눈 ${index + 1}`, 'eye-option', makeEyePair(index), () => wearEyes(index),
  ));

  function wearEyes(index) {
    markSelected(eyeButtons, index);
    appliedEyes?.remove();
    appliedEyes = makeEyePair(index);
    appliedEyes.classList.add('face-eyes');
    appliedEyes.dataset.eye = String(index + 1);
    face.append(appliedEyes);
    record('eye', index);
  }

  const hairButtons = hairFits.map((_, index) => {
    const color = index % swatches.length;
    return optionButton(`헤어 ${index + 1}`, 'hair-option', hairImage(index, color), () => wearHair(index, color));
  });

  function partImage(category, index, thumbnail = false) {
    const image = new Image();
    const sheet = category === 'cloth' && thumbnail ? 'cloth-option' : category;
    image.src = `./assets/customize/${sheet}-${index + 1}.png`;
    image.alt = '';
    image.draggable = false;
    return image;
  }

  const otherButtons = Object.fromEntries([['cloth', '하의', 8], ['acc', '악세서리', accessoryFits.length]].map(([category, label, count]) => [
    category, Array.from({ length: count }, (_, index) => optionButton(
      `${label} ${index + 1}`, 'hair-option part-option', partImage(category, index, true), () => wearPart(category, index),
    )),
  ]));

  async function wearPart(category, index) {
    requested[category] = index;
    markSelected(otherButtons[category], index);
    const image = partImage(category, index);
    image.className = `pii-part part-${category}`;
    image.dataset.variant = String(index + 1);
    if (category === 'acc') {
      const [width, center, top] = accessoryFits[index];
      image.style.setProperty('--part-width', `${width}%`);
      image.style.setProperty('--part-x', `${center}%`);
      image.style.setProperty('--part-top', `${top}%`);
    }
    await image.decode();
    if (requested[category] !== index) return;
    const target = category === 'cloth' ? legs : face;
    target.querySelector(`.part-${category}`)?.remove();
    target.append(image);
    record(category, index);
  }

  async function wearHair(index, color, sparkle = false) {
    const selection = { index, color };
    selectedHair = selection;
    markSelected(hairButtons, index);
    swatches.forEach((button, position) => button.setAttribute('aria-pressed', String(position === color)));

    const image = hairImage(index, color);
    const [width, top, center = 50] = hairFits[index];
    image.className = 'face-hair';
    image.dataset.hair = String(index + 1);
    image.dataset.color = String(color + 1);
    image.style.setProperty('--hair-width', `${width}%`);
    image.style.setProperty('--hair-top', `${top}%`);
    image.style.setProperty('--hair-center', `${center}%`);
    const mask = hairSeams.has(index + 1) && seamHair !== index ? new Image() : null;
    if (mask) mask.src = `./assets/editor/hair/seam-${index + 1}.png`;
    await Promise.all([image.decode(), mask?.decode()]);
    if (selectedHair !== selection) return;

    if (seamHair !== index) {
      faceSeam?.remove();
      faceSeam = mask ? fitFaceSeam(mask) : undefined;
      if (faceSeam) face.prepend(faceSeam);
      seamHair = index;
    }

    // Swap the decoded image in one paint, keeping the shared shadow on the layer.
    hairLayer.replaceChildren(image);
    record('hair', selection);
    if (sparkle) {
      sparkleLayer.style.cssText = image.style.cssText;
      sparkleLayer.style.aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}`;
      showSparkles(sparkleLayer, motion, reducedMotion);
    }
  }

  swatches.forEach((button, color) => button.addEventListener('click', () => {
    if (!reducedMotion) {
      const star = button.querySelector('span');
      const scale = getComputedStyle(star).scale;
      star.getAnimations().forEach(animation => animation.cancel());
      star.animate([
        { scale }, { scale: '.83', offset: .28 },
        { scale: '1.08', offset: .69 }, { scale: '1' },
      ], { duration: 360, easing: 'ease-out' });
    }
    if (selectedHair && selectedHair.color !== color) wearHair(selectedHair.index, color, true);
  }));

  const scrollRange = () => Math.max(0, scroll.scrollHeight - scroll.clientHeight);
  const thumbRange = () => track.clientHeight - thumb.offsetHeight;
  function updateThumb() {
    const fraction = scrollRange() ? scroll.scrollTop / scrollRange() : 0;
    thumb.style.transform = `translateY(${thumbRange() * fraction}px)`;
    thumb.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
  }

  scroll.addEventListener('scroll', updateThumb, { passive: true });
  thumb.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0 || !scrollRange()) return;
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
      const options = { eye: eyeButtons, hair: hairButtons, ...otherButtons };
      boxes.replaceChildren(...options[category]);
      scroll.scrollTop = 0;
    }
    page.dataset.category = category;
    palette.inert = category !== 'hair';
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
    palette.inert = true;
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

  async function restore(saved) {
    if (!saved) return;
    if (eyeButtons[saved.eye]) wearEyes(saved.eye);
    await Promise.all([
      hairButtons[saved.hair?.index] && swatches[saved.hair?.color] && wearHair(saved.hair.index, saved.hair.color),
      ...Object.keys(otherButtons).map(category => otherButtons[category][saved[category]] && wearPart(category, saved[category])),
    ]);
  }

  return { restore, selection: () => structuredClone(parts) };
}
