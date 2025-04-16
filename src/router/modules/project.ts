export default {
  path: "/project",
  redirect: "/project/items",
  meta: {
    icon: "ri:information-line",
    // showLink: false,
    title: "低代码",
    rank: 1
  },
  children: [
    {
      path: "/project/items",
      name: "ProjectItems",
      component: () => import("@/views/project/items/index.vue"),
      meta: {
        title: "项目仓库"
      }
    },
    {
      path: "/project/chart",
      name: "ProjectChart",
      component: () => import("@/views/project/chart/index.vue"),
      meta: {
        title: "项目编辑"
      }
    },
    {
      path: "/project/preview",
      name: "ProjectPreview",
      component: () => import("@/views/project/preview/index.vue"),
      meta: {
        title: "项目预览"
      }
    }
  ]
} satisfies RouteConfigsTable;
