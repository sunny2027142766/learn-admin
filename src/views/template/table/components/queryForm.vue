<template>
  <el-card>
    <el-row>
      <el-col :span="18">
        <FormBuilder />
      </el-col>
      <el-col :span="6">
        <el-button :loading="queryLoading" type="primary" @click="queryHandle"
          >查询
        </el-button>
        <el-button type="warning" @click="addHandle">添加</el-button>
        <el-button :loading="deleteLoading" type="danger" @click="deleteHandle"
          >删除
        </el-button>
      </el-col>
    </el-row>
  </el-card>
</template>

<script setup lang="ts">
import { reactive, computed } from "vue";
import { FormRules } from "element-plus";
import { useFormBuilder } from "@/views/template/form/hooks/useFormBuilder";

defineProps(["queryLoading", "deleteLoading"]);
const emits = defineEmits(["onQuery", "onAdd", "onDelete"]);

const formData = reactive({
  name: undefined,
  age: undefined,
  sex: undefined,
  signatures: []
});

const formItems = computed(() => [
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
    hidden: formData.name === "大猩猩",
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
    span: 12
  },
  {
    label: "拍照上传",
    key: "files",
    type: "cameraUploader",
    span: 12,
    onUpload: (formData: FormData) => {
      console.log(`[zcy]: formData`, formData);
    }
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

const { FormBuilder } = useFormBuilder({
  rules,
  formItems,
  modelValue: formData
});

// 查询
const queryHandle = () => {
  // TODO 这里可以将数据处理为后端所需要的格式，例如时间格式化，字段拼接等等
  const newInfo = { ...formData };
  emits("onQuery", newInfo);
};
// 新增
const addHandle = () => {
  emits("onAdd");
};
// 删除
const deleteHandle = () => {
  emits("onDelete");
};
</script>
