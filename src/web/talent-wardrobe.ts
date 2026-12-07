// A talent's wardrobe (render/talent-html.ts), stepped through its outfits. No data of its
// own, so that the page built at build time ships only this.

/** Steps the wardrobe in `page` through its outfits: a press on one, the two arrows, the arrow keys. */
export function wireWardrobe(page: HTMLElement): void {
  const rack = page.querySelector<HTMLElement>('.tw-rack');
  if (!rack) return;
  const outfits = Array.from(rack.querySelectorAll<HTMLElement>('.tw-o'));
  const label = rack.querySelector('.tw-label')!;
  let on = 0;
  const show = (i: number): void => {
    on = (i + outfits.length) % outfits.length;
    outfits.forEach((o, k) => {
      o.classList.toggle('on', k === on);
      o.setAttribute('aria-pressed', String(k === on));
    });
    label.querySelector('b')!.textContent = outfits[on].getAttribute('aria-label');
    label.querySelector('span')!.textContent = `${on + 1} / ${outfits.length}`;
  };
  rack.onclick = (e) => {
    const target = e.target as Element;
    const outfit = target.closest<HTMLElement>('.tw-o');
    if (outfit) show(Number(outfit.dataset.i));
    else if (target.closest('.tw-nav.prev')) show(on - 1);
    else if (target.closest('.tw-nav.next')) show(on + 1);
  };
  rack.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') show(on - 1);
    else if (e.key === 'ArrowRight') show(on + 1);
    else return;
    e.preventDefault();
  };
}
