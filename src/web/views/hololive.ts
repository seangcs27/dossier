import { hololiveHtml, holojongCharacterHtml, holojongHtml } from '../render/hololive-html';
import { hideSearch } from '../shell';

// The Hololive page (#/hololive) and Holojang's characters (#/holojong). Both are drawn whole
// by render/hololive-html.ts and have nothing to wire.

export function mountHololive(container: HTMLElement): void {
  hideSearch();
  container.innerHTML = hololiveHtml();
}

export function mountHolojong(container: HTMLElement): void {
  hideSearch();
  container.innerHTML = holojongHtml();
}

export function mountHolojongCharacter(container: HTMLElement, id: string): void {
  hideSearch();
  container.innerHTML = holojongCharacterHtml(id);
}
