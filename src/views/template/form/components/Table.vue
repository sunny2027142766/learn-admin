<template>
  <div class="table-container">
    <el-table
      :data="data"
      v-loading="loading"
      max-height="600"
      :height="height"
      element-loading-text="加载中..."
      size="large"
      show-overflow-tooltip
      style="width: 100%; overflow-x: auto"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="55" v-if="showCheckBox" />
      <el-table-column label="序号" width="80" type="index" v-if="showIndex" />
      <template v-for="column in columns" :key="column.prop">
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
defineProps<{
  columns: any[];
  data: any[];
  showCheckBox: boolean; // 是否展示多选框
  showIndex: boolean; // 显示序号
  loading?: boolean;
  height: number;
}>();

defineOptions({
  name: "Table"
});
const emits = defineEmits(["selectRows"]);

// 多选
const handleSelectionChange = (value: any) => {
  emits("selectRows", value);
};
</script>

<style scoped lang="scss">
.table-container {
  padding: 10px;
  background-color: var(--el-bg-color);
}
</style>
