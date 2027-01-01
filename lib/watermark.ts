/** Halka, tircha watermark (student ka naam + email) — screenshot/screen-record share karne se rokne ke liye */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export function watermarkUrl(text: string) {
  const t = esc(text.slice(0, 80));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="260"><text x="20" y="150" transform="rotate(-24 210 130)" font-family="sans-serif" font-size="15" font-weight="600" fill="rgb(120,110,160)" fill-opacity="0.11">${t}</text></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export const watermarkStyle = (text: string) => ({ position: 'fixed', inset: 0, zIndex: 2147483000, pointerEvents: 'none', backgroundImage: watermarkUrl(text), backgroundRepeat: 'repeat' }) as const;

export const watermarkDiv = (text: string) => `<div aria-hidden="true" style='position:fixed;inset:0;z-index:2147483000;pointer-events:none;background-repeat:repeat;background-image:${watermarkUrl(text)}'></div>`;
