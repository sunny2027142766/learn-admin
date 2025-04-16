<script setup lang="ts">
defineOptions({
  name: "ProjectItems"
});

// 定义项目列表
const projectList = [
  {
    title: "项目1",
    description: "这是项目1的描述"
  },
  {
    title: "项目1",
    description: "这是项目1的描述"
  },
  {
    title: "项目1",
    description: "这是项目1的描述"
  },
  {
    title: "项目1",
    description: "这是项目1的描述"
  },
  {
    title: "项目1",
    description: "这是项目1的描述"
  },
  {
    title: "项目1",
    description: "这是项目1的描述"
  },
  {
    title: "项目1",
    description: "这是项目1的描述"
  }
];
</script>

<template>
  <div class="project">
    <div class="project-items-top">
      <el-button plain icon="add">新增</el-button>
      <el-button plain>批量删除</el-button>
    </div>
    <div class="project-items">
      <div
        v-for="(item, index) in projectList"
        :key="index"
        class="project-item"
      >
        <div class="project-item-content">
          <div class="project-item-title">{{ item.title }}</div>
          <div class="project-item-description">{{ item.description }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.project-items-top {
  display: flex;
  flex-direction: row-reverse;
  margin: 10px;
}

.project-items {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  grid-gap: 20px;
  margin: 10px;

  .project-item {
    padding: 20px;
    background-color: #fff;
    border-radius: 4px;
    box-shadow: 0 2px 4px rgb(0 0 0 / 10%);

    .project-item-content {
      display: flex;
      flex-direction: column;
      justify-content: center;
    }
  }
}
</style>
