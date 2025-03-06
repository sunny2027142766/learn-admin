export default {
  path: "/learn",
  redirect: "/learn/leaflet",
  meta: {
    icon: "ri:information-line",
    // showLink: false,
    title: "学习中心",
    rank: 10
  },
  children: [
    {
      path: "/learn/leaflet",
      name: "LearnLeaflet",
      component: () => import("@/views/learn/leaflet/index.vue"),
      meta: {
        title: "leaflet学习"
      }
    },
    {
      path: "/learn/maplibre",
      name: "LearnMaplibre",
      component: () => import("@/views/learn/maplibre/index.vue"),
      meta: {
        title: "maplibre学习"
      }
    }
  ]
} satisfies RouteConfigsTable;
