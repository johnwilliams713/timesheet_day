/**
 * Forward-geocode a street address to coordinates using Mapbox Geocoding API.
 * Uses the same `VITE_MAPBOX_ACCESS_TOKEN` as static map thumbnails.
 *
 * Flow for real data: store or enter address string → `geocodeAddress` → save
 * `lat`/`lng` with the appointment → `mapPreviewUrl(lat, lng)` for tooltips.
 *
 * @see https://docs.mapbox.com/api/search/geocoding/
 */
export type GeocodeResult = {
  lat: number
  lng: number
  /** Mapbox place name (often normalized address) */
  placeName: string
}

export async function geocodeAddress(
  address: string,
): Promise<GeocodeResult | null> {
  const token = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN?.trim()
  if (!token || !address.trim()) return null

  const encoded = encodeURIComponent(address.trim())
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encoded}.json?access_token=${encodeURIComponent(token)}&limit=1`

  const res = await fetch(url)
  if (!res.ok) return null

  const data = (await res.json()) as {
    features?: { center: [number, number]; place_name?: string }[]
  }
  const f = data.features?.[0]
  if (!f?.center) return null

  const [lng, lat] = f.center
  return {
    lat,
    lng,
    placeName: f.place_name ?? address.trim(),
  }
}
