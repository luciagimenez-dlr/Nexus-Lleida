// Rounded 2px-stroke line icons (one family, see DESIGN.md).
const svg = (d) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;

export const ICON = {
  pin: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  bell: svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  stamp: svg('<path d="M9 4h6l-1 7h-4Z"/><path d="M5 15a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2H5Z"/><path d="M5 20h14"/>'),
};
