<script setup lang="ts">
import FormBuilder from "./components/FormBuilder.vue";
import { computed, reactive } from "vue";

const formData = reactive({
  name: []
});

const formItems = computed(() => [
  {
    label: "姓名",
    key: "name",
    type: "tableButtonGroup",
    options: [
      {
        label: "责任人",
        value: "责任人",
        count: 1,
        tableConfig: {
          columns: [
            {
              title: "姓名",
              prop: "name",
              width: 100,
              fixed: "left",
              align: "center"
            },
            {
              title: "年龄",
              prop: "age",
              width: 100,
              align: "center"
            },
            {
              title: "性别",
              prop: "sex",
              width: 100,
              align: "center"
            }
          ],
          tableData: [
            {
              name: "张三",
              age: 18,
              sex: "男"
            },
            {
              name: "李四",
              age: 20,
              sex: "女"
            }
          ]
        }
      }
    ]
  }
]);
</script>

<template>
  <el-card>
    <FormBuilder :form-items="formItems" v-model="formData" />
  </el-card>
</template>

<style scoped lang="scss"></style>
