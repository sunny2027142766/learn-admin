<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";

defineOptions({
  name: "3DBuildings"
});

onMounted(() => {
  console.log("3D Buildings onMounted");
});
onUnmounted(() => {
  console.log("3D Buildings unmounted");
});
</script>

<template>
  <div>3D Buildings</div>
  <el-button>添加3D Buildings</el-button>
</template>
