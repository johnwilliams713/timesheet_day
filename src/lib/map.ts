import { mapLikeSvgDataUrl } from '@/lib/map-thumbnail-fallback'

const W = 280
const H = 132
const ZOOM = 14

/** Default: Rebolt custom style (`mapbox://styles/mitchellrebolt/...`). */
const DEFAULT_MAP_STYLE = 'mitchellrebolt/cml8azuml007q01qo4lsabjvp'

/**
 * Static map preview for tooltips (Mapbox Static Images API).
 * - `VITE_MAPBOX_ACCESS_TOKEN` — required for images
 * - `VITE_MAPBOX_STYLE` — optional, `{username}/{style_id}` (defaults to Rebolt style)
 */
export function mapPreviewUrl(lat: number, lng: number): string | null {
  const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined
  const styleRaw = import.meta.env.VITE_MAPBOX_STYLE as string | undefined
  const style = (styleRaw?.trim() || DEFAULT_MAP_STYLE).replace(/^mapbox:\/\/styles\//, '')
  if (!token?.trim()) return null

  const pin = `pin-s+3f7a5c(${lng},${lat})`
  return `https://api.mapbox.com/styles/v1/${style}/static/${pin}/${lng},${lat},${ZOOM}/${W}x${H}@2x?access_token=${encodeURIComponent(token.trim())}`
}

/**
 * Image URL for tooltip thumbnails: **real Mapbox** if token is set, otherwise a
 * lightweight **SVG** that reads like a map (roads, park, water, pin).
 */
export function mapThumbnailSrc(lat: number, lng: number): string {
  return mapPreviewUrl(lat, lng) ?? mapLikeSvgDataUrl(lat, lng)
}
