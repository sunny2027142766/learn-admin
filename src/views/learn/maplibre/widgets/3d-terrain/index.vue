<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";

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
</script>

<template>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addTerrain"
  >
    添加 Terrain
  </el-button>
</template>
