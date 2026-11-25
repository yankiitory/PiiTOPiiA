const sparklePositions = [
  [12, 48], [17, 27], [24, 15], [29, 36], [36, 6], [39, 57], [42, 25],
  [49, 12], [54, 45], [59, 2], [62, 32], [65, 55], [70, 20], [75, 37],
  [79, 10], [83, 54], [89, 29], [92, 45], [97, 18],
];

function createSkinLayer(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  const original = new Uint8ClampedArray(pixels);
  const skin = [];
  for (let offset = 0; offset < pixels.length; offset += 4) {
    const r = original[offset];
    const g = original[offset + 1];
    const b = original[offset + 2];
    const a = original[offset + 3];
    // The original skin is yellow. Purple nail pixels have more blue than green.
    if (a && b < g && b <= r) skin.push(offset);
  }
  image.replaceWith(canvas);

  return (color, strength) => {
    for (const offset of skin) {
      const weight = Math.min(1, (255 - original[offset + 2]) / 45) * strength;
      for (let channel = 0; channel < 3; channel++) {
        const source = original[offset + channel];
        pixels[offset + channel] = source + (color[channel] - source) * weight;
      }
    }
    context.putImageData(imageData, 0, 0);
  };
}

function sampleStar(image) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  context.drawImage(image, Math.floor(image.naturalWidth / 2),
    Math.floor(image.naturalHeight / 2), 1, 1, 0, 0, 1, 1);
  return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}

export function createColorPage(motion, reducedMotion) {
  const page = document.querySelector('.color-page');
  const character = page.querySelector('.pii-character');
  const plate = page.querySelector('.pii-plate');
  const prompt = page.querySelector('.color-prompt');
  const favorite = page.querySelector('.favorite-question');
  const confirm = page.querySelector('.confirm-question');
  const decision = page.querySelector('.color-decision');
  const sparkles = page.querySelector('.color-sparkles');
  const buttons = [...page.querySelectorAll('.color-star')];
  const ready = Promise.all([...page.querySelectorAll('img')].map(image => image.decode()));

  let skinLayers;
  let colors;
  let selected;
  let current = [255, 255, 255, 0];
  let tintFrame;

  function tint(target) {
    cancelAnimationFrame(tintFrame);
    const from = current;
    const start = performance.now();
    function draw(now) {
      const fraction = reducedMotion ? 1 : Math.min(1, (now - start) / 440);
      const amount = 1 - (1 - fraction) ** 2;
      current = from.map((value, index) => value + (target[index] - value) * amount);
      skinLayers.forEach(paint => paint(current, current[3]));
      if (fraction < 1) tintFrame = requestAnimationFrame(draw);
    }
    tintFrame = requestAnimationFrame(draw);
  }

  function sparkle() {
    sparkles.replaceChildren();
    if (reducedMotion) return;
    sparklePositions.forEach(([x, y], i) => {
      const star = document.createElement('i');
      star.style.left = `${x}%`;
      star.style.top = `${y}%`;
      star.style.setProperty('--star-size', `${14 + i % 5 * 6}px`);
      star.style.setProperty('--star-color', ['#f8b8ff', '#fff1b1', '#f9d8ff'][i % 3]);
      sparkles.append(star);
      motion(star, [
        { opacity: 0, transform: 'translate(0, 12px) scale(.1) rotate(-18deg)' },
        { opacity: 1, transform: 'translate(0, 0) scale(1.15) rotate(10deg)', offset: .25 },
        { opacity: 0, transform: 'translate(0, -44px) scale(.36) rotate(43deg)' },
      ], { duration: 660, delay: i % 7 * 48, fill: 'both' }).then(() => star.remove());
    });
  }

  function choose(button) {
    const firstChoice = !selected;
    selected = button.dataset.color;
    buttons.forEach(option => option.setAttribute('aria-pressed', String(button === option)));
    tint([...colors.get(selected), 1]);
    sparkle();
    if (!firstChoice) return;

    confirm.hidden = false;
    decision.hidden = false;
    motion(favorite, [{ opacity: 1 }, { opacity: 0 }], { duration: 230 }).then(() => {
      favorite.hidden = true;
    });
    motion(confirm, [{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
    motion(decision, [{ opacity: 0 }, { opacity: 1 }], { duration: 420 });
  }

  buttons.forEach(button => button.addEventListener('click', () => choose(button)));

  function reveal() {
    page.hidden = false;
    skinLayers = [...character.querySelectorAll('img')].map(createSkinLayer);
    colors = new Map(buttons.map(button => [
      button.dataset.color, sampleStar(button.querySelector('img')),
    ]));
  }

  async function play() {
    await motion(plate, [
      { opacity: 1, transform: 'translateX(-1550px)' },
      { opacity: 1, transform: 'translateX(16px)', offset: .84 },
      { opacity: 1, transform: 'translateX(0)' },
    ], { duration: 1000 });

    await Promise.all([
      motion(character, [
        { opacity: 0, transform: 'translateY(26px) scale(.58,.48)' },
        { opacity: 1, transform: 'translateY(-8px) scale(1.045,1.08)', offset: .57 },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 550 }),
      motion(prompt, [{ opacity: 0 }, { opacity: 1 }], { duration: 600 }),
    ]);
    page.classList.add('character-ready');
    buttons.forEach((button, i) => {
      button.classList.add('star-entering');
      motion(button, [
        { opacity: 0, transform: 'scale(.2) rotate(-12deg)' },
        { opacity: 1, transform: 'scale(1.12) rotate(5deg)', offset: .68 },
        { opacity: 1, transform: 'scale(1) rotate(0)' },
      ], { duration: 460, delay: i * 125, fill: 'both' }).then(() => {
        button.classList.add('star-ready');
        button.disabled = false;
      });
    });
  }

  return { ready, reveal, play };
}
