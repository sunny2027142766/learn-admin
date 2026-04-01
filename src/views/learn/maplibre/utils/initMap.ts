import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export default function initMap() {
  const { center } = GLOBLALCONFIG.maplibreConfig;

  const map = new maplibregl.Map({
    container: "map",
    zoom: 14.2,
    center: [120.0867275247374, 27.793989294965243],
    pitch: 60,
    bearing: 0,
    style: "/public/styles/map-style-bing.json"
    // style: {
    //   version: 8,
    //   projection: {
    //     type: "globe"
    //   },
    //   sources: {
    //     region: {
    //       type: "geojson",
    //       data: "/data/文成县.geojson"
    //     },
    //     building: {
    //       type: "vector",
    //       tiles: [
    //         "http://192.168.13.222:18090/3d_buildings_pbf/{z}/{x}/{y}.pbf"
    //       ],
    //       minzoom: 14,
    //       maxzoom: 18,
    //       volatile: true
    //     },
    //     satellite: {
    //       url: "https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=WhCbQAvBcCVMAiyUARIu",
    //       type: "raster"
    //     },
    //   },
    //   layers: [
    //     {
    //       id: "satellite",
    //       type: "raster",
    //       source: "satellite"
    //     },
    //     {
    //       id: "region",
    //       type: "fill",
    //       source: "region",
    //       paint: {
    //         "fill-color": "rgba(255, 0, 0, 0.1)",
    //         "fill-outline-color": "rgba(255, 255, 0, 1)"
    //       }
    //     },
    //     {
    //       id: "3d-buildings",
    //       type: "fill-extrusion",
    //       source: "building",
    //       "source-layer": "330328_building",
    //       minzoom: 14,
    //       paint: {
    //         "fill-extrusion-height": ["*", ["get", "Height"], 1.5], // 放大高度
    //         "fill-extrusion-base": 0, // 从地面开始
    //         "fill-extrusion-color": [
    //           "interpolate",
    //           ["linear"],
    //           ["get", "Height"],
    //           0,
    //           "rgba(0, 255, 255, 0.8)", // 低层 -> 青蓝
    //           50,
    //           "rgba(128, 0, 255, 0.8)", // 中低层 -> 紫
    //           150,
    //           "rgba(255, 0, 255, 0.9)", // 中高层 -> 霓虹粉
    //           200,
    //           "rgba(255, 0, 128, 0.9)", // 高层 -> 霓虹红
    //           250,
    //           "rgba(0, 255, 128, 0.9)", // 超高 -> 青绿
    //           300,
    //           "rgba(0, 128, 255, 1)" // 顶层 -> 蓝
    //         ],
    //         "fill-extrusion-opacity": 0.9
    //       }
    //     }
    //   ]
    // }
  });
  window.maplibre = map;
  map.on("load", () => {
    console.log("map loaded");
  });

  map.on("style.load", function () {
    console.log("style.load");
  });
}
