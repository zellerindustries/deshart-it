/* ==========================================
   ALBO VIEWER (thesis picture-book page)
========================================== */

export function initAlboViewer(): void {
  const albo = document.getElementById('albo');
  if (!albo) return;

  const tavole = Array.from(albo.querySelectorAll<HTMLElement>('.tavola'));
  const thumbs = Array.from(albo.querySelectorAll<HTMLAnchorElement>('.albo-thumbs a'));
  const prevButton = document.getElementById('albo-prev');
  const nextButton = document.getElementById('albo-next');
  const counter = document.getElementById('albo-counter');
  const total = tavole.length;
  if (total === 0) return;

  let current = 0;

  // Read the 1-based tavola number from a "#tavola-N" hash; null when invalid
  const indexFromHash = (hash: string): number | null => {
    const match = /^#tavola-(\d+)$/.exec(hash);
    const number = match?.[1] ? Number(match[1]) : 0;
    return number >= 1 && number <= total ? number - 1 : null;
  };

  // Show one tavola, sync thumbnails and counter, update the URL without scrolling
  const select = (index: number, updateUrl = true): void => {
    current = (index + total) % total;

    for (const [i, tavola] of tavole.entries()) tavola.classList.toggle('is-active', i === current);
    for (const [i, thumb] of thumbs.entries()) {
      if (i === current) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    }

    if (counter) counter.textContent = `Tavola ${String(current + 1)} di ${String(total)}`;
    if (updateUrl) history.replaceState(null, '', `#tavola-${String(current + 1)}`);
  };

  // Enable the JS layout and reveal the buttons (no-JS keeps the stacked list)
  albo.classList.add('js-albo');
  if (prevButton) prevButton.hidden = false;
  if (nextButton) nextButton.hidden = false;

  prevButton?.addEventListener('click', () => select(current - 1));
  nextButton?.addEventListener('click', () => select(current + 1));

  // Thumbnails are real links for no-JS; with JS they select in place
  for (const [i, thumb] of thumbs.entries()) {
    thumb.addEventListener('click', (event) => {
      event.preventDefault();
      select(i);
    });
  }

  // Arrow keys change page, unless the user is typing
  albo.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('input, textarea, select')) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      select(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      select(current + 1);
    }
  });

  select(indexFromHash(location.hash) ?? 0, false);
}
