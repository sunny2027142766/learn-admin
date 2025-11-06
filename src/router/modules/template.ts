export default {
  path: "/template",
  redirect: "/template/table",
  meta: {
    icon: "ri:information-line",
    // showLink: false,
    title: "模板中心",
    rank: 10
  },
  children: [
    {
      path: "/template/table",
      name: "TemplateTable",
      component: () => import("@/views/template/table/index.vue"),
      meta: {
        title: "table模板"
      }
    },
    {
      path: "/template/form",
      name: "TemplateForm",
      component: () => import("@/views/template/form/index.vue"),
      meta: {
        title: "form模板"
      }
    },
    {
      path: "/template/tableForm",
      name: "TemplateTableForm",
      component: () => import("@/views/template/tableForm/index.vue"),
      meta: {
        title: "tableForm模板"
      }
    },
    {
      path: "/template/mapDivEdit",
      name: "TemplateMapDivEdit",
      component: () => import("@/views/template/mapDivEdit/index.vue"),
      meta: {
        title: "mapDivEdit模板"
      }
    },
    {
      path: "/template/SVGEditor",
      name: "SVGEditor",
      component: () => import("@/views/template/SVGEditor/index.vue"),
      meta: {
        title: "SVGEditor"
      }
    }
  ]
} satisfies RouteConfigsTable;
