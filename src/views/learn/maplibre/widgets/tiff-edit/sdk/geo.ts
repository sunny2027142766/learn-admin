import type { LngLatCoordinate, PixelCoordinate, RasterGeoReference } from "./types";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function coordinateToPixelFloat(
  geo: RasterGeoReference,
  width: number,
  height: number,
  lng: number,
  lat: number,
): PixelCoordinate | null {
  const [minLng, minLat, maxLng, maxLat] = geo.bbox;
  if (lng < minLng || lng > maxLng || lat < minLat || lat > maxLat)
    return null;

  const spanLng = maxLng - minLng;
  const spanLat = maxLat - minLat;
  if (!Number.isFinite(spanLng) || !Number.isFinite(spanLat) || spanLng === 0 || spanLat === 0)
    return null;

  const x = clamp(((lng - minLng) / spanLng) * width - 0.5, 0, width - 1);
  const y = clamp(((maxLat - lat) / spanLat) * height - 0.5, 0, height - 1);
  return { x, y };
}

export function getSourceCoordinates(geo: RasterGeoReference): [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
] {
  const [minLng, minLat, maxLng, maxLat] = geo.bbox;
  return [
    [minLng, maxLat],
    [maxLng, maxLat],
    [maxLng, minLat],
    [minLng, minLat],
  ];
}

export function coordinateToPixel(
  geo: RasterGeoReference,
  width: number,
  height: number,
  lng: number,
  lat: number,
): PixelCoordinate | null {
  const precise = coordinateToPixelFloat(geo, width, height, lng, lat);
  if (!precise)
    return null;

  return {
    x: clamp(Math.round(precise.x), 0, width - 1),
    y: clamp(Math.round(precise.y), 0, height - 1),
  };
}

export function pixelToCoordinate(
  geo: RasterGeoReference,
  width: number,
  height: number,
  x: number,
  y: number,
): LngLatCoordinate {
  const [minLng, minLat, maxLng, maxLat] = geo.bbox;
  const pixelWidth = (maxLng - minLng) / width;
  const pixelHeight = (maxLat - minLat) / height;
  return [
    minLng + (x + 0.5) * pixelWidth,
    maxLat - (y + 0.5) * pixelHeight,
  ];
}

export function pixelToBounds(
  geo: RasterGeoReference,
  width: number,
  height: number,
  x: number,
  y: number,
): [number, number, number, number] {
  const [minLng, , , maxLat] = geo.bbox;
  const pixelWidth = (geo.bbox[2] - geo.bbox[0]) / width;
  const pixelHeight = (geo.bbox[3] - geo.bbox[1]) / height;
  const west = minLng + x * pixelWidth;
  const east = west + pixelWidth;
  const north = maxLat - y * pixelHeight;
  const south = north - pixelHeight;
  return [west, south, east, north];
}

export function pixelToPolygon(
  geo: RasterGeoReference,
  width: number,
  height: number,
  x: number,
  y: number,
): LngLatCoordinate[] {
  const [west, south, east, north] = pixelToBounds(geo, width, height, x, y);
  return [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
    [west, north],
  ];
}

export function pointInPolygon(point: PixelCoordinate, polygon: PixelCoordinate[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersects = ((yi > point.y) !== (yj > point.y))
      && (point.x < ((xj - xi) * (point.y - yi)) / ((yj - yi) || Number.EPSILON) + xi);
    if (intersects)
      inside = !inside;
  }
  return inside;
}
