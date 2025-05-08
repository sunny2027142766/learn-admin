<script setup lang="ts">
import { createMultiModelLayer } from "@/utils/AddModel";
import { initThreeLayer } from "@/utils/draw/drawArcLine";
import { addMarkersFromGeoJSON } from "@/utils/svgMarker";

defineOptions({
  name: ""
});
const add3DModel = () => {
  const modelLayer = createMultiModelLayer({
    id: "add3DModel",
    modelUrl: "/models/national-station.glb",
    points: [{ lng: 114, lat: 34, scale: 1000 }]
  });
  window.maplibre.addLayer(modelLayer);
};

const addLines = () => {
  const layer = initThreeLayer();
  window.maplibre.addLayer(layer);
};

const addSituation = () => {
  const map = window.maplibre;
  // TODO: 这里后续需要根据点去构造LineString 和 Point
  map.addSource("national-park", {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: [
        // 点
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [113.63420948334027, 34.722505012304964],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [111.58855899044386, 33.99457933479026],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [112.853780219329, 33.38942352155681],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [114.44466108211128, 33.442559768271124],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [115.78954217978878, 34.47009880009266],
            type: "Point"
          }
        },
        // 线
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [
              [113.63420948334027, 34.722505012304964],
              [111.58855899044386, 33.99457933479026]
            ],
            type: "LineString"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [
              [113.63420948334027, 34.722505012304964],
              [112.853780219329, 33.38942352155681]
            ],
            type: "LineString"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [
              [113.63420948334027, 34.722505012304964],
              [114.44466108211128, 33.442559768271124]
            ],
            type: "LineString"
          }
        },
        {
          type: "Feature",
          properties: {},
          geometry: {
            coordinates: [
              [113.63420948334027, 34.722505012304964],
              [115.78954217978878, 34.47009880009266]
            ],
            type: "LineString"
          }
        }
      ]
    }
  } as any);

  map.addLayer({
    id: "park-road",
    type: "fill",
    source: "national-park",
    paint: {
      "fill-color": "#888888",
      "fill-opacity": 1
    },
    filter: ["==", "$type", "LineString"]
  });

  map.addLayer({
    id: "park-volcanoes",
    type: "circle",
    source: "national-park",
    paint: {
      "circle-radius": 6,
      "circle-color": "#B42222"
    },
    filter: ["==", "$type", "Point"]
  });
  // 添加svg
  addMarkersFromGeoJSON(
    window.maplibre,
    {
      type: "FeatureCollection",
      features: [
        // 点
        {
          type: "Feature",
          properties: {
            name: "郑州"
          },
          geometry: {
            coordinates: [113.63420948334027, 34.722505012304964],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {
            name: "洛阳"
          },
          geometry: {
            coordinates: [111.58855899044386, 33.99457933479026],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {
            name: "南阳"
          },
          geometry: {
            coordinates: [112.853780219329, 33.38942352155681],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: {
            name: "周口"
          },
          geometry: {
            coordinates: [114.44466108211128, 33.442559768271124],
            type: "Point"
          }
        },
        {
          type: "Feature",
          properties: { name: "商丘" },
          geometry: {
            coordinates: [115.78954217978878, 34.47009880009266],
            type: "Point"
          }
        }
      ]
    },
    "YWJ"
  );

  // 卫星
  addMarkersFromGeoJSON(
    window.maplibre,
    {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {
            name: "郑州"
          },
          geometry: {
            coordinates: [113.63420948334027, 34.722505012304964],
            type: "Point"
          }
        }
      ]
    },
    "WX"
  );
};
</script>

<template>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="add3DModel"
  >
    添加3D模型
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addLines"
  >
    添加流线
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addSituation"
  >
    添加态势
  </el-button>
</template>
