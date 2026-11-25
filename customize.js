import { createSkinLayer } from './color.js';
import { connectEditor } from './editor.js';

export function createCustomizePage(motion, reducedMotion) {
  const page = document.querySelector('.customize-page');
  const lace = page.querySelector('.custom-lace');
  const plate = page.querySelector('.custom-plate');
  const character = page.querySelector('.custom-pii');
  const spoon = page.querySelector('.custom-spoon');
  const fork = page.querySelector('.custom-fork');
  const bubbles = [...page.querySelectorAll('.custom-bubble')];
  const previews = bubbles.map(bubble => [...bubble.querySelectorAll('.bubble-item')]);
  let ready;
  connectEditor(page, bubbles, motion, reducedMotion);

  function prepare() {
    ready ??= Promise.all([...page.querySelectorAll('img')].map(image => {
      if (image.dataset.src) image.src = image.dataset.src;
      return image.decode();
    }));
    return ready;
  }

  function reveal(color) {
    for (const image of character.querySelectorAll('img')) {
      createSkinLayer(image)(color, color[3]);
    }
    page.hidden = false;
  }

  function rise(element, delay, duration) {
    return motion(element, [
      { opacity: 1, transform: 'translateY(1140px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { delay, duration, fill: 'both', easing: 'cubic-bezier(.29,.12,.22,1)' });
  }

  function pop(element, delay = 0, duration = 530) {
    return motion(element, [
      { opacity: 0, transform: 'translateY(18px) scale(.48,.41)' },
      { opacity: 1, transform: 'translateY(-5px) scale(1.065,1.04)', offset: .66 },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { delay, duration, fill: 'both' });
  }

  function loopPreviews() {
    let step = 0;
    // Update every group in one tick so their crossfades always begin together.
    window.setInterval(() => {
      step++;
      for (const frames of previews) {
        const active = step % frames.length;
        frames.forEach((frame, index) => frame.classList.toggle('is-current', index === active));
      }
    }, 2600);
  }

  async function play() {
    if (!reducedMotion) await new Promise(resolve => setTimeout(resolve, 1000));
    await Promise.all([rise(lace, 0, 780), rise(plate, 245, 790)]);
    page.classList.add('plate-ready');
    await pop(character, 0, 620);
    page.classList.add('character-ready');
    await Promise.all([pop(spoon), pop(fork, 185)]);
    page.classList.add('utensils-ready');
    for (const item of [spoon, fork]) {
      item.getAnimations().filter(animation => !animation.animationName).forEach(animation => animation.cancel());
    }
    await Promise.all(bubbles.map((bubble, index) => pop(bubble, index * 165)));
    page.classList.add('bubbles-ready');
    for (const bubble of bubbles) {
      bubble.getAnimations().forEach(animation => animation.cancel());
      bubble.inert = false;
    }
    loopPreviews();
  }

  return { prepare, reveal, play };
}
