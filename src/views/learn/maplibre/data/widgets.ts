import { defineAsyncComponent } from "vue";

export interface IWidget {
  title: string;
  component: any;
  icon: string;
}

export const WIDGETS: IWidget[] = [
  // {
  //   title: "3D 建筑",
  //   component: defineAsyncComponent(
  //     () => import("../widgets/3d-buildings/index.vue")
  //   ),
  //   icon: "bx:buildings"
  // },
  // {
  //   title: "3D 地形",
  //   component: defineAsyncComponent(
  //     () => import("../widgets/3d-terrain/index.vue")
  //   ),
  //   icon: "cil:terrain"
  // },
  {
    title: "3D模型",
    component: defineAsyncComponent(
      () => import("../widgets/3d-model/index.vue")
    ),
    icon: "carbon:model-alt"
  },
  {
    title: "TIFF编辑",
    component: defineAsyncComponent(
      () => import("../widgets/tiff-edit/index.vue")
    ),
    icon: "mdi:image-edit-outline"
  }
  // {
  //   title: "动画图标",
  //   component: defineAsyncComponent(
  //     () => import("../widgets/animated-icon/index.vue")
  //   ),
  //   icon: "bx:pulse"
  // }
  // {
  //   title: "WebGL Layer",
  //   component: defineAsyncComponent(
  //     () => import("../widgets/3d-layer/index.vue")
  //   ),
  //   icon: "bx:layer"
  // }
];
