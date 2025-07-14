<!-- TableFormBuilder 使用示例 -->
<script setup lang="ts">
import { ref, reactive } from "vue";
import { ElMessage } from "element-plus";
import TableFormBuilder from "./components/TableFormBuilder.vue";

// 表单数据
const formData = ref({
  signatures: [],

  deviceNum: "",
  deviceType: "",
  deviceObj: "",

  canPrevent: undefined,
  sizeHeight: "",
  jsqHeight: "",

  checkResult: "",
  checkMethod: "",
  checkJudgement: "",

  materialStandard: "",
  materialResult: "",
  materialHandle: "",

  processingRequirement: "",
  processHandle: "",
  processResult: ""
});

// 表格配置
const tableConfig = reactive([
  {
    id: "header_row",
    canDeleteRow: false,
    cells: [
      {
        label: "罐区",
        colspan: 20,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        type: "signaturePad",
        key: "signatures",
        colspan: 4,
        isEditable: true,
        canAddRow: false,
        canAddCol: false
      }
    ]
  },
  {
    id: "sub_header_row1",
    canDeleteRow: false,
    cells: [
      {
        label: "储藏数量",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "deviceNum",
        type: "input",
        colspan: 6,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入储藏数量"
        }
      },
      {
        label: "储罐类型",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "deviceType",
        type: "input",
        colspan: 6,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入储存类型"
        }
      },
      {
        label: "储存物质",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "deviceObj",
        type: "input",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入储存物质"
        }
      }
    ]
  },
  {
    id: "sub_header_row2",
    canDeleteRow: false,
    cells: [
      {
        label: "通气管是否带阻火器",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "canPrevent",
        type: "select",
        colspan: 6,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请选择是否带组火器",
          options: [
            { label: "是", value: "1" },
            { label: "否", value: "0" }
          ]
        }
      },
      {
        label: "储罐尺寸和高度",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "sizeHeight",
        type: "input",
        colspan: 6,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入储罐尺寸和高度",
          width: "80px"
        }
      },
      {
        label: "接闪器高度",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "jsqHeight",
        type: "input",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入接闪器高度"
        }
      }
    ]
  },
  {
    id: "title_row",
    canDeleteRow: false,
    cells: [
      {
        label: "序号",
        colspan: 2,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "检测子项内容",
        colspan: 9,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "判定标准及要点",
        colspan: 7,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "检测结果",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "判断结论",
        colspan: 3,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      }
    ]
  },
  {
    id: "check_row_1",
    canDeleteRow: false,
    canAddRow: false,
    cells: [
      {
        label: "D1",
        colspan: 2,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "接闪器",
        rowspan: 5,
        colspan: 2,
        isEditable: false,
        canAddRow: true,
        canAddCol: false,
        canDeleteRow: true
      },
      {
        label: "类型和方式",
        colspan: 7,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "checkMethod",
        type: "input",
        colspan: 7,
        isEditable: true,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "checkResult",
        type: "select",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请选择结果",
          options: [
            { label: "合格", value: "pass" },
            { label: "不合格", value: "fail" }
          ]
        }
      },
      {
        key: "checkJudgement",
        colspan: 3,
        type: "input",
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入判断结论"
        }
      }
    ]
  },
  {
    id: "material_row",
    canDeleteRow: false,
    cells: [
      {
        label: "D2",
        colspan: 2,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "材料和规格",
        colspan: 7,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "materialStandard",
        type: "input",
        colspan: 7,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入判定标准及要点"
        }
      },
      {
        key: "materialResult",
        type: "select",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请选择检测结果",
          options: [
            { label: "合格", value: "pass" },
            { label: "不合格", value: "fail" }
          ]
        }
      },
      {
        key: "materialHandle",
        type: "input",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入判断结论"
        }
      }
    ]
  },
  {
    id: "process_section",
    canDeleteRow: false,
    canAddRow: false,
    cells: [
      {
        label: "D3",
        colspan: 2,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        label: "安装工艺和现状",
        colspan: 7,
        isEditable: false,
        canAddRow: false,
        canAddCol: false
      },
      {
        key: "processingRequirement",
        type: "input",
        colspan: 7,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "注：罐体本身做接闪器时，可填 “—” "
        }
      },
      {
        key: "processResult",
        type: "input",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入检测结果"
        }
      },
      {
        key: "processHandle",
        type: "input",
        colspan: 3,
        isEditable: true,
        canAddRow: false,
        canAddCol: false,
        props: {
          placeholder: "请输入判断结论"
        }
      }
    ]
  }
]);

// 校验规则
const rules = {
  deviceType: [{ required: true, message: "请选择存储类型", trigger: "blur" }],
  materialStandard: [
    { required: true, message: "请选择判断标准", trigger: "blur" }
  ],
  checkResult: [
    { required: true, message: "请选择检测结果", trigger: "change" }
  ]
};

// 表单引用
const tableFormRef = ref();

// 验证表单
const validateForm = async () => {
  try {
    await tableFormRef.value.validate();
    ElMessage.success("表单验证通过");
    console.log("表单数据:", formData.value);
  } catch (error) {
    ElMessage.error("表单验证失败");
    console.error("验证失败:", error);
  }
};

// 重置表单
const resetForm = () => {
  formData.value = {};
  ElMessage.success("表单已重置");
};

// 获取当前配置
const getCurrentConfig = () => {
  const config = tableFormRef.value.getCurrentConfig();
  console.log("当前配置:", config);
  ElMessage.success("配置已输出到控制台");
};
</script>

<template>
  <div class="table-form-example">
    <div class="header">
      <h2>TableFormBuilder 组件示例</h2>
      <div class="actions">
        <el-button type="primary" @click="validateForm">验证表单</el-button>
        <el-button @click="resetForm">重置表单</el-button>
        <el-button type="info" @click="getCurrentConfig">获取配置</el-button>
      </div>
    </div>

    <div class="form-container">
      <TableFormBuilder
        ref="tableFormRef"
        v-model="formData"
        show-add-button
        :table-config="tableConfig"
        :rules="rules"
        :bordered="true"
      >
        <!-- 自定义插槽示例 -->
        <template #processingRequirement="{ modelValue, ...props }">
          <el-input
            v-model="formData.processingRequirement"
            type="textarea"
            placeholder="注：墙体本身整装控制配线，可削弱→"
            :rows="2"
            v-bind="props"
          />
        </template>

        <template #checkMethod="{ modelValue, ...props }">
          <div style="background: #007bff; color: #67c23a">我是插槽渲染的</div>
          <el-input
            v-model="formData.checkMethod"
            placeholder="请输入判定标准及要点"
            v-bind="props"
          />
        </template>
      </TableFormBuilder>
      <div class="data-preview">
        <h3>表单数据预览：</h3>
        <pre>{{ JSON.stringify(formData, null, 2) }}</pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.table-form-example {
  padding: 20px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.header h2 {
  margin: 0;
  color: #303133;
}

.actions {
  display: flex;
  gap: 10px;
}

.form-container {
  margin-bottom: 30px;
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  gap: 8px;
}

.data-preview {
  background: #f5f7fa;
  padding: 15px;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}

.data-preview h3 {
  margin-top: 0;
  color: #606266;
}

.data-preview pre {
  background: #fff;
  padding: 10px;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  overflow-x: auto;
  font-size: 12px;
  color: #303133;
}
</style>
