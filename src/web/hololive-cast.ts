// The Hololive page's showcase: one of the four cut-outs the page carries (render/hololive-html.ts
// leaves the image without a src), picked at random on every visit. The SPA's view and the page
// built at build time both call it.
export function pickShowcase(root: ParentNode): void {
  const img = root.querySelector<HTMLImageElement>('.hl-key[data-pool]');
  if (!img) return;
  const pool = img.dataset.pool!.split(' ');
  const src = pool[Math.floor(Math.random() * pool.length)];
  img.src = src;
  // The card's own name, `5-uniq-0052` or `4-cmmn-0000`, for the rules that place one card
  // differently from another.
  img.dataset.card = (src.split('/').pop() ?? '').replace(/^card-04013-/, '').replace(/-00\.webp$/, '');
}
