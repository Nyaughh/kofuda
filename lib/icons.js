// 16x16 line icons, drawn for this project.
const ICONS = {
  star: `<path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/>`,
  commit: `<circle cx="8" cy="8" r="2.6"/><path d="M1.5 8h3.9M10.6 8h3.9"/>`,
  pr: `<circle cx="4" cy="3.6" r="1.6"/><circle cx="4" cy="12.4" r="1.6"/><circle cx="12" cy="12.4" r="1.6"/><path d="M4 5.2v5.6M12 10.8V7a2 2 0 0 0-2-2H8.2M9.8 3.4 8.2 5l1.6 1.6"/>`,
  issue: `<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="1.1" fill="currentColor"/>`,
  repo: `<path d="M3 3.2a1.7 1.7 0 0 1 1.7-1.7H13v9.6H4.7A1.7 1.7 0 0 0 3 12.8zM3 12.8a1.7 1.7 0 0 0 1.7 1.7H13v-3.4"/>`,
  fork: `<circle cx="4" cy="3.4" r="1.6"/><circle cx="12" cy="3.4" r="1.6"/><circle cx="8" cy="12.6" r="1.6"/><path d="M4 5v1.6a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V5M8 8.6V11"/>`,
  people: `<circle cx="8" cy="5.2" r="2.7"/><path d="M2.8 14c.5-2.8 2.6-4.3 5.2-4.3s4.7 1.5 5.2 4.3"/>`,
  flame: `<path d="M8 1.5c.4 2.4 3.6 4 3.6 7.6A3.6 3.6 0 0 1 8 14.5a3.6 3.6 0 0 1-3.6-5.4c.5.9 1.2 1.3 1.8 1.3C5.6 7.6 6.6 4 8 1.5z"/>`,
  trophy: `<path d="M5 2.2h6v3.6a3 3 0 0 1-6 0zM5 3.4H2.6c0 1.7 1 2.8 2.6 3M11 3.4h2.4c0 1.7-1 2.8-2.6 3M8 8.8v2.6M5.4 13.8h5.2M6.4 11.4h3.2"/>`,
  tag: `<path d="M2 2.4h5.3l6.5 6.5-5 5L2 7.6z"/><circle cx="5.3" cy="5.6" r=".9"/>`,
  doc: `<path d="M3.8 1.8h5.4l3 3.2v9.2H3.8zM9 1.8V5.2h3.2M6 8.6h4M6 11.2h4"/>`,
  chart: `<path d="M2 13.6h12M4.2 11V8.2M8 11V3.6M11.8 11V6"/>`,
  calendar: `<rect x="2.2" y="3" width="11.6" height="10.8" rx="1.6"/><path d="M2.2 6.6h11.6M5.4 1.6v2.6M10.6 1.6v2.6"/>`,
  check: `<circle cx="8" cy="8" r="6"/><path d="M5.4 8.2 7.2 10l3.4-3.8"/>`,
  comment: `<path d="M2.2 3h11.6v7.6H7.4l-3 2.8v-2.8H2.2z"/>`,
  clock: `<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.4 1.6"/>`,
  game: `<path d="M4.7 4.4h6.6a3.3 3.3 0 0 1 3.2 4.1l-.6 2.4a1.6 1.6 0 0 1-2.8.6L10 10.2H6l-1.1 1.3a1.6 1.6 0 0 1-2.8-.6l-.6-2.4a3.3 3.3 0 0 1 3.2-4.1z"/><path d="M5.3 6.3v2.2M4.2 7.4h2.2M10.7 7.4h.1"/>`,
  app: `<rect x="2" y="2.8" width="12" height="10.4" rx="1.6"/><path d="M2 6h12M4.4 4.4h.1M6.4 4.4h.1"/>`,
  note: `<path d="M6 12.2V3.4l7-1.6v8.6"/><circle cx="4.2" cy="12.2" r="1.8"/><circle cx="11.2" cy="10.4" r="1.8"/>`,
};

export function icon(name, x, y, color, size = 16) {
  return `<g transform="translate(${x} ${y}) scale(${size / 16})" color="${color}" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none">${ICONS[name] || ""}</g>`;
}
