/** Preview estático da localização (sem API key). */
export function getLocationPreviewUrl(lat: number, lng: number): string {
  const center = `${lat.toFixed(6)},${lng.toFixed(6)}`;
  return `https://staticmap.openstreetmap.de/staticmap.php?center=${center}&zoom=17&size=640x400&maptype=mapnik&markers=${center},red-pushpin`;
}
