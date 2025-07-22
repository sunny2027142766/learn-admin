<script setup lang="ts">
import { onClickOutside } from "@vueuse/core";
import { ref, useTemplateRef } from "vue";
import Table from "./Table.vue";

interface TableOption {
  label: string;
  value: any;
  count: number;
  tableConfig: {
    columns: any[];
    tableData: any[];
  };
}

const props = defineProps<{
  options: TableOption[];
  multiple?: boolean;
}>();

const modelValue = defineModel<any>();

const emit = defineEmits<{
  change: [value: any, option: TableOption, event: Event];
  click: [option: TableOption, event: Event];
}>();

const tableConfig = ref<any>([]);
const showTable = ref(false);
const tablePosition = ref({ top: 0, left: 0 });

function isActive(option: TableOption): boolean {
  if (props.multiple && Array.isArray(modelValue.value)) {
    return modelValue.value.includes(option.value);
  }
  return modelValue.value === option.value;
}

function handleButtonGroupChange(option: TableOption, event: Event) {
  if (props.multiple) {
    const currentValues = Array.isArray(modelValue.value)
      ? [...modelValue.value]
      : [];
    const index = currentValues.indexOf(option.value);

    if (index > -1) {
      currentValues.splice(index, 1);
    } else {
      currentValues.push(option.value);
    }

    modelValue.value = currentValues;
    emit("change", currentValues, option, event);
  } else {
    modelValue.value = option.value;
    emit("change", option.value, option, event);
  }

  emit("click", option, event);
}

const handleTableButtonClick = (option: TableOption, event: any) => {
  handleButtonGroupChange(option, event);

  tablePosition.value = {
    top: 100,
    left: 550
  };

  tableConfig.value = option.tableConfig;
  showTable.value = true;
};

const closeTable = () => {
  showTable.value = false;
};

// 点击外部关闭选择区域
const tablePopupRef = useTemplateRef<HTMLElement>("tablePopup");

onClickOutside(tablePopupRef, () => closeTable());
</script>

<template>
  <div class="table-button-group-container">
    <div
      v-for="option in options"
      :key="option.value"
      class="option-btn group-btn table-button"
      :class="{ active: isActive(option) }"
      @click="handleTableButtonClick(option, $event)"
    >
      {{ option.label }}
      <span class="count">({{ option.count }})</span>
    </div>
  </div>
  <Teleport to="body">
    <Transition name="table-fade">
      <div
        v-show="showTable"
        class="table-popup"
        ref="tablePopup"
        :style="{
          position: 'absolute',
          top: tablePosition.top + 'px',
          left: tablePosition.left + 'px',
          zIndex: 888
        }"
      >
        <div class="table-header">
          <span>详细信息</span>
          <button class="close-btn" @click="closeTable">×</button>
        </div>
        <div class="table-content">
          <Table
            :columns="tableConfig.columns"
            :data="tableConfig.tableData"
            :height="250"
            show-check-box
            show-index
          />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped>
.table-button-group-container {
  width: 100%;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  border-radius: 2px;
  border: 1px solid #00a3ff;
  padding: 8px;

  .option-btn {
    width: 82px;
    height: 26px;
    box-sizing: border-box;
    text-align: center;
    line-height: 26px;
    color: #ffffff;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.3s ease;
    border-radius: 20px;
    border: 1px solid #00a3ff;
  }

  .option-btn:hover {
    background: rgba(0, 163, 255, 0.9);
    transform: translateY(-1px);
  }

  .option-btn.active {
    background: #4788ff;
    border-color: #4788ff;
    box-shadow: 0 4px 12px rgba(71, 136, 255, 0.4);
  }

  .group-btn {
    width: fit-content;
    border-radius: 2px;
    padding: 8px;
    display: flex;
    align-items: center;
    gap: 4px;
    background: #22507a;
    border: none;
  }

  .group-btn .active {
    background: rgba(13, 116, 251, 0.9);
    box-shadow: none;
  }

  .count {
    font-size: 11px;
    opacity: 0.8;
  }

  .table-popup {
    width: 280px;
    background: rgba(2, 30, 60, 0.95);
    border: 1px solid #00a3ff;
    border-radius: 8px;
    backdrop-filter: blur(10px);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  }

  .table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    font-size: 14px;
    font-weight: 600;
    color: #ffffff;
  }

  .close-btn {
    background: none;
    border: none;
    color: #ffffff;
    font-size: 18px;
    cursor: pointer;
    padding: 0;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: background-color 0.3s ease;

    &:hover {
      background-color: rgba(255, 255, 255, 0.1);
    }
  }

  .table-content {
    max-height: 300px;
    overflow-y: auto;
    padding: 8px;
  }
}

.table-fade-enter-active,
.table-fade-leave-active {
  transition: all 0.3s ease;
}

.table-fade-enter-from,
.table-fade-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}
</style>
