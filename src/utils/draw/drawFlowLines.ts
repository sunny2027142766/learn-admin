import type maplibregl from "maplibre-gl";

/**
 * 在 maplibre-gl 地图上创建中心点到分发点的曲线流动效果
 * @param map Maplibre 地图实例
 * @param center 中心点 [lng, lat]
 * @param targets 分发点数组 [[lng, lat], ...]
 * @param options 可选参数（如线条颜色、宽度等）
 */
export function drawFlowLines(
  map: maplibregl.Map,
  center: [number, number],
  targets: [number, number][],
  options: {
    color?: string;
    lineWidth?: number;
    lineIdPrefix?: string;
  } = {}
) {
  const {
    color = "#00ffff",
    lineWidth = 2,
    lineIdPrefix = "flow-line"
  } = options;

  let _frame = 0;

  targets.forEach((target, i) => {
    const id = `${lineIdPrefix}-${i}`;
    const coords = createBezierCurve(center, target, 100);

    // 添加数据源
    map.addSource(id, {
      type: "geojson",
      data: {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: coords
        }
      },
      lineMetrics: true
    });

    // 添加渐变线条图层
    map.addLayer({
      id,
      type: "line",
      source: id,
      layout: {
        "line-cap": "round",
        "line-join": "round"
      },
      paint: {
        "line-width": lineWidth,
        "line-gradient": [
          "interpolate",
          ["linear"],
          ["line-progress"],
          0,
          "rgba(0,255,255,0)",
          0.1,
          color,
          0.5,
          "rgba(0,255,255,0.5)",
          1,
          "rgba(0,255,255,0)"
        ]
      }
    });
  });

  // 动画帧更新 trick：重绘以触发渐变刷新
  function animate() {
    frame++;
    map.setPaintProperty = map.setPaintProperty; // 确保触发重绘
    map.triggerRepaint();
    requestAnimationFrame(animate);
  }

  animate();
}

// 工具函数：生成贝塞尔曲线路径
function createBezierCurve(
  p0: [number, number],
  p1: [number, number],
  segments = 100
): [number, number][] {
  const cp: [number, number] = [
    (p0[0] + p1[0]) / 2,
    Math.max(p0[1], p1[1]) + 0.5 // 控制点偏上形成弧线
  ];
  const coords: [number, number][] = [];
  for (let t = 0; t <= 1; t += 1 / segments) {
    const x =
      (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * cp[0] + t * t * p1[0];
    const y =
      (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * cp[1] + t * t * p1[1];
    coords.push([x, y]);
  }
  return coords;
}
