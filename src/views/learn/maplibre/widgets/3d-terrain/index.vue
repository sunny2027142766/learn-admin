<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import WindLayer from "@jindin/mapbox-gl-wind-layer";

defineOptions({
  name: "3DTerrain"
});

onMounted(() => {
  console.log("3D Terrain onMounted");
});
onUnmounted(() => {
  console.log("3D Terrain unmounted");
});

const addTerrain = () => {
  window.maplibre.addSource("mapbox-dem", {
    type: "raster-dem",
    url: "http://localhost:10091/layer.json",
    tileSize: 256,
    maxzoom: 14
  });

  window.maplibre.setTerrain({ source: "mapbox-dem", exaggeration: 1.5 });
};

const addWindLayer = () => {
  fetch("/data/gfs.json")
    .then(res => res.json())
    .then(data => {
      const windLayer = new WindLayer({
        id: "wind-layer",
        name: "风场图层", // 可选
        data: data, //风场数据
        windyOptions: {
          //封藏配置
          lineWidth: 1, // 风线宽度
          minVelocity: 0,
          maxVelocity: 10,
          particleAge: 90,
          particleMultiplier: 1 / 100,
          opacity: 0.97,
          frameRate: 15
        }
      });
      window.maplibre.addLayer(windLayer);
    });
};
</script>

<template>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addTerrain"
  >
    添加 Terrain
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addWindLayer"
  >
    添加 风场
  </el-button>
</template>
