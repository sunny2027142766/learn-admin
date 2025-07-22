<script setup lang="ts">
import FormBuilder from "./components/FormBuilder.vue";
import { computed, h, reactive, useTemplateRef } from "vue";
import { FormRules } from "element-plus";
import { useFormBuilder } from "@/views/template/form/hooks/useFormBuilder";

const formInstance = useTemplateRef<any>("formRef");

const formData = reactive({
  name: undefined,
  age: undefined,
  sex: undefined,
  animalSex: undefined,
  custom: undefined,
  slotComp: undefined
});

const formItems = computed(() => [
  {
    label: "姓名",
    key: "name",
    placeholder: "输入年龄",
    span: 12,
    onClick() {
      console.log("[zcy:] onClick ===> name ");
    }
  },
  {
    label: "年龄",
    key: "age",
    span: 12,
    type: "number",
    placeholder: "输入年龄",
    onInput(value: number) {
      console.log("[zcy:] onInput ===> age ", value);
    }
  },
  {
    label: "性别",
    key: "sex",
    type: "select",
    hidden: true,
    props: {
      placeholder: "请选择性别",
      options: [
        { label: "男", value: 1 },
        { label: "女", value: 2 }
      ]
    }
  },
  {
    label: "宠物性别",
    key: "animalSex",
    type: "select",
    hidden: formData.name === "动物",
    props: {
      placeholder: "请选择性别",
      options: [
        { label: "雄性", value: 1 },
        { label: "雌性", value: 2 }
      ]
    }
  },
  {
    label: "自定义",
    key: "custom",
    type: () => h("div", {}, "hello world")
  },
  {
    label: "插槽",
    key: "slotComp",
    content: "我是内容"
  }
]);

const rules: FormRules = {
  name: [
    { required: true, message: "请输入姓名", trigger: "blur" },
    { min: 3, max: 5, message: "长度是3-5", trigger: "blur" }
  ],
  age: [
    {
      type: "number",
      required: true,
      message: "请输入年龄",
      trigger: "blur"
    }
  ]
};

async function onSubmit() {
  await formInstance.value.validate();
  console.log("[zcy:] ===> formData ", formData);
}

// 通过组合式函数创建
const formData2 = reactive({
  name: undefined,
  age: undefined,
  sex: undefined,
  signatures: []
});

const formItems2 = computed(() => [
  {
    label: "姓名",
    key: "name",
    placeholder: "输入姓名(输入 `大猩猩` 不能进行选择性别)",
    span: 14,
    onClick() {
      console.log("[zcy:] onClick ===> name ");
    }
  },
  {
    label: "年龄",
    key: "age",
    span: 10,
    type: "number",
    placeholder: "输入年龄",
    onInput(value: number) {
      console.log("[zcy:] onInput ===> age ", value);
    }
  },
  {
    label: "性别",
    key: "sex",
    type: "select",
    span: 24,
    hidden: formData2.name === "大猩猩",
    props: {
      placeholder: "请选择性别",
      options: [
        { label: "男", value: 1 },
        { label: "女", value: 2 }
      ]
    }
  },
  {
    label: "签名",
    key: "signatures",
    type: "signaturePad",
    span: 12,
    onSave(dataUrl: string) {
      console.log("[zcy:] ===> 签名dataUrl ", dataUrl);
    }
  }
]);

const rules2: FormRules = {
  name: [
    { required: true, message: "请输入姓名", trigger: "blur" },
    { min: 3, max: 5, message: "长度是3-5", trigger: "blur" }
  ],
  age: [
    {
      type: "number",
      required: true,
      message: "请输入年龄",
      trigger: "blur"
    }
  ]
};

const { FormBuilder: Form2, validate: form2Validate } = useFormBuilder({
  rules: rules2,
  formItems: formItems2,
  modelValue: formData2
});

const onSubmit2 = async () => {
  await form2Validate();
  console.log("[zcy:] ===> formData2 ", formData2);
};
</script>

<template>
  <el-card>
    <FormBuilder
      ref="formRef"
      :form-items="formItems"
      v-model="formData"
      :rules="rules"
    >
      <template #slotComp="{ content }">
        <div>
          <span style="background: #1f0c38; color: #fff"
            >我是通过插槽渲染的</span
          >
          <span>我接收到的参数:</span>
          <span :style="{ color: '#0ff' }">{{ content }}</span>
        </div>
      </template>
    </FormBuilder>
    <el-button @click="onSubmit">提交</el-button>
  </el-card>

  <el-card>
    <Form2 />
    <el-button @click="onSubmit2">提交</el-button>
  </el-card>
</template>

<style scoped lang="scss"></style>
