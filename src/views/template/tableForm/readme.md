```vue

<script setup lang="ts">
  import {
    ElInput,
    ElInputNumber,
    ElOption,
    ElSelect,
    type FormInstance,
    type FormRules
  } from "element-plus";
  import {computed, useTemplateRef, h, useSlots, type Component} from "vue";
  import SignaturePad from "./SignaturePad.vue";

  defineOptions({
    name: "FormBuilder"
  });

  const props = defineProps<{
    formItems: any[];
    rules: FormRules;
  }>();

  const modelValue = defineModel();

  const formInstance = useTemplateRef<FormInstance>("formRef");

  const items = computed(() => props.formItems.filter(item => !item.hidden));

  const slots = useSlots();

  function transformOptions(component: Component, optionsComponent: Component) {
    return (props: {
      options: { label: string; value: string; slots: any }[];
    }) => {
      const {options = []} = props;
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

  function getComponent(item) {
    const {type} = item;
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
```

上面是我的FormBuilder组件，现在其展示形式是form形式的
现在我想对其进行扩展，将其扩展为tableForm的形式，即通过table组件将form表单嵌入其中，我需要怎么做？
你需要帮我写一个 TableFormBuilder 组件
需要满足以下需求点：

1. 表格表单可进行自定义的行列合并，最终合并成一个类似于word表单的形式
2. 表格的行列项可根据其属性动态的决定其是否可以增加，增加一行或者一列后，需要对新添加的合并到上一项中，合并规则与上一项相同
3. 最终的结果是一个双向绑定的formData对象,实现数据项的双向绑定
4. 表格表单的每一项需要支持自定义组件，支持插槽，支持自定义校验规则
5. 最终的展现形式是word表格的形式，需要有边框和行列合并，所有的渲染通过数据去驱动
