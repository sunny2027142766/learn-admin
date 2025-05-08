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

import { MapboxOverlay } from "@deck.gl/mapbox";
import AnimatedArcLayer from "@/utils/AnimatedArcLayer";

const data = [
  {
    sourcePosition: [-122.41669, 37.7853, 1000],
    targetPosition: [-122.45, 37.78, 2000],
    sourceTimestamp: 0,
    targetTimestamp: 10
  },
  {
    sourcePosition: [-122.41669, 37.7853, 1000],
    targetPosition: [-122.4, 37.79, 2000],
    sourceTimestamp: 5,
    targetTimestamp: 15
  }
];

let time = 0;
let deckOverlay: MapboxOverlay;
const timeRange: [number, number] = [0, 1000];

function renderDeckLayer() {
  const layer = new AnimatedArcLayer({
    id: "animated-arc-layer",
    data,
    getSourcePosition: d => d.sourcePosition,
    getTargetPosition: d => d.targetPosition,
    getSourceTimestamp: d => d.sourceTimestamp,
    getTargetTimestamp: d => d.targetTimestamp,
    timeRange: [time, time + 5], // 可滑动时间窗口
    getWidth: 4,
    getSourceColor: [63, 81, 181],
    getTargetColor: [63, 181, 173],
    updateTriggers: {
      timeRange: time
    }
  });

  deckOverlay.setProps({
    layers: [layer]
  });
}

function startAnimation(map) {
  deckOverlay = new MapboxOverlay({
    layers: []
  });

  map.addControl(deckOverlay);

  function animate() {
    time += 0.2;
    renderDeckLayer();
    requestAnimationFrame(animate);
  }

  animate();
}

const addLines = () => {
  const map = window.maplibre;
  let currentTime = 0;
  const overlay = new MapboxOverlay({ layers: [] });

  function animate() {
    currentTime += 0.2;
    const newLayer = new AnimatedArcLayer({
      id: "animated-arc",
      data: [
        {
          sourcePosition: [120.1551, 30.2741],
          targetPosition: [113.2644, 23.1291],
          sourceTimestamp: 0,
          targetTimestamp: 10
        }
      ],
      getSourcePosition: d => d.sourcePosition,
      getTargetPosition: d => d.targetPosition,
      getSourceTimestamp: d => d.sourceTimestamp,
      getTargetTimestamp: d => d.targetTimestamp,
      getSourceColor: [0, 255, 0],
      getTargetColor: [255, 0, 0],
      getWidth: 3,
      timeRange: [currentTime, currentTime + 3]
    });

    overlay.setProps({ layers: [newLayer] });
    requestAnimationFrame(animate);
  }

  map.addControl(overlay);
  animate();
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
