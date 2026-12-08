// A talent's wardrobe (render/talent-html.ts), stepped through its outfits. No data of its
// own, so that the page built at build time ships only this.

/** Steps the wardrobe in `page` through its outfits: a press on one, the two arrows, the arrow keys. */
export function wireWardrobe(page: HTMLElement): void {
  const rack = page.querySelector<HTMLElement>('.tw-rack');
  if (!rack) return;
  const outfits = Array.from(rack.querySelectorAll<HTMLElement>('.tw-o'));
  const label = rack.querySelector('.tw-label')!;
  let on = 0;
  // The outfits are a radio group: the picked one alone takes the Tab key, and the keys move
  // the focus with the pick. The picked one is scrolled to the row's middle, so that on a
  // phone, where the row is wider than the screen, it is never off it: again once it has
  // grown, since it grows over a quarter of a second.
  const center = (): void => outfits[on].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  const show = (i: number, focus = false): void => {
    on = (i + outfits.length) % outfits.length;
    outfits.forEach((o, k) => {
      o.classList.toggle('on', k === on);
      o.setAttribute('aria-checked', String(k === on));
      o.tabIndex = k === on ? 0 : -1;
    });
    if (focus) outfits[on].focus({ preventScroll: true });
    center();
    label.querySelector('b')!.textContent = outfits[on].getAttribute('aria-label');
    label.querySelector('span')!.textContent = `${on + 1} of ${outfits.length}`;
  };
  rack.onclick = (e) => {
    const target = e.target as Element;
    const outfit = target.closest<HTMLElement>('.tw-o');
    if (outfit) show(Number(outfit.dataset.i));
    else if (target.closest('.tw-nav.prev')) show(on - 1);
    else if (target.closest('.tw-nav.next')) show(on + 1);
  };
  rack.ontransitionend = (e) => {
    if (e.target === outfits[on] && e.propertyName === 'width') center();
  };
  rack.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') show(on - 1, true);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') show(on + 1, true);
    else return;
    e.preventDefault();
  };
}
