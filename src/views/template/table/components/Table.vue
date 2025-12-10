<template>
  <div class="table-container">
    <div class="table-header">
      <slot name="header-left" />

      <!-- 列选择器按钮 -->
      <el-dropdown trigger="click">
        <el-button type="primary" link>
          <el-icon><Setting /></el-icon>
          列设置
        </el-button>

        <template #dropdown>
          <el-dropdown-menu class="column-selector">
            <el-checkbox-group v-model="localVisibleColumns">
              <el-dropdown-item v-for="col in props.columns" :key="col.prop">
                <el-checkbox :label="col.prop" :disabled="col.disableHide">{{
                  col.title
                }}</el-checkbox>
              </el-dropdown-item>
            </el-checkbox-group>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>

    <el-table
      v-loading="loading"
      :data="data"
      max-height="600"
      :height="height"
      element-loading-text="加载中..."
      size="large"
      show-overflow-tooltip
      style="width: 100%; overflow-x: auto"
      @selection-change="handleSelectionChange"
    >
      <el-table-column v-if="showCheckBox" type="selection" width="55" />
      <el-table-column v-if="showIndex" label="序号" width="80" type="index" />
      <template v-for="column in filteredColumns" :key="column.prop">
        <el-table-column
          :prop="column.prop"
          :label="column.title"
          :width="column.width"
          :fixed="column.fixed"
          :align="column.align"
        >
          <template #default="scope">
            <slot v-if="column.slot" :name="column.prop" :row="scope.row" />
            <span v-else>{{ scope.row[column.prop] ?? "-" }}</span>
          </template>
        </el-table-column>
      </template>
      <template #empty>
        <el-empty description="暂无数据" />
      </template>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Setting } from "@element-plus/icons-vue";

const props = defineProps<{
  columns: any[];
  data: any[];
  showCheckBox: boolean; // 是否展示多选框
  showIndex: boolean; // 显示序号
  loading: boolean;
  height: number;
  visibleColumns?: string[];
  saveKey?: string;
}>();

const emit = defineEmits(["selectRows", "update:visibleColumns"]);

const localVisibleColumns = ref([]);

onMounted(() => {
  const defaultVisible = props.columns.map(c => c.prop);

  if (props.visibleColumns?.length) {
    localVisibleColumns.value = [...props.visibleColumns];
  } else if (props.saveKey && localStorage.getItem(props.saveKey)) {
    localVisibleColumns.value = JSON.parse(localStorage.getItem(props.saveKey));
  } else {
    localVisibleColumns.value = defaultVisible;
  }

  // 强制加入 disableHide 的列（不可被取消）
  props.columns.forEach(col => {
    if (col.disableHide && !localVisibleColumns.value.includes(col.prop)) {
      localVisibleColumns.value.push(col.prop);
    }
  });
});

const filteredColumns = computed(() => {
  return props.columns.filter(c => localVisibleColumns.value.includes(c.prop));
});

watch(localVisibleColumns, val => {
  props.columns.forEach(col => {
    if (col.disableHide && !val.includes(col.prop)) {
      val.push(col.prop);
    }
  });

  emit("update:visibleColumns", [...val]);

  if (props.saveKey) {
    localStorage.setItem(props.saveKey, JSON.stringify(val));
  }
});

// 多选
const handleSelectionChange = (value: any) => {
  emit("selectRows", value);
};
</script>

<style scoped lang="scss">
.table-container {
  padding: 10px;
  background-color: var(--el-bg-color);
}

.table-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 10px;
}

.column-selector {
  padding: 10px;
}

.column-selector .el-dropdown-item {
  padding: 5px 10px;
}
</style>
