<script setup lang="ts">
// API URL:  http://localhost/fanglei/pro/info/list?proCategoryId=2&pageNum=1&pageSize=10

import { usePageByGet, useDelete } from "@/hooks";
import { ElMessage } from "element-plus";
import QueryForm from "./components/queryForm.vue";
import AddDialog from "./components/addDialog.vue";
import EditDialog from "./components/editDialog.vue";
import Table from "./components/Table.vue";

import { reactive, ref } from "vue";

const viewState = reactive({
  addDialog: { visible: false },
  editDialog: { visible: false }
});

const columns = [
  { prop: "name", title: "项目名称", align: "center" },
  { prop: "authorizeUnit", title: "委托单位", align: "center" },
  { prop: "inspectedCompany", title: "受检单位", align: "center" },
  { prop: "createTime", title: "申报时间", align: "center" },
  { prop: "proCategoryName", title: "项目类别", align: "center" },
  { prop: "owningRegion", title: "所属区域", align: "center" },
  { prop: "state", title: "状态", slot: true, align: "center" },
  {
    prop: "action",
    title: "操作",
    width: 200,
    slot: true,
    align: "center",
    disableHide: true
  }
];

const [state, pagination, rowSelection, currentChange, sizeChange, newQuery] =
  usePageByGet(
    "/fanglei/pro/info/list",
    {
      pageNum: 1,
      pageSize: 10
    },
    [],
    {}
  );
const onDeleteSuccess = (data: any) => {
  // console.log("删除成功", data);
  if (data.code === 200) {
    ElMessage.success("删除成功");
    newQuery();
  } else {
    ElMessage.error("删除失败");
  }
};
const onDeleteError = (_error: any) => {
  ElMessage.error("删除失败");
};
const [deleteLoading, startDelete] = useDelete(onDeleteSuccess, onDeleteError);
const deleteHandle = () => {
  if (rowSelection.selectRow.length > 0) {
    const id = rowSelection.selectRow.map((item: any) => item.id).join(",");
    const axiosConfig = {
      url: `/basal/plate/${id}`,
      method: "delete"
    };
    startDelete(axiosConfig);
  } else {
    ElMessage.warning("请选择要删除的数据");
  }
};
const queryHandle = (title: any) => {
  // console.log("查询参数", title);
  const params = {
    ...title
  };
  newQuery(params);
};

const editInfo = ref();
const editHandle = (record: any) => {
  editInfo.value = { ...record };
  viewState.editDialog.visible = true;
};

const addHandle = () => {
  viewState.addDialog.visible = true;
};

const enterHandle = (record: any) => {
  console.log("[zcy:] ===> enterHandle record ", record);
};

const postHandle = (record: any) => {
  console.log("[zcy:] ===> postHandle record ", record);
};
const addCancel = (update?: boolean) => {
  viewState.addDialog.visible = false;
  if (update) {
    newQuery();
  }
};
const editCancel = (update?: boolean) => {
  viewState.editDialog.visible = false;
  if (update) {
    newQuery();
  }
};
</script>

<template>
  <QueryForm
    :queryLoading="state.loading"
    :deleteLoading="deleteLoading"
    @on-query="queryHandle"
    @on-add="addHandle"
    @on-delete="deleteHandle"
  />
  <Table
    :columns="columns"
    :data="state.result.rows"
    :loading="state.loading"
    :height="600"
    showCheckBox
    showIndex
    @selectRows="rowSelection.onChange"
  >
    <template #state="record">
      <span>{{ record.row.state === 0 ? "已受理" : "未受理" }}</span>
    </template>
    <template #action="record">
      <el-button type="primary" link @click="enterHandle(record.row)"
        >进入
      </el-button>
      <el-button type="primary" link @click="postHandle(record.row)"
        >提交
      </el-button>
    </template>
  </Table>
  <el-pagination
    class="pagination"
    prev-text="上一页"
    next-text="下一页"
    background
    layout="prev, pager, next, total"
    :page-sizes="[5, 10, 15, 20]"
    :page-size="pagination.pageSize"
    :current-page="pagination.currentPage"
    :total="pagination.total"
    @current-change="currentChange"
    @size-change="sizeChange"
  />
  <AddDialog
    v-model:visible="viewState.addDialog.visible"
    @onCancel="addCancel"
  />
  <EditDialog
    v-model:visible="viewState.editDialog.visible"
    :info="editInfo"
    @onCancel="editCancel"
  />
</template>

<style scoped lang="scss"></style>
