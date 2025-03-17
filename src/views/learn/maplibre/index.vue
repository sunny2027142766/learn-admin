<script setup lang="ts">
import "maplibre-gl/dist/maplibre-gl.css";
import { onMounted, shallowRef } from "vue";
import { WIDGETS } from "./data/widgets";
import initMap from "./utils/initMap";

import Toolbar from "./components/Toolbar.vue";

const emits = defineEmits(["complete"]);

onMounted(() => {
  initMap();
});

// 当前选中的工具组件
const activeTool = shallowRef<null | any>(null);

const selectTool = (tool: any) => {
  activeTool.value = tool;
};
</script>

<template>
  <div id="map" class="w-full h-full" />
  <Toolbar :tools="WIDGETS" />
  <Toolbar :tools="WIDGETS" @selectTool="selectTool" />
  <!-- <div
    class="tool-container absolute top-14 left-10 bg-white p-3 rounded shadow"
  >
    <component :is="activeTool" v-if="activeTool" />
  </div> -->
  <!-- <ReDialog /> -->
</template>
