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
const activeToolTitle = shallowRef("");

const selectTool = (tool: any, title: string) => {
  activeTool.value = tool;
  activeToolTitle.value = title;
};

const closeTool = () => {
  activeTool.value = null;
  activeToolTitle.value = "";
};
</script>

<template>
  <!--  <div id="map" class="w-[7680px] h-[1080px]" />-->
  <div id="map" class="w-full h-full" />
  <Toolbar
    :tools="WIDGETS"
    :active-title="activeToolTitle"
    @selectTool="selectTool"
  />
  <div v-if="activeTool" class="z-20">
    <component :is="activeTool" @close="closeTool" />
  </div>
  <!-- <ReDialog /> -->
</template>
