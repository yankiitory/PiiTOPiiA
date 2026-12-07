export async function clonePii(character) {
  const snapshot = character.cloneNode(true);
  snapshot.classList.replace('custom-pii', 'card-pii');
  snapshot.querySelector('.hair-sparkles')?.remove();
  const original = [...character.querySelectorAll('canvas')];
  snapshot.querySelectorAll('canvas').forEach((copy, index) => {
    copy.getContext('2d').drawImage(original[index], 0, 0);
  });
  await Promise.all([...snapshot.querySelectorAll('img')].map(image => image.decode()));
  return snapshot;
}
