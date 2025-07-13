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
    }
  ]
} satisfies RouteConfigsTable;
