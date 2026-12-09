import { hololiveHtml, holojongCharacterHtml, holojongHtml } from '../render/hololive-html';
import { pickShowcase } from '../hololive-cast';
import { hideSearch } from '../shell';

// The Hololive page (#/hololive) and Holojang's characters (#/holojong). Both are drawn whole
// by render/hololive-html.ts; the Hololive page picks which cut-out it shows.

export function mountHololive(container: HTMLElement): void {
  hideSearch();
  container.innerHTML = hololiveHtml();
  pickShowcase(container);
}

export function mountHolojong(container: HTMLElement): void {
  hideSearch();
  container.innerHTML = holojongHtml();
}

export function mountHolojongCharacter(container: HTMLElement, id: string): void {
  hideSearch();
  container.innerHTML = holojongCharacterHtml(id);
}
