<!-- TableFormBuilder.vue -->
<script setup lang="ts">
import {
  ElInput,
  ElInputNumber,
  ElOption,
  ElSelect,
  ElButton,
  ElIcon,
  type FormInstance,
  type FormRules
} from "element-plus";
import { Plus, Delete } from "@element-plus/icons-vue";
import {
  computed,
  reactive,
  watch,
  useTemplateRef,
  h,
  useSlots,
  type Component
} from "vue";
import SignaturePad from "../../form/components/SignaturePad.vue";

defineOptions({
  name: "TableFormBuilder"
});

interface CellConfig {
  key?: string;
  label?: string;
  type?: string | Component;
  props?: any;
  rowspan?: number;
  colspan?: number;
  isEditable?: boolean;
  canAddRow?: boolean;
  canAddCol?: boolean;
  rules?: any[];
  component?: Component;
  slots?: any;
  span?: number;
  hidden?: boolean;
}

interface RowConfig {
  cells: CellConfig[];
  canAddRow?: boolean;
  canDeleteRow?: boolean;
  id?: string;
}

const props = defineProps<{
  tableConfig: RowConfig[];
  rules?: FormRules;
  bordered?: boolean;
  showAddButton?: boolean;
}>();

const modelValue = defineModel();

const formInstance = useTemplateRef<FormInstance>("formRef");
const slots = useSlots();

// 内部状态管理
const state = reactive({
  currentConfig: [] as RowConfig[],
  maxCols: 0
});

// 初始化配置
const initializeConfig = () => {
  state.currentConfig = JSON.parse(JSON.stringify(props.tableConfig));
  updateMaxCols();
};

// 更新最大列数
const updateMaxCols = () => {
  let maxCols = 0;
  state.currentConfig.forEach(row => {
    let colCount = 0;
    row.cells.forEach(cell => {
      colCount += cell.colspan || 1;
    });
    maxCols = Math.max(maxCols, colCount);
  });
  state.maxCols = maxCols;
};

// 监听配置变化
watch(() => props.tableConfig, initializeConfig, {
  immediate: true,
  deep: true
});

// 组件映射
function transformOptions(component: Component, optionsComponent: Component) {
  return (props: {
    options: {
      label: string;
      value: string;
      slots: any;
    }[];
  }) => {
    const { options = [] } = props;
    return h(component, props, () => {
      return options.map(item => {
        let _slots = item.slots;
        if (typeof _slots === "string") {
          _slots = slots[_slots];
        }
        return h(optionsComponent, item, _slots);
      });
    });
  };
}

const componentMap = {
  input: ElInput,
  number: ElInputNumber,
  select: transformOptions(ElSelect, ElOption),
  signaturePad: SignaturePad
};

function getComponent(item: CellConfig) {
  const { type, component } = item;

  if (component) return component;

  // 函数式组件或者有状态的组件
  if (type && typeof type !== "string") {
    return type;
  }

  return componentMap[type || "input"]; // 不传type,默认为input
}

const rootProps = [
  "label",
  "key",
  "type",
  "rowspan",
  "colspan",
  "isEditable",
  "canAddRow",
  "canAddCol",
  "rules",
  "component",
  "slots",
  "span",
  "hidden"
];

function omit(obj: any, fields: any) {
  const shallowCopy = Object.assign({}, obj);
  for (let i = 0; i < fields.length; i += 1) {
    const key = fields[i];
    delete shallowCopy[key];
  }
  return shallowCopy;
}

function getProps(item: CellConfig) {
  if (item.props) return item.props;
  return omit(item, rootProps);
}

// 添加行
const addRow = (afterIndex: number, template?: RowConfig) => {
  const newRow: RowConfig = template
    ? JSON.parse(JSON.stringify(template))
    : {
        cells: Array(state.maxCols)
          .fill(null)
          .map(() => ({
            key: `new_${Date.now()}_${Math.random()}`,
            label: "",
            type: "input",
            isEditable: true
          })),
        canDeleteRow: true,
        id: `row_${Date.now()}`
      };

  // 如果有模板，需要更新key以避免冲突
  if (template) {
    newRow.cells.forEach(cell => {
      if (cell.key) {
        cell.key = `${cell.key}_${Date.now()}`;
      }
    });
    newRow.id = `row_${Date.now()}`;
  }

  state.currentConfig.splice(afterIndex + 1, 0, newRow);
  updateMaxCols();
};

// 删除行
const deleteRow = (index: number) => {
  if (state.currentConfig[index]?.canDeleteRow !== false) {
    state.currentConfig.splice(index, 1);
    updateMaxCols();
  }
};

// 添加列
const addCol = (cellIndex: number, rowIndex: number) => {
  const templateCell = state.currentConfig[rowIndex].cells[cellIndex];
  const newCell: CellConfig = {
    ...JSON.parse(JSON.stringify(templateCell)),
    key: `${templateCell.key}_${Date.now()}`
  };

  // 在所有行的对应位置添加新列
  state.currentConfig.forEach((row, rIndex) => {
    if (rIndex === rowIndex) {
      row.cells.splice(cellIndex + 1, 0, newCell);
    } else {
      // 其他行添加空白单元格或扩展现有单元格
      const emptyCellOrExtend: CellConfig = {
        key: `empty_${Date.now()}_${rIndex}`,
        label: "",
        type: "input",
        isEditable: true
      };
      row.cells.splice(cellIndex + 1, 0, emptyCellOrExtend);
    }
  });

  updateMaxCols();
};

