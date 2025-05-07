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
    },
    {
      path: "/learn/three",
      name: "LearnThree",
      component: () => import("@/views/learn/three/index.vue"),
      meta: {
        title: "three.js学习"
      }
    },
    {
      path: "/learn/menu",
      name: "LearnMenu",
      component: () => import("@/views/learn/menu/index.vue"),
      meta: {
        title: "菜单学习"
      }
    },
    {
      path: "/learn/webGL",
      name: "LearnWebGL",
      component: () => import("@/views/learn/webGL/index.vue"),
      meta: {
        title: "webGL学习"
      }
    }
  ]
} satisfies RouteConfigsTable;
