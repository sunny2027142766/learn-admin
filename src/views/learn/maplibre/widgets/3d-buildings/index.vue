<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import { fetchData } from "@/utils";
import { addMarkersFromGeoJSON } from "@/utils/svgMarker";
import {
  createFlowLineLayer,
  drawFlowLines,
  drawFlowLines3D
} from "@/utils/draw";
import { LayerSpecification } from "maplibre-gl";
import { NullIslandLayer } from "@/views/learn/maplibre/widgets/3d-buildings/index";

defineOptions({
  name: "3DBuildings"
});

onMounted(() => {
  console.log("3D Buildings onMounted");
});
onUnmounted(() => {
  console.log("3D Buildings unmounted");
});

const addSvgmarker = () => {
  fetchData("/data/410000_full.json").then(data => {
    addMarkersFromGeoJSON(window.maplibre, data);
  });
};

const addAnimateLine2D = () => {
  const center: [number, number] = [116.397389, 39.908722]; // 北京
  const targets: [number, number][] = [
    [121.473701, 31.230416], // 上海
    [114.057868, 22.543099], // 深圳
    [106.551643, 29.562849] // 重庆
  ];

  drawFlowLines(window.maplibre, center, targets, {
    color: "#00f6ff",
    lineWidth: 3
  });
};

const addAnimateLine3D = () => {
  const center = [116.391, 39.907]; // 北京
  const points = [
    [117, 40],
    [118, 39.5],
    [116.6, 40.2]
  ];

  window.maplibre.addLayer(
    createFlowLineLayer(center, points) as LayerSpecification
  );
};

const addCustomLayer = () => {
  window.maplibre.addLayer(new NullIslandLayer() as LayerSpecification);
};
</script>

<template>
  <div>3D Buildings</div>
  <el-button>添加3D Buildings</el-button>
  <el-button @click="addSvgmarker">添加svg marker</el-button>
  <el-button @click="addAnimateLine2D">添加2D流线动画</el-button>
  <el-button @click="addAnimateLine3D">添加3D流线动画</el-button>
  <el-button @click="addCustomLayer">添加自定义图层</el-button>
</template>
