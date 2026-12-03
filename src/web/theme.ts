// The light or dark theme, chosen for each game on its own. A game follows the system until
// the reader presses the switch in the topbar or picks a theme in the settings panel
// (settings.ts); the choice is kept in localStorage under the game's name and put on <html>
// as data-theme, which the stylesheet's dark rules key on (_theme.scss). index.html's head
// sets it before the first paint, from the address; this keeps it from there.

const KEY = 'dossier-theme-';
const system = window.matchMedia('(prefers-color-scheme: dark)');

export type ThemeChoice = 'light' | 'dark' | null;

/**
 * The game an address belongs to, as index.html's head script reads it: a hash route
 * (`#/endfield/…`) or an Astro page's path (`/dossier/ptn/…`). Arknights' and Fate/Grand
 * Order's pages come out as no game, since they look the same in both themes.
 */
export function themeGameOf(address: string): string | null {
  const name = /\/(endfield|ptn|holodori|hololive|holojong)(?=[/#?]|$)/.exec(address)?.[1];
  if (!name) return null;
  return name === 'endfield' || name === 'ptn' ? name : 'holodori';
}

// Read once each, and kept here too so that a choice lasts while the page is open when
// storage is blocked.
const choices: Record<string, ThemeChoice> = {};
let game = themeGameOf(location.pathname + location.hash);
let onChange = (): void => {};

export function themeChoice(of: string): ThemeChoice {
  if (!(of in choices)) {
    try {
      choices[of] = localStorage.getItem(KEY + of) as ThemeChoice;
    } catch {
      choices[of] = null;
    }
  }
  return choices[of];
}

export function setThemeChoice(of: string, choice: ThemeChoice): void {
  choices[of] = choice;
  try {
    if (choice) localStorage.setItem(KEY + of, choice);
    else localStorage.removeItem(KEY + of);
  } catch {
    // Kept in memory only.
  }
  if (of === game) apply(document);
  onChange();
}

function isDark(): boolean {
  const choice = game ? themeChoice(game) : null;
  return choice ? choice === 'dark' : system.matches;
}

function apply(doc: Document, of = game): void {
  const choice = of ? themeChoice(of) : null;
  if (choice) doc.documentElement.dataset.theme = choice;
  else delete doc.documentElement.dataset.theme;
}

/** Puts the theme of the game being shown on the page (showShell); null for one with no light theme. */
export function setThemeGame(of: string | null): void {
  game = of;
  apply(document);
  onChange();
}

/** Wires the topbar's theme switch. `changed` is told of every change of choice. */
export function mountThemeSwitch(changed: () => void): void {
  const button = document.getElementById('theme-toggle')!;
  onChange = (): void => {
    button.setAttribute('aria-pressed', String(isDark()));
    changed();
  };

  button.addEventListener('click', () => {
    if (!game) return;
    const next = isDark() ? 'light' : 'dark';
    // A press that lands on the system's own theme hands the choice back to the system, so a
    // later change there is followed again.
    setThemeChoice(game, (next === 'dark') === system.matches ? null : next);
  });
  // The glow inside the track follows the pointer.
  button.addEventListener('pointermove', (e) => {
    const box = button.getBoundingClientRect();
    button.style.setProperty('--mx', `${e.clientX - box.left}px`);
    button.style.setProperty('--my', `${e.clientY - box.top}px`);
  });
  system.addEventListener('change', () => onChange());
  // Astro's router gives <html> the next page's attributes: put that page's game's choice on it first.
  document.addEventListener('astro:before-swap', (e) => {
    const { newDocument, to } = e as Event & { newDocument: Document; to: URL };
    apply(newDocument, themeGameOf(to.pathname + to.hash));
  });
  onChange();
}
