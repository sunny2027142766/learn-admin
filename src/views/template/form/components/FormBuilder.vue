<script setup lang="ts">
import {
  ElInput,
  ElInputNumber,
  ElOption,
  ElSelect,
  type FormInstance,
  type FormRules
} from "element-plus";
import { computed, useTemplateRef, h, useSlots, type Component } from "vue";
import SignaturePad from "./SignaturePad.vue";
import TableButtonGroup from "./TableButtonGroup.vue";
import CameraUploader from "./CameraUploader.vue";

defineOptions({
  name: "FormBuilder"
});

const props = defineProps<{
  formItems: any[];
  rules?: FormRules;
}>();

const modelValue = defineModel();

const formInstance = useTemplateRef<FormInstance>("formRef");

const items = computed(() => props.formItems.filter(item => !item.hidden));

const slots = useSlots();

function transformOptions(component: Component, optionsComponent: Component) {
  return (props: {
    options: { label: string; value: string; slots: any }[];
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
  signaturePad: SignaturePad,
  tableButtonGroup: TableButtonGroup,
  cameraUploader: CameraUploader
};

function getComponent(item) {
  const { type } = item;
  // 函数式组件或者有状态的组件
  if (type && typeof type !== "string") {
    return type;
  }

  return componentMap[type || "input"]; // 不传type,默认为input
}

const rootProps = ["label", "key", "type"];

function omit(obj: any, fields: any) {
  const shallowCopy = Object.assign({}, obj);
  for (let i = 0; i < fields.length; i += 1) {
    const key = fields[i];
    delete shallowCopy[key];
  }
  return shallowCopy;
}

function getProps(item: Record<string, any>) {
  if (item.props) return item.props;
  return omit(item, rootProps);
}

defineExpose({
  validate(...args: any) {
    return formInstance.value.validate(...args);
  }
});
</script>

<template>
  <el-form ref="formRef" :rules="rules" :model="modelValue">
    <el-row :gutter="20">
      <el-col v-for="item in items" :key="item.key" :span="item.span || 24">
        <el-form-item :label="item.label" :prop="item.key">
          <slot :name="item.key" v-bind="getProps(item)">
            <component
              :is="getComponent(item)"
              v-bind="getProps(item)"
              v-model="modelValue[item.key]"
            />
          </slot>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>
