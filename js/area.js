// Guesses which grocery chains are common around a location, entirely on this device.
// Each region is a rough circle: latitude, longitude, radius in miles. Nothing is sent or saved.
const REGIONS = {
  aldi: [[39, -86, 720], [35.5, -118, 190]], meijer: [[42, -85.5, 270]], heb: [[29.8, -98, 255]],
  hyvee: [[41.8, -94, 330]], cub: [[45, -93.6, 170]], publix: [[30, -83, 420], [36, -79.5, 230]],
  kroger: [[37.5, -85, 400], [31.5, -97, 260], [39.5, -105, 260], [34, -117.5, 260], [47, -122, 220], [33.6, -112, 200], [40.7, -112, 180]],
  safeway: [[42, -117, 720], [33, -97.5, 180], [39.2, -76.8, 130], [41.9, -88, 90]],
};
const EVERYWHERE = ['walmart', 'target', 'traderjoes', 'wholefoods'];

export function miles(a, b) {
  const rad = d => d * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** Chain ids, the most local ones first. Empty outside the contiguous US. */
export function commonStores(here) {
  if (here.lat < 24 || here.lat > 49.6 || here.lon < -125 || here.lon > -66) return [];
  const local = Object.entries(REGIONS)
    .map(([id, spots]) => [id, Math.min(...spots.map(([lat, lon, r]) => miles(here, { lat, lon }) <= r ? r : Infinity))])
    .filter(x => x[1] < Infinity).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  return [...local, ...EVERYWHERE];
}

export async function storesAroundMe() {
  if (!navigator.geolocation) throw new Error("This browser can't share a location. Pick your store from the list.");
  const pos = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, e => no(new Error(
    e.code === 1 ? 'Location is off for this site. Pick your store from the list.' : "We couldn't get your location. Pick your store from the list.")),
  { timeout: 12000, maximumAge: 3600000 }));
  const ids = commonStores({ lat: pos.coords.latitude, lon: pos.coords.longitude });
  if (!ids.length) throw new Error("We don't know the stores in your area yet. Pick one from the list.");
  return ids;
}
