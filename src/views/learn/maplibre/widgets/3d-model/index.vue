<script setup lang="ts">
import { onUnmounted, reactive } from "vue";
import { destination } from "@turf/turf";
import { createMultiModelLayer } from "@/utils/AddModel";
import { addSituation } from "../../utils/addL7Lines";
import MotionControlPanel from "./MotionControlPanel.vue";
import {
  type CameraViewMode,
  type ModelMotionState,
  type RoutePoint,
  SCModelMotionController
} from "../../utils/SCModelMotionController";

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

const smoothStep = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const TAKEOFF_END = 0.24;
const CRUISE_END = 0.76;

const buildSpiralRoute = (
  center: RoutePoint,
  points = 980,
  turns = 5.6,
  startRadiusMeters = 1000,
  maxRadiusMeters = 68000
): RoutePoint[] => {
  const route: RoutePoint[] = [];
  const startAngleDeg = 40;

  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const radius = lerp(startRadiusMeters, maxRadiusMeters, smoothStep(t));
    const angleDeg = startAngleDeg + t * turns * 360;
    const p = destination(center, radius / 1000, angleDeg, {
      units: "kilometers"
    });
    route.push(p.geometry.coordinates as RoutePoint);
  }

  return route;
};

const getMotionPhase = (progress: number) => {
  if (progress < TAKEOFF_END) return "起飞";
  if (progress < CRUISE_END) return "巡航";
  return "降落";
};

const panelState = reactive<
  ModelMotionState & {
    panelVisible: boolean;
    phase: string;
    altitude: number;
    roll: number;
  }
>({
  panelVisible: false,
  playing: false,
  trackCamera: true,
  speed: 1,
  progress: 0,
  headingAdjust: 270,
  pose: null,
  phase: "起飞",
  altitude: 80,
  roll: 0,
  globalTime: 0,
  simTime: 0,
  viewMode: "tpv"
});

const planeModelUrl = new URL("../../utils/plane_a340.glb", import.meta.url)
  .href;

let motionController: SCModelMotionController | null = null;
let unsubscribe: (() => void) | null = null;
let route: RoutePoint[] = [];

const syncPanel = (next: ModelMotionState) => {
  panelState.playing = next.playing;
  panelState.trackCamera = next.trackCamera;
  panelState.speed = next.speed;
  panelState.progress = next.progress;
  panelState.headingAdjust = next.headingAdjust;
  panelState.viewMode = next.viewMode;
  panelState.globalTime = next.globalTime;
  panelState.simTime = next.simTime;
  panelState.pose = next.pose;
  panelState.phase = getMotionPhase(next.progress);
  panelState.altitude = Math.round(next.pose?.altitude ?? panelState.altitude);
  panelState.roll = Math.round(next.pose?.roll ?? 0);
};

const destroyMotionScene = () => {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
  if (motionController) {
    motionController.destroy();
    motionController = null;
  }
  route = [];
  panelState.panelVisible = false;
};

const openMotionScene = async () => {
  const map = window.maplibre;
  if (!map) return;

  destroyMotionScene();

  route = buildSpiralRoute([113.92, 34.15]);
  panelState.viewMode = "tpv";

  motionController = new SCModelMotionController({
    map,
    id: "model-motion-demo",
    modelUrl: planeModelUrl,
    route,
    modelScale: 1,
    headingAdjust: 270
  });

  unsubscribe = motionController.subscribe(syncPanel);
  panelState.panelVisible = true;

  map.easeTo({
    center: route[0],
    zoom: 8.2,
    pitch: 62,
    bearing: 25,
    duration: 900
  });

  await motionController.start();
  motionController.seekProgress(0);
  motionController.switchView(panelState.viewMode);
};

const closeMotionScene = () => {
  destroyMotionScene();
};

const togglePlay = () => {
  if (!motionController) return;
  if (panelState.playing) motionController.pause();
  else motionController.play();
};

const resetMotion = () => {
  motionController?.seekProgress(0);
};

const onSpeedChange = (value: number) => {
  motionController?.setSpeed(value);
};

const onProgressChange = (value: number) => {
  motionController?.seekProgress(value);
};

const onTrackCameraChange = (value: boolean) => {
  motionController?.setTrackCamera(value);
};

const onHeadingAdjustChange = (value: number) => {
  motionController?.setHeadingAdjust(value);
};

const onSwitchView = (mode: CameraViewMode) => {
  panelState.viewMode = mode;
  motionController?.switchView(mode);
};

onUnmounted(() => {
  destroyMotionScene();
});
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
    @click="addSituation"
  >
    添加态势
  </el-button>

  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="openMotionScene"
  >
    模型运动演示
  </el-button>

  <MotionControlPanel
    :visible="panelState.panelVisible"
    :playing="panelState.playing"
    :track-camera="panelState.trackCamera"
    :speed="panelState.speed"
    :progress="panelState.progress"
    :phase="panelState.phase"
    :altitude="panelState.altitude"
    :heading-adjust="panelState.headingAdjust"
    :roll="panelState.roll"
    :global-time="panelState.globalTime"
    :sim-time="panelState.simTime"
    :view-mode="panelState.viewMode"
    @close="closeMotionScene"
    @toggle-play="togglePlay"
    @reset="resetMotion"
    @update:speed="onSpeedChange"
    @update:progress="onProgressChange"
    @update:track-camera="onTrackCameraChange"
    @update:heading-adjust="onHeadingAdjustChange"
    @switch-view="onSwitchView"
  />
</template>
