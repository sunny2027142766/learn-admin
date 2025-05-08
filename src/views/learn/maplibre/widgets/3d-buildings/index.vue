<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import { fetchData } from "@/utils";
import { addMarkersFromGeoJSON } from "@/utils/svgMarker";
import {
  addFlowLines,
  createFlowLineLayer,
  drawFlowLines,
  drawFlowLines3D
} from "@/utils/draw";
import maplibregl, { LayerSpecification } from "maplibre-gl";
import { NullIslandLayer } from "@/views/learn/maplibre/widgets/3d-buildings/index";
import { FlowingLineEffect3D } from "@/utils/draw/FlowingLineEffect";
import { FlowingLineEffect } from "@/utils/draw/FlowingLineEffect2D";
import { FlowingArcEffect } from "@/utils/draw/FlowingArcEffect";
import { createFlowLines } from "@/utils/draw/createFlowLines";
import { ThreeArcLayer } from "@/utils/draw/arcLayer";
import { RedPoint3DLayer } from "@/utils/draw/RedPoint3DLayer";
import {
  addFlowLine,
  FlowData
} from "@/views/learn/maplibre/widgets/3d-buildings/flowUtils";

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
    addMarkersFromGeoJSON(window.maplibre, data, "GJZ");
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
  // const center = [116.391, 39.907]; // 北京
  // const points = [
  //   [117, 40],
  //   [118, 39.5],
  //   [116.6, 40.2]
  // ];

  // addFlowLines(window.maplibre, { lng: 120.1, lat: 30.2 }, [
  //   { lng: 120.3, lat: 30.5 },
  //   { lng: 120.6, lat: 30.1 },
  //   { lng: 120.4, lat: 30.3 }
  // ]);

  // 创建流动线特效实例
  const flowingEffect = new FlowingLineEffect(window.maplibre);

  // 定义中心点
  const centerPoint = {
    lon: 116.3912,
    lat: 39.9073
  };

  // 定义数据分发点
  const targetPoints = [
    { id: "point1", lon: 116.5, lat: 40.0 },
    { id: "point2", lon: 116.2, lat: 39.8 }
    // 更多点...
  ];

  // 添加流动线效果
  flowingEffect.addFlowingLines(centerPoint, targetPoints, {
    lineColor: "#3388ff", // 线条基础颜色
    flowColor: "#ffffff", // 流动效果颜色
    curveHeight: 5000, // 曲线高度(米)
    flowDuration: 3000 // 动画循环时间(毫秒)
  });
};

const addFlowLines3D = () => {
  // 创建流动线效果实例
  const flowingEffect = new FlowingLineEffect3D(window.maplibre);

  // 定义中心点 (北京为例)
  const centerPoint = {
    lon: 116.3912,
    lat: 39.9073
  };

  // 定义数据分发点
  const targetPoints = [
    { id: "point1", lon: 121.473701, lat: 40.0 },
    { id: "point2", lon: 111.473701, lat: 39.8 }
  ];

  // 添加流动线效果
  flowingEffect.addFlowingLines(centerPoint, targetPoints, {
    lineColor: "#3388ff",
    flowColor: "#ffffff",
    curveHeight: 20000, // 显著增加高度以确保效果可见
    flowDuration: 2000 // 动画循环时间
  });

  // 添加中心点标记
  // new maplibregl.Marker({ color: "#ff0000" })
  //   .setLngLat([centerPoint.lon, centerPoint.lat])
  //   .addTo(window.maplibre);
  //
  // // 添加目标点标记
  // targetPoints.forEach(point => {
  //   new maplibregl.Marker({ color: "#0088ff" })
  //     .setLngLat([point.lon, point.lat])
  //     .addTo(window.maplibre);
  // });
};

const addCustomLayer = () => {
  window.maplibre.addLayer(new NullIslandLayer() as LayerSpecification);
};

const addFlowingArcEffect = () => {
  // 创建流动弧线效果
  const flowingArcEffect = new FlowingArcEffect(window.maplibre);

  // 定义中心点
  const centerPoint = {
    lon: 116.3912,
    lat: 39.9073
  };

  // 定义目标点
  const targetPoints = [
    { id: "point2", lon: 120.1551, lat: 30.2741 },
    { id: "point3", lon: 113.2644, lat: 23.1291 },
    { id: "point4", lon: 121.4737, lat: 31.2304 }
  ];

  // 添加流动弧线
  flowingArcEffect.addFlowingArcs(centerPoint, targetPoints, {
    arcHeight: 1.5, // 弧线高度
    lineColor: "#3388ff", // 线条颜色
    flowColor: "#ffffff", // 流动效果颜色
    flowSpeed: 1.2, // 流动速度
    lineWidth: 10, // 线条宽度
    opacity: 0.8 // 透明度
  });
};

const addFlowLines = () => {
  createFlowLines(
    window.maplibre,
    [120.1551, 30.2741], // 中心点：杭州
    [
      [121.4737, 31.2304], // 上海
      [113.2644, 23.1291], // 广州
      [116.4074, 39.9042] // 北京
    ],
    {
      color: "#ff6600",
      speed: 1.2,
      altitude: 300
    }
  );
};

const addThreeArcLayer = () => {
  const arcs = [
    { source: [116.397128, 39.916527], target: [121.473701, 31.230416] },
    { source: [116.397128, 39.916527], target: [114.057868, 22.543099] }
  ];
  new ThreeArcLayer(window.maplibre, arcs);
};

const add3DPoint = () => {
  window.maplibre.addLayer(new RedPoint3DLayer(window.maplibre));
};

const handleAddFlowLines = () => {
  // 流线数据
  const flowData: FlowData[] = [
    {
      source: [-74.006, 40.7128],
      target: [-118.2437, 34.0522],
      intensity: 0.5
    },
    {
      source: [-73.935242, 40.73061],
      target: [-122.4194, 37.7749],
      intensity: 0.8
    }
    // 可以添加更多流线数据
  ];
  addFlowLine(window.maplibre, flowData);
};
</script>

<template>
  <div>3D Buildings</div>
  <el-button>添加3D Buildings</el-button>
  <el-button @click="addSvgmarker">添加svg marker</el-button>
  <el-button @click="addAnimateLine2D">添加2D流线动画</el-button>
  <el-button @click="addAnimateLine3D">添加3D流线动画</el-button>
  <el-button @click="addFlowLines3D">添加3D流线</el-button>
  <el-button @click="addFlowingArcEffect">addFlowingArcEffect</el-button>
  <el-button @click="addCustomLayer">添加自定义图层</el-button>
  <el-button @click="addFlowLines">添加流线</el-button>
  <el-button @click="addThreeArcLayer">3D流线</el-button>
  <el-button @click="handleAddFlowLines">3D点</el-button>
</template>
