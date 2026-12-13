import { hololiveHtml, holojongCharacterHtml, holojongHtml } from '../render/hololive-html';
import { mountHololiveHub } from '../hololive-hub';
import { hideSearch } from '../shell';

// The Hololive page (#/hololive) and Holojang's characters (#/holojong). Both are drawn whole
// by render/hololive-html.ts; the Hololive page's moving parts are hololive-hub.ts's.

export function mountHololive(container: HTMLElement): void {
  hideSearch();
  container.innerHTML = hololiveHtml();
  mountHololiveHub(container);
}

export function mountHolojong(container: HTMLElement): void {
  hideSearch();
  container.innerHTML = holojongHtml();
}

export function mountHolojongCharacter(container: HTMLElement, id: string): void {
  hideSearch();
  container.innerHTML = holojongCharacterHtml(id);
}
