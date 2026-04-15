/**
 * Stylized “map-like” SVG thumbnail — no API keys, works offline.
 * Coordinates shift road/park layout slightly so locations feel distinct.
 */
export function mapLikeSvgDataUrl(lat: number, lng: number): string {
  const t = (n: number) => ((Math.sin(lat * n) + Math.cos(lng * n * 0.7)) * 0.5 + 0.5) * 100

  const road1y = 28 + (t(1.7) % 36)
  const road2x = 40 + (t(2.3) % 50)
  const parkX = 160 + (t(3.1) % 40)
  const waterH = 22 + (t(4.2) % 18)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="132" viewBox="0 0 280 132">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#e8ecdf"/>
      <stop offset="100%" style="stop-color:#d4dcc8"/>
    </linearGradient>
  </defs>
  <rect width="280" height="132" fill="url(#g)"/>
  <rect x="0" y="${110 - waterH}" width="120" height="${waterH}" rx="4" fill="#a8c4e8" opacity="0.55"/>
  <ellipse cx="${parkX}" cy="28" rx="38" ry="22" fill="#9bc49a" opacity="0.45"/>
  <path d="M0 ${road1y} H280" stroke="#b8b5ad" stroke-width="2.5" fill="none" opacity="0.85"/>
  <path d="M0 ${road1y + 18} H280" stroke="#c9c6be" stroke-width="1.2" fill="none" opacity="0.6"/>
  <path d="M${road2x} 0 V132" stroke="#b8b5ad" stroke-width="2" fill="none" opacity="0.75"/>
  <path d="M200 0 Q240 50 220 132" stroke="#c9c6be" stroke-width="1.5" fill="none" opacity="0.55"/>
  <ellipse cx="140" cy="72" rx="10" ry="10" fill="#3f7a5c" opacity="0.9"/>
  <circle cx="140" cy="64" r="4" fill="#fff"/>
  <text x="140" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" fill="#57534e" opacity="0.8">Map preview</text>
</svg>`

  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
