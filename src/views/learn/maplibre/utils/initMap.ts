import maplibregl from "maplibre-gl";
import * as turf from "@turf/turf";
import "maplibre-gl/dist/maplibre-gl.css";
import { HENAN } from "../data";

const _addHenanProvince = (map: maplibregl.Map) => {
  map.addSource("henan-boundary", {
    type: "geojson",
    data: HENAN as any
  });
  const henanGeometry = HENAN.features[0].geometry;
  const henanFeature = turf.feature(henanGeometry as any);
  const mask = turf.mask(henanFeature);

  map.addSource("world-mask", {
    type: "geojson",
    data: mask as any
  });
  map.addLayer({
    id: "global-mask",
    type: "fill",
    source: "world-mask",
    paint: {
      "fill-color": "rgba(0, 0, 50, 0.7)"
    }
  });
  map.addLayer({
    id: "henan-highlight-line",
    type: "line",
    source: "henan-boundary",
    paint: {
      "line-color": "rgba(50, 146, 173)",
      "line-width": 8,
      "line-opacity": 1
    }
  });
};

export default function initMap() {
  const { center } = GLOBLALCONFIG.maplibreConfig;

  // const map = new maplibregl.Map({
  //   container: "map",
  //   zoom: 2.5,
  //   // center: [113.80779068772745, 34.08694333346739],
  //   center,
  //   pitch: 0,
  //   bearing: 0,
  //   style: {
  //     version: 8,
  //     projection: {
  //       type: "globe"
  //     },
  //     sources: {
  //       satellite: {
  //         url: "https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=WhCbQAvBcCVMAiyUARIu",
  //         type: "raster"
  //       }
  //     },
  //     layers: [
  //       {
  //         id: "satellite",
  //         type: "raster",
  //         source: "satellite"
  //       }
  //     ]
  //     // sky: {
  //     //   "atmosphere-blend": [
  //     //     "interpolate",
  //     //     ["linear"],
  //     //     ["zoom"],
  //     //     0,
  //     //     1,
  //     //     5,
  //     //     1,
  //     //     7,
  //     //     1
  //     //   ]
  //     // },
  //     // light: {
  //     //   anchor: "map",
  //     //   position: [1.5, 90, 80]
  //     // }
  //   }
  // });

  const map = new maplibregl.Map({
    container: "map",
    style: "/styles/map-style-28.json",
    center: [120.691241887000047, 29.938591224000049],
    zoom: 2,
    pitch: 0,
    minZoom: 1,
    maxZoom: 18,
    maxPitch: 80,
    // 禁止缩放
    scrollZoom: true,
    // 禁止拖拽
    dragPan: true,
    antialias: true, // 启用抗锯齿，让线条更平滑
    dragRotate: true,
    attributionControl: false,
    canvasContextAttributes: { antialias: true }
  });
  window.maplibre = map;
  map.on("load", () => {
    console.log("map loaded");
    // setTimeout(() => {
    //   addHenanProvince(map);
    // }, 200);
  });

  map.on("style.load", function () {
    console.log("style.load");
  });
}
