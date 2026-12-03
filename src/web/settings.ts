import { setThemeChoice, themeChoice, type ThemeChoice } from './theme';

// The settings panel, opened from the sidebar's foot: each game's light or dark theme (kept by
// theme.ts), and where a phone's search box sits, at the top of the page or fixed at its foot.
// The second is kept in localStorage and put on <html> as data-search, which the phone rules
// key on; index.html's head sets it before the first paint.

const SEARCH_KEY = 'dossier-search';

function searchAtBottom(): boolean {
  try {
    return localStorage.getItem(SEARCH_KEY) === 'bottom';
  } catch {
    return document.documentElement.dataset.search === 'bottom';
  }
}

function putSearch(doc: Document, bottom: boolean): void {
  if (bottom) doc.documentElement.dataset.search = 'bottom';
  else delete doc.documentElement.dataset.search;
}

/** Sets the panel's choices to what is kept, as it opens and when the topbar's switch is pressed. */
export function syncSettings(): void {
  const form = document.querySelector<HTMLFormElement>('#settings form');
  if (!form) return;
  form.querySelectorAll<HTMLInputElement>('input[type=radio]').forEach((input) => {
    const kept = input.name === 'search'
      ? (searchAtBottom() ? 'bottom' : 'top')
      : (themeChoice(input.name.slice('theme-'.length)) ?? 'system');
    input.checked = input.value === kept;
  });
}

/** Wires the sidebar's settings button and its panel. */
export function mountSettings(): void {
  const dialog = document.getElementById('settings') as HTMLDialogElement;
  document.getElementById('settings-open')!.addEventListener('click', () => {
    syncSettings();
    dialog.showModal();
  });
  // A press on the dimmed page round the panel closes it: the panel's own box is all form.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.name === 'search') {
      const bottom = input.value === 'bottom';
      try {
        if (bottom) localStorage.setItem(SEARCH_KEY, 'bottom');
        else localStorage.removeItem(SEARCH_KEY);
      } catch {
        // Kept on the page only.
      }
      putSearch(document, bottom);
    } else {
      setThemeChoice(input.name.slice('theme-'.length), input.value === 'system' ? null : input.value as ThemeChoice);
    }
  });
  // Astro's router gives <html> the next page's attributes: put the choice on that page first.
  document.addEventListener('astro:before-swap', (e) => {
    putSearch((e as Event & { newDocument: Document }).newDocument, document.documentElement.dataset.search === 'bottom');
  });
}
