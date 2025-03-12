<script setup lang="ts">
import * as turf from "@turf/turf";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { HENAN } from "./data";
import { onMounted } from "vue";
import { addSatellite } from "./utils/addSatellite";
import { Threebox } from "threebox-plugin";

const emits = defineEmits(["complete"]);

const addHenanProvince = (map: maplibregl.Map) => {
  map.addSource("henan-boundary", {
    type: "geojson",
    data: HENAN as any // 河南省边界 GeoJSON 数据
  });

  // 生成全球遮罩（河南省作为孔洞）
  const worldBounds = turf.bboxPolygon([-180, -90, 180, 90]); // 全球矩形
  const henanGeometry = HENAN.features[0].geometry;
  // 将 henanGeometry 转换为 Feature
  const henanFeature = turf.feature(henanGeometry as any);
  // 使用 mask 函数替代 difference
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
      "fill-color": "rgba(0, 0, 50, 0.7)" // 黑蓝色
    }
  });
  // map.addLayer({
  //   id: 'henan-highlight-fill',
  //   type: 'fill',
  //   source: 'henan-boundary',
  //   paint: {
  //     'fill-color': 'rgba(255, 255, 255, 0.2)',
  //     'fill-outline-color': 'rgba(50, 146, 173, 0.44)',
  //   },
  // });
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

const { center, zoom, bearing, pitch } = GLOBLALCONFIG.maplibreConfig;

function initMap() {
  const map = new maplibregl.Map({
    container: "map",
    zoom: 2.5,
    // center: [113.80779068772745, 34.08694333346739],
    center,
    pitch: 0,
    bearing: 0,
    style: {
      version: 8,
      projection: {
        type: "globe"
      },
      sources: {
        // tdtVector: {
        //   type: "raster",
        //   tiles: [
        //     "https://t0.tianditu.gov.cn/DataServer?T=img_w&x={x}&y={y}&l={z}&tk=6f9594884b70c8218b23c8e2be58255d"
        //     // 'https://t0.tianditu.gov.cn/DataServer?T=ter_w&x={x}&y={y}&l={z}&tk=6f9594884b70c8218b23c8e2be58255d',
        //     // 'https://t0.tianditu.gov.cn/DataServer?T=cva_w&x={x}&y={y}&l={z}&tk=6f9594884b70c8218b23c8e2be58255d'
        //   ],
        //   tileSize: 256
        // },
        satellite: {
          url: "https://api.maptiler.com/tiles/satellite-v2/tiles.json?key=WhCbQAvBcCVMAiyUARIu",
          type: "raster"
        }
      },
      layers: [
        // {
        //   id: "tdtVectorLayer",
        //   type: "raster",
        //   source: "tdtVector"
        // }
        {
          id: "satellite",
          type: "raster",
          source: "satellite"
        }
      ],
      sky: {
        "atmosphere-blend": [
          "interpolate",
          ["linear"],
          ["zoom"],
          0,
          1,
          5,
          1,
          7,
          1
        ]
      },
      light: {
        anchor: "map",
        position: [1.5, 90, 80]
      }
    }
  });
  window.maplibre = map;
  window.maplibregl = maplibregl;
  map.on("load", () => {
    console.log("map loaded");
    window.maplibre = map;
    setTimeout(() => {
      // map.flyTo({
      //   center,
      //   zoom,
      //   pitch,
      //   bearing,
      //   duration: 5000,
      //   essential: true
      // });
      addHenanProvince(map);
      // addSatellite(map);
      emits("complete", map);
    }, 200);
  });

  map.on("style.load", function () {
    console.log("style.load");

    map.addLayer({
      id: "custom_layer",
      type: "custom",
      renderingMode: "3d",
      onAdd: function (map, mbxContext) {
        console.log("threebox bafore add");
        console.log(Threebox);

        window.tb = new Threebox(map, mbxContext, { defaultLights: true });
        console.log("threebox added", window.tb);

        var options = {
          obj: "models/satellite.glb",
          type: "gltf",
          scale: 1,
          units: "meters",
          rotation: { x: 90, y: 0, z: 0 } //default rotation
        };

        window.tb.loadObj(options, function (model) {
          const soldier = model.setCoords(origin);
          window.tb.add(soldier);
        });
      },
      render: function (gl, matrix) {
        // console.log("render", window.tb);

        window.tb && window.tb.update();
      }
    });
  });
}

onMounted(() => {
  initMap();
});
</script>

<template>
  <div id="map" class="w-full h-full" />
</template>
