/** Animação do 50:50: um risco de luz corta as duas placas eliminadas e as metades caem. Só decorativa. */
export function playCut(before: HTMLElement[], options: HTMLElement): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  options.classList.add('cut');
  const plates = [...options.querySelectorAll<HTMLElement>('.option')];
  plates.filter((p) => p.classList.contains('gone')).forEach((plate, n) => {
    plate.style.setProperty('--n', String(n));
    const old = before[plates.indexOf(plate)];
    if (!old) return;
    for (const side of ['top', 'low']) {
      const half = document.createElement('span');
      half.className = `${old.className} half ${side}`;
      half.style.cssText = old.style.cssText;
      half.setAttribute('aria-hidden', 'true');
      half.innerHTML = old.innerHTML;
      plate.append(half);
    }
  });
  setTimeout(() => {
    options.classList.remove('cut');
    options.querySelectorAll('.half').forEach((half) => half.remove());
  }, 1700);
}
