// utils/imageLoader.ts
export async function ensureImage(
  map: maplibregl.Map,
  name: string,
  url: string
) {
  if (map.hasImage(name)) return;
  const response = await map.loadImage(url);
  map.addImage(name, response.data);
}
