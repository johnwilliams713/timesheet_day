/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAPBOX_ACCESS_TOKEN?: string
  /** Mapbox style as `username/style_id` or full `mapbox://styles/...` URL */
  readonly VITE_MAPBOX_STYLE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
