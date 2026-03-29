<script setup lang="ts">
type ViewMode = "fpv" | "tpv" | "cinematic" | "free";

const props = defineProps<{
  visible: boolean;
  playing: boolean;
  trackCamera: boolean;
  speed: number;
  progress: number;
  phase: string;
  altitude: number;
  headingAdjust: number;
  roll: number;
  globalTime: number;
  simTime: number;
  viewMode: ViewMode;
}>();

const emits = defineEmits<{
  (e: "close"): void;
  (e: "togglePlay"): void;
  (e: "reset"): void;
  (e: "update:trackCamera", value: boolean): void;
  (e: "update:speed", value: number): void;
  (e: "update:progress", value: number): void;
  (e: "update:headingAdjust", value: number): void;
  (e: "switchView", value: ViewMode): void;
}>();

const phaseColor = (phase: string) => {
  if (phase === "起飞") return "text-emerald-600";
  if (phase === "巡航") return "text-sky-600";
  return "text-amber-600";
};

const altitudeDotY = (altitude: number) => {
  const minAlt = 80;
  const maxAlt = 4200;
  const ratio = Math.max(
    0,
    Math.min(1, (altitude - minAlt) / (maxAlt - minAlt))
  );
  return 84 - ratio * 68;
};

const viewModes: Array<{ label: string; value: ViewMode }> = [
  { label: "第一人称", value: "fpv" },
  { label: "第三人称", value: "tpv" },
  { label: "电影镜头", value: "cinematic" },
  { label: "自由视角", value: "free" }
];
</script>

<template>
  <div
    v-if="props.visible"
    class="absolute top-20 right-3 z-20 w-[340px] rounded-lg border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-sm"
  >
    <div class="mb-2 flex items-center justify-between">
      <div class="text-sm font-semibold text-slate-700">运动参数控制</div>
      <el-button text type="danger" @click="emits('close')">关闭</el-button>
    </div>

    <div class="mb-2 grid grid-cols-2 gap-2 text-xs">
      <div class="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
        运动阶段：<span :class="['font-semibold', phaseColor(props.phase)]">{{
          props.phase
        }}</span>
      </div>
      <div class="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
        当前高度：<span class="font-semibold text-slate-800"
          >{{ props.altitude }} m</span
        >
      </div>
      <div class="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
        滚转角：<span class="font-semibold text-slate-800"
          >{{ props.roll }}°</span
        >
      </div>
      <div class="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
        机头偏移：<span class="font-semibold text-slate-800"
          >{{ props.headingAdjust }}°</span
        >
      </div>
      <div class="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
        全局时钟：<span class="font-semibold text-slate-800">{{
          props.globalTime.toFixed(1)
        }}</span>
      </div>
      <div class="rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
        仿真时钟：<span class="font-semibold text-slate-800">{{
          props.simTime.toFixed(1)
        }}</span>
      </div>
    </div>

    <div class="mb-3 rounded-md border border-slate-100 bg-slate-50 px-2 py-2">
      <div class="mb-1 text-xs text-slate-500">高度曲线（上升-平飞-下降）</div>
      <svg viewBox="0 0 220 90" class="h-[86px] w-full">
        <polyline
          fill="none"
          stroke="#cbd5e1"
          stroke-width="2.5"
          points="8,84 45,30 170,28 212,84"
        />
        <line
          x1="45"
          y1="12"
          x2="45"
          y2="86"
          stroke="#e2e8f0"
          stroke-dasharray="3 3"
        />
        <line
          x1="170"
          y1="12"
          x2="170"
          y2="86"
          stroke="#e2e8f0"
          stroke-dasharray="3 3"
        />
        <circle
          :cx="8 + props.progress * 204"
          :cy="altitudeDotY(props.altitude)"
          r="3.8"
          fill="#06b6d4"
          stroke="#ffffff"
          stroke-width="1.5"
        />
      </svg>
    </div>

    <div class="mb-3 flex items-center gap-2">
      <el-button type="primary" class="flex-1" @click="emits('togglePlay')">
        {{ props.playing ? "暂停" : "播放" }}
      </el-button>
      <el-button class="flex-1" @click="emits('reset')">重置</el-button>
    </div>

    <div class="mb-3">
      <div
        class="mb-1 flex items-center justify-between text-xs text-slate-500"
      >
        <span>运动进度</span>
        <span>{{ Math.round(props.progress * 100) }}%</span>
      </div>
      <el-slider
        :min="0"
        :max="1"
        :step="0.001"
        :model-value="props.progress"
        @update:model-value="emits('update:progress', $event)"
      />
    </div>

    <div class="mb-3">
      <div class="mb-1 text-xs text-slate-500">视角模式</div>
      <div class="grid grid-cols-2 gap-2">
        <el-button
          v-for="item in viewModes"
          :key="item.value"
          size="small"
          :type="props.viewMode === item.value ? 'primary' : 'default'"
          @click="emits('switchView', item.value)"
        >
          {{ item.label }}
        </el-button>
      </div>
    </div>

    <div class="mb-3">
      <div
        class="mb-1 flex items-center justify-between text-xs text-slate-500"
      >
        <span>播放倍率</span>
        <span>{{ props.speed.toFixed(3) }}</span>
      </div>
      <el-slider
        :min="0.1"
        :max="3"
        :step="0.05"
        :model-value="props.speed"
        @update:model-value="emits('update:speed', $event)"
      />
    </div>

    <div class="mb-3">
      <div
        class="mb-1 flex items-center justify-between text-xs text-slate-500"
      >
        <span>机头朝向校准</span>
        <span>{{ props.headingAdjust.toFixed(0) }}°</span>
      </div>
      <el-slider
        :min="0"
        :max="360"
        :step="1"
        :model-value="props.headingAdjust"
        @update:model-value="emits('update:headingAdjust', $event)"
      />
    </div>

    <div class="mb-2 flex items-center justify-between">
      <span class="text-sm text-slate-600">镜头跟随模型</span>
      <el-switch
        :model-value="props.trackCamera"
        @update:model-value="emits('update:trackCamera', $event)"
      />
    </div>

    <div
      class="mt-3 rounded-md border border-slate-100 bg-slate-50 px-2 py-2 text-xs leading-5 text-slate-500"
    >
      轨迹说明：<span class="font-semibold text-cyan-600">蓝色</span
      >为已运动轨迹，
      <span class="font-semibold text-slate-400">灰色</span>为未运动轨迹。
    </div>
  </div>
</template>
