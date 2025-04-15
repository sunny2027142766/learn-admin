// types.ts
export interface DrawConfig {
  type: "point" | "line" | "polygon";
  coordinates: number[][] | number[][][];
  style?: Record<string, any>;
}

export interface MenuItem {
  id: string; // 菜单ID
  label: string; // 菜单名称
  type?: "checkbox" | "radio" | "info"; // 类型
  group?: string; // 所属组（用于单选、多选组）
  required?: boolean; // 是否必须选中（与 group 结合使用）
  selected?: boolean; // 是否选中
  mutuallyExclusiveWith?: string[]; // 与这些菜单互斥
  selectTogetherWith?: string[]; // 选中时联动选中这些
  drawConfig?: DrawConfig; // 选中后绘制的地图对象
  layoutGroup?: string; // 布局组（用于分组显示）
}
