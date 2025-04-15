// mapDrawer.ts
import type { DrawConfig } from "../types";

export function drawOnMap(configs: DrawConfig[]) {
  console.log("绘制到地图：", configs);
  // 你可以在这里通过 maplibre-gl 添加点、线、面图层
}

export function clearMapDrawings() {
  console.log("清空地图绘制");
  // 清除图层数据
}
