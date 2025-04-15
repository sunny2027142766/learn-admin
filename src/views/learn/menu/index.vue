<template>
  <div class="menu-panel">
    <div
      v-for="(groupItems, groupKey) in groupedMenus"
      :key="groupKey"
      class="menu-group"
    >
      <button
        v-for="item in groupItems"
        :key="item.id"
        :class="['menu-item', { selected: item.selected }]"
        @click="() => handleToggle(item.id)"
      >
        {{ item.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, computed, watch } from "vue";
import type { MenuItem } from "./types";
import { drawOnMap, clearMapDrawings } from "./utils/mapDraw";
import { menuConfig } from "./data/menuConfig";

// 拷贝菜单配置
const menu = reactive<MenuItem[]>(JSON.parse(JSON.stringify(menuConfig)));

/** 分组布局逻辑：通过 layoutGroup 字段分组 */
const groupedMenus = computed(() => {
  const groups: Record<string, MenuItem[]> = {};
  for (const item of menu) {
    const group = item.layoutGroup ?? "default";
    if (!groups[group]) groups[group] = [];
    groups[group].push(item);
  }
  return groups;
});

function handleToggle(id: string) {
  const item = menu.find(i => i.id === id);
  if (!item) return;

  // 处理单选组
  if (item.type === "radio" && item.group) {
    menu.forEach(i => {
      if (i.group === item.group) i.selected = i.id === id;
    });
  }

  // 处理多选
  if (item.type === "checkbox") {
    item.selected = !item.selected;

    // 联动：选中某项时，其他一起选中
    if (item.selected && item.selectTogetherWith) {
      for (const sid of item.selectTogetherWith) {
        const linked = menu.find(i => i.id === sid);
        if (linked) linked.selected = true;
      }
    }

    // 互斥
    if (item.selected && item.mutuallyExclusiveWith) {
      for (const mid of item.mutuallyExclusiveWith) {
        const conflict = menu.find(i => i.id === mid);
        if (conflict) conflict.selected = false;
      }
    }
  }

  // 处理 required 的 radio，保证至少一个选中
  const radioGroups = new Set(
    menu.filter(i => i.type === "radio" && i.required).map(i => i.group)
  );
  for (const group of radioGroups) {
    const groupItems = menu.filter(i => i.group === group);
    if (!groupItems.some(i => i.selected)) {
      groupItems[0].selected = true; // 至少选中一个
    }
  }
}

// 联动地图绘制
watch(
  menu,
  () => {
    const selected = menu.filter(i => i.selected && i.drawConfig);
    const drawConfigs = selected.map(i => i.drawConfig!);
    if (drawConfigs.length) {
      drawOnMap(drawConfigs);
    } else {
      clearMapDrawings();
    }
  },
  { deep: true }
);
</script>

<style scoped>
.menu-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.menu-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.menu-item {
  padding: 6px 12px;
  font-size: 14px;
  cursor: pointer;
  background: #f9f9f9;
  border: 1px solid #ccc;
  border-radius: 6px;
  transition: all 0.3s;
}

.menu-item.selected {
  color: white;
  background-color: #0078d4;
  border-color: #005a9e;
}
</style>
