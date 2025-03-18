import { defineAsyncComponent } from "vue";

export interface IWidget {
  title: string;
  component: any;
  icon: string;
}

export const WIDGETS: IWidget[] = [
  {
    title: "3D 建筑",
    component: defineAsyncComponent(
      () => import("../widgets/3d-buildings/index.vue")
    ),
    icon: "bx:buildings"
  },
  {
    title: "3D 地形",
    component: defineAsyncComponent(
      () => import("../widgets/3d-terrain/index.vue")
    ),
    icon: "cil:terrain"
  },
  {
    title: "动画图标",
    component: defineAsyncComponent(
      () => import("../widgets/animated-icon/index.vue")
    ),
    icon: "bx:pulse"
  }
];
