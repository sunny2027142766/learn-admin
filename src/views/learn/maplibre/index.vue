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
  <!--  <div id="map" class="w-[7680px] h-[1080px]" />-->
  <div id="map" class="w-full h-full" />
  <Toolbar :tools="WIDGETS" @selectTool="selectTool" />
  <div
    v-if="activeTool"
    class="absolute top-20 left-3 bg-white p-3 rounded shadow"
  >
    <component :is="activeTool" />
  </div>
  <!-- <ReDialog /> -->
</template>
