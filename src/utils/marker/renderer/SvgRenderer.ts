// renderers/SvgRenderer.ts
import type maplibregl from "maplibre-gl";
import { ensureImage } from "@/utils/marker/utils/imageLoader";
import type { IMarkerRenderer } from "./IMarkerRenderer";
// import { IconConfig } from "@/views/gczw/map/util/index";

export class SvgRenderer implements IMarkerRenderer {
  private trackedIds: Set<string> = new Set();

  async render(map: maplibregl.Map, feature: GeoJSON.Feature) {
    const iconKey = feature.properties?.icon;
    // const svgUrl = IconConfig[iconKey]?.url;
    let svgUrl = "";
    const id = feature.properties?.id;

    if (!iconKey || !svgUrl || !id) return;

    await ensureImage(map, iconKey, svgUrl); // maplibre 会处理 SVG -> ImageBitmap

    this.trackedIds.add(id);
  }

  getTrackedIds(): Set<string> {
    return this.trackedIds;
  }

  clear(map: maplibregl.Map) {
    // 可选：从 sprite 中清除（不推荐频繁清）
    console.log("clear", map);
  }
}
