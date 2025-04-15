import type maplibregl from "maplibre-gl";
import { ensureImage } from "@/utils/marker/utils/imageLoader";
import type { IMarkerRenderer } from "./IMarkerRenderer";
// import { IconConfig } from "@/views/gczw/map/util/index";

export class ImgRenderer implements IMarkerRenderer {
  private trackedIds: Set<string> = new Set();

  async render(map: maplibregl.Map, feature: GeoJSON.Feature) {
    const iconKey = feature.properties?.icon;
    // const imageUrl = IconConfig[iconKey]?.url;
    let imageUrl = "";
    const id = feature.properties?.id;

    if (!iconKey || !imageUrl || !id) return;

    await ensureImage(map, iconKey, imageUrl);

    this.trackedIds.add(id);
  }

  getTrackedIds(): Set<string> {
    return this.trackedIds;
  }

  clear(map: maplibregl.Map) {
    // 这里可以根据需要 removeImage（但一般不推荐主动清除 sprite）
    console.log("clear", map);
  }
}
