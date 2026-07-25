/**
 * Tiles light/silver sem API key (Leaflet raster).
 *
 * Env reservados: NEXT_PUBLIC_MAPBOX_TOKEN, NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
 */
export type TileLayerConfig = {
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string;
};

/** Principal: Carto Positron (light/silver) */
export const primaryTiles: TileLayerConfig = {
  url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
  maxZoom: 20,
  subdomains: "abcd",
};

/** Fallback: Esri World Light Gray */
export const fallbackTiles: TileLayerConfig = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
  attribution: "Tiles &copy; Esri",
  maxZoom: 16,
};

export function getMapStyle(): TileLayerConfig {
  void process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  void process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  return primaryTiles;
}
