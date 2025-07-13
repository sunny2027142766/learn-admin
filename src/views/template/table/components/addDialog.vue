<template>
  <el-dialog
    :model-value="visible"
    title="新建板块"
    width="500"
    @close="cancelHandle"
  >
    <el-form ref="addFormRef" :model="info" :rules="rules">
      <el-form-item label="名称" label-width="60px" prop="title">
        <el-input v-model="info.title"/>
      </el-form-item>
      <el-form-item label="序号" label-width="60px" prop="orderNum">
        <el-input type="number" v-model="info.orderNum"/>
      </el-form-item>
      <el-form-item label="说明" label-width="60px" prop="content">
        <el-input type="textarea" :rows="5" v-model="info.content"/>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="confirmHandle">确认</el-button>
        <el-button @click="cancelHandle">取消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import {reactive, ref} from "vue";
import {ElMessage} from "element-plus";

defineProps(["visible"]);

const emits = defineEmits(["onCancel"]);

const addFormRef = ref();

const defInfo = {
  title: "",
  orderNum: undefined,
  content: "",
};
const info = reactive<any>({...defInfo});

const cancelHandle = () => {
  addFormRef.value.resetFields();
  emits("onCancel");
};

function addPlateApi(params: any): Promise<any> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve({
        msg: "我是结果",
        params: params
      })
    }, 2000)
  })
}

const confirmHandle = async () => {
  await addFormRef.value.validate((valid: boolean, _fields: any) => {
    if (valid) {
      // TODO 调用api
      addPlateApi({...info}).then((res) => {
        const {data} = res;
        if (data.code == 200) {
          ElMessage.success("添加成功");
          addFormRef.value.resetFields();
          emits("onCancel", true);
        } else {
          ElMessage.error(data.msg);
          cancelHandle();
        }
      });
    } else {
      // console.log("验证不通过", fields);
    }
  });
};

const rules = reactive({
  title: [{required: true, message: "请输入名称", trigger: "blur"}],
  orderNum: [{required: true, message: "请输入序号", trigger: "blur"}],
  content: [{required: true, message: "请输入板块说明", trigger: "blur"}],
});
</script>

<style scoped lang="scss"></style>
