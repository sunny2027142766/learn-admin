<template>
  <div class="form-renderer">
    <section v-for="(section, sIndex) in schema.sections" :key="sIndex">
      <h3 v-if="section.title" class="section-title">{{ section.title }}</h3>
      <table class="form-table">
        <tbody>
        <template v-for="(row, rIndex) in getSectionRows(section, sIndex)" :key="rIndex">
          <tr>
            <template v-for="(cell, cIndex) in row.cells" :key="cIndex">
              <td
                :colspan="cell.colspan || 1"
                :rowspan="cell.rowspan || 1"
                :style="cell.style"
              >
                <component
                  :is="getComponentType(cell)"
                  v-model="getFormModelValue(cell, sIndex, rIndex)[cell.key]"
                  v-if="isField(cell)"
                  v-bind="getProps(cell)"
                />
                <template v-else>{{ cell.label }}</template>
              </td>
            </template>
          </tr>
        </template>
        </tbody>
      </table>
      <div v-if="section.repeatable" class="actions">
        <el-button type="primary" size="small" @click="addSectionRow(sIndex)">添加一行</el-button>
        <el-button type="danger" size="small" @click="removeSectionRow(sIndex)">删除最后一行</el-button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue'
import {ElInput, ElSelect, ElOption, ElRadioGroup, ElRadio, ElDatePicker} from 'element-plus'

interface CellOption {
  label: string
  value: string
}

interface FormCell {
  type: string
  label?: string
  key?: string
  options?: CellOption[]
  colspan?: number
  rowspan?: number
  placeholder?: string
  style?: any
}

interface FormRow {
  cells: FormCell[]
}

interface FormSection {
  title?: string
  rows: FormRow[]
  repeatable?: boolean
}

interface FormSchema {
  sections: FormSection[]
}

defineProps<{ schema: FormSchema; modelValue: any }>()
const emit = defineEmits(['update:modelValue'])

function isField(cell: FormCell) {
  return ['input', 'select', 'radio', 'date', 'textarea'].includes(cell.type) && !!cell.key
}

function getComponentType(cell: FormCell) {
  switch (cell.type) {
    case 'input':
      return ElInput
    case 'textarea':
      return ElInput
    case 'select':
      return 'select-field'
    case 'radio':
      return 'radio-field'
    case 'date':
      return ElDatePicker
    default:
      return 'span'
  }
}

function getProps(cell: FormCell) {
  const common = {placeholder: cell.placeholder || '', clearable: true}
  if (cell.type === 'textarea') return {...common, type: 'textarea', rows: 2}
  if (cell.type === 'date') return {...common, type: 'date', format: 'YYYY-MM-DD'}
  return common
}

function getFormModelValue(cell: FormCell, sectionIndex: number, rowIndex: number) {
  const section = schema.sections[sectionIndex]
  if (section.repeatable) {
    const key = `__repeat_${sectionIndex}`
    if (!modelValue[key]) modelValue[key] = []
    if (!modelValue[key][rowIndex]) modelValue[key][rowIndex] = {}
    return modelValue[key][rowIndex]
  } else {
    return modelValue
  }
}

function getSectionRows(section: FormSection, sectionIndex: number) {
  if (section.repeatable) {
    const key = `__repeat_${sectionIndex}`
    return (modelValue[key] || []).map(() => section.rows[0])
  }
  return section.rows
}

function addSectionRow(sectionIndex: number) {
  const key = `__repeat_${sectionIndex}`
  if (!modelValue[key]) modelValue[key] = []
  modelValue[key].push({})
}

function removeSectionRow(sectionIndex: number) {
  const key = `__repeat_${sectionIndex}`
  if (modelValue[key] && modelValue[key].length > 0) modelValue[key].pop()
}
</script>

<style scoped>
.form-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 16px;
}

.form-table td {
  border: 1px solid #dcdfe6;
  padding: 8px;
  vertical-align: top;
}

.section-title {
  font-weight: bold;
  margin-bottom: 8px;
  font-size: 16px;
}

.actions {
  margin-bottom: 24px;
  display: flex;
  gap: 10px;
}
</style>
