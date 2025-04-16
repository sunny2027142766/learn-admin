// renderers/IMarkerRenderer.ts
import type maplibregl from "maplibre-gl";

export interface IMarkerRenderer {
  render(map: maplibregl.Map, feature: GeoJSON.Feature): Promise<void>;
  getTrackedIds(): Set<string>;
  clear(map: maplibregl.Map): void;
}
