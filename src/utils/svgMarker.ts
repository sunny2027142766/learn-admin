import maplibregl from "maplibre-gl";

import DSSvg from "@/assets/svg/DS.svg?raw";
import GLZSvg from "@/assets/svg/GLZ.svg?raw";
import YWJSvg from "@/assets/svg/YWJ.svg?raw";
import WXSvg from "@/assets/svg/WX.svg?raw";

const svgLabelConfig = {
  GJZ: {
    // 国家站label
    svg: GLZSvg,
    elClassName: "GJZ-marker",
    labelClassName: "GJZ-marker-label"
  },
  DS: {
    // 地市label
    svg: DSSvg,
    elClassName: "DS-marker",
    labelClassName: "DS-marker-label"
  },
  YWJ: {
    // 地市label
    svg: YWJSvg,
    elClassName: "YWJ-marker",
    labelClassName: "YWJ-marker-label"
  },
  WX: {
    // 地市label
    svg: WXSvg,
    elClassName: "WX-marker",
    labelClassName: "WX-marker-label"
  }
};

interface MarkerGroup {
  markers: maplibregl.Marker[];
  minZoom: number;
}

const markerGroups = new Map<string, MarkerGroup>();

export function createCustomMarkerElement(
  key: keyof typeof svgLabelConfig,
  label: string
): HTMLElement {
  const config = svgLabelConfig[key];

  const el = document.createElement("div");
  el.className = config.elClassName;

  el.innerHTML = `
        ${config.svg}
        <div class="${config.labelClassName}">${label}</div>
    `;

  return el;
}

/**
 * 添加svg title
 * @param map
 * @param geojson
 * @param key
 * @param minZoom
 */
export function addMarkersFromGeoJSON(
  map: maplibregl.Map,
  geojson: GeoJSON.FeatureCollection,
  key: keyof typeof svgLabelConfig,
  minZoom: number = 5 // 默认缩放等级
) {
  clearMarkersByKey(key); // 清除旧的

  const markers: maplibregl.Marker[] = [];

  geojson.features.forEach(feature => {
    const coords =
      feature.geometry.coordinates ??
      (feature.properties?.center as [number, number]);
    const label =
      feature.properties?.name ||
      feature.properties?.shortStationName ||
      "未命名";

    const element = createCustomMarkerElement(key, label);

    const marker = new maplibregl.Marker({
      element,
      subpixelPositioning: true,
      anchor: "bottom-left",
      offset: [-10, -10]
    })
      .setLngLat(coords)
      .addTo(map);

    markers.push(marker);
  });

  markerGroups.set(key, { markers, minZoom });

  updateMarkerVisibility(map.getZoom());

  // 确保只注册一次 zoom 监听
  if (!(map as any)._markerZoomListenerRegistered) {
    map.on("zoom", () => {
      updateMarkerVisibility(map.getZoom());
    });
    (map as any)._markerZoomListenerRegistered = true;
  }
}

function updateMarkerVisibility(zoom: number) {
  markerGroups.forEach(({ markers, minZoom }) => {
    const visible = zoom >= minZoom;
    markers.forEach(marker => {
      const el = marker.getElement();
      el.style.display = visible ? "block" : "none";
    });
  });
}

export function clearMarkersByKey(key: string) {
  const group = markerGroups.get(key);
  if (group) {
    group.markers.forEach(marker => marker.remove());
    markerGroups.delete(key);
  }
}

export function clearAllMarkers() {
  markerGroups.forEach(group => {
    group.markers.forEach(marker => marker.remove());
  });
  markerGroups.clear();
}