// 渲染单元格内容
const renderCellContent = (
  cell: CellConfig,
  rowIndex: number,
  cellIndex: number
) => {
  if (!cell.isEditable) {
    return cell.label || "";
  }

  const component = getComponent(cell);
  const props = getProps(cell);

  return h(component, {
    ...props,
    modelValue: modelValue.value?.[cell.key!],
    "onUpdate:modelValue": (value: any) => {
      if (!modelValue.value) {
        modelValue.value = {};
      }
      modelValue.value[cell.key!] = value;
    }
  });
};

// 获取单元格样式
const getCellStyle = (cell: CellConfig) => {
  return {
    border: props.bordered !== false ? "1px solid #dcdfe6" : "none",
    padding: "8px 12px",
    minHeight: "40px",
    verticalAlign: "top",
    position: "relative"
  };
};

// 暴露方法
defineExpose({
  validate(...args: any) {
    return formInstance.value?.validate(...args);
  },
  addRow,
  deleteRow,
  addCol,
  getCurrentConfig: () => state.currentConfig
});
</script>

<template>
  <div class="table-form-builder">
    <el-form ref="formRef" :rules="rules" :model="modelValue">
      <table
        class="table-form-table"
        :style="{
          width: '100%',
          borderCollapse: 'collapse',
          border: bordered !== false ? '1px solid #dcdfe6' : 'none'
        }"
      >
        <tbody>
          <tr
            v-for="(row, rowIndex) in state.currentConfig"
            :key="row.id || rowIndex"
          >
            <td
              v-for="(cell, cellIndex) in row.cells"
              :key="cell.key || cellIndex"
              :rowspan="cell.rowspan"
              :colspan="cell.colspan"
              :style="getCellStyle(cell)"
              class="table-form-cell"
            >
              <!-- 插槽支持 -->
              <slot
                v-if="cell.key && $slots[cell.key]"
                :name="cell.key"
                v-bind="{
                  ...getProps(cell),
                  rowIndex,
                  cellIndex,
                  cell,
                  modelValue: modelValue?.[cell.key!]
                }"
              />

              <!-- 默认内容 -->
              <div v-else class="cell-content">
                <!-- 标签 -->
                <div v-if="cell.label && !cell.isEditable" class="cell-label">
                  {{ cell.label }}
                </div>

                <!-- 可编辑内容 -->
                <div v-if="cell.isEditable" class="cell-input">
                  <el-form-item :prop="cell.key">
                    <component
                      :is="getComponent(cell)"
                      v-bind="getProps(cell)"
                      v-model="modelValue[cell.key!]"
                      :style="{ width: '100%' }"
                    />
                  </el-form-item>
                </div>

                <!-- 静态内容 -->
                <div v-else-if="!cell.label" class="cell-static">
                  {{ cell.key ? modelValue?.[cell.key] : "" }}
                </div>
              </div>

              <!-- 操作按钮 -->
              <div v-if="showAddButton !== false" class="cell-actions">
                <!-- 添加行按钮 -->
                <el-button
                  v-if="cell.canAddRow"
                  type="primary"
                  :icon="Plus"
                  size="small"
                  circle
                  class="add-row-btn"
                  @click="addRow(rowIndex, row)"
                  title="添加行"
                />

                <!-- 添加列按钮 -->
                <el-button
                  v-if="cell.canAddCol"
                  type="primary"
                  :icon="Plus"
                  size="small"
                  circle
                  class="add-col-btn"
                  @click="addCol(cellIndex, rowIndex)"
                  title="添加列"
                />

                <!-- 删除行按钮 -->
                <el-button
                  v-if="row.canDeleteRow && state.currentConfig.length > 1"
                  type="danger"
                  :icon="Delete"
                  size="small"
                  circle
                  class="delete-row-btn"
                  @click="deleteRow(rowIndex)"
                  title="删除行"
                />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </el-form>
  </div>
</template>

<style scoped>
.table-form-builder {
  width: 100%;
}

.table-form-table {
  font-family: "Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB",
    "Microsoft YaHei", Arial, sans-serif;
  font-size: 14px;
}

.table-form-cell {
  position: relative;
  background: #fff;
  transition: background-color 0.2s;
}

.table-form-cell:hover {
  background: #f5f7fa;
}

.cell-content {
  display: flex;
  flex-direction: column;
  min-height: 32px;
  align-items: flex-start;
  justify-content: center;
}

.cell-label {
  font-weight: 500;
  color: #303133;
  margin-bottom: 4px;
  text-align: center;
  width: 100%;
}

.cell-input {
  width: 100%;
}

.cell-static {
  color: #606266;
  padding: 4px 0;
  word-break: break-all;
}

.cell-actions {
  position: absolute;
  top: 2px;
  right: 2px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.table-form-cell:hover .cell-actions {
  opacity: 1;
}

.add-row-btn,
.add-col-btn,
.delete-row-btn {
  width: 20px !important;
  height: 20px !important;
  min-height: 20px !important;
  padding: 0 !important;
}

.add-row-btn {
  background: #67c23a;
  border-color: #67c23a;
}

.add-col-btn {
  background: #409eff;
  border-color: #409eff;
}

.delete-row-btn {
  background: #f56c6c;
  border-color: #f56c6c;
}

/* 响应式支持 */
@media (max-width: 768px) {
  .table-form-table {
    font-size: 12px;
  }

  .table-form-cell {
    padding: 6px 8px;
  }
}
</style>
