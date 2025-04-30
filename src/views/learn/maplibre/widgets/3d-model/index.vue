<script setup lang="ts">
import { createMultiModelLayer } from "@/utils/AddModel";
import { initThreeLayer } from "@/utils/draw/drawArcLine";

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
</template>
