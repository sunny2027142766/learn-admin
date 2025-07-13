<script setup lang="ts">
import { computed, ref } from "vue";

const props = defineProps(["code", "format"]);

const modelValue = defineModel();

const options = ref<any>([]);
const cOptions = computed(() => {
  const _options = options.value;
  if (!props.format) return _options;
  return props.format(_options);
});
const cacheMap: Record<string, any> = {};

function loadData(code: string) {
  if (cacheMap[code]) {
    // 有缓存
    options.value = cacheMap[code];
    return;
  }
  setTimeout(() => {
    // TODO 根据key去查找枚举值
    options.value = [
      { name: "男", id: "1" },
      { name: "女", id: "2" },
      { name: "未知", id: "3" }
    ];
    cacheMap[code] = options.value;
  }, 1000);
}

loadData(props.code);
</script>

<template>
  <el-select v-bind="$attrs" v-model="modelValue">
    <el-option
      v-for="item in cOptions"
      :label="item.label"
      :value="item.value"
      :key="item.value"
    ></el-option>
  </el-select>
</template>

<style scoped></style>
