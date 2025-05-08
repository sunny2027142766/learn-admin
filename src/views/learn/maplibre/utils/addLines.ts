import { MapboxOverlay } from "@deck.gl/mapbox";
import AnimatedArcLayer from "@/utils/AnimatedArcLayer";

const addLines = () => {
  const map = window.maplibre;
  let animationId = null;
  let overlay = null;

  // 数据示例
  const arcData = [
    {
      sourcePosition: [121.4737, 31.2304], // 上海
      targetPosition: [116.4074, 39.9042], // 北京
      sourceTimestamp: 0,
      targetTimestamp: 0.5,
      color: [255, 0, 128]
    },
    {
      sourcePosition: [116.4074, 39.9042], // 北京
      targetPosition: [104.0667, 30.6667], // 成都
      sourceTimestamp: 0.25,
      targetTimestamp: 0.75,
      color: [0, 128, 255]
    },
    {
      sourcePosition: [104.0667, 30.6667], // 成都
      targetPosition: [113.2644, 23.1291], // 广州
      sourceTimestamp: 0.5,
      targetTimestamp: 1.0,
      color: [255, 255, 0]
    }
  ];

  // 时间变量
  let currentTime = 0;

  // 创建动画函数
  const animate = () => {
    // 更新时间
    currentTime += 0.005;
    if (currentTime > 1) currentTime = 0;

    // 设置时间窗口
    const timeWindow = 0.2;
    const timeRange = [currentTime, currentTime + timeWindow];

    console.log("timeRange", timeRange);

    if (overlay) {
      // 更新图层
      overlay.setProps({
        layers: [
          new AnimatedArcLayer({
            id: "animated-arcs",
            data: arcData,
            getSourcePosition: d => d.sourcePosition,
            getTargetPosition: d => d.targetPosition,
            getSourceTimestamp: d => d.sourceTimestamp,
            getTargetTimestamp: d => d.targetTimestamp,
            getSourceColor: d => d.color,
            getTargetColor: d => d.color,
            getWidth: 5,
            pickable: false,
            timeRange: [currentTime, currentTime + 0.05],
            parameters: {
              depthTest: false
            }
          })
        ]
      });
    }

    animationId = requestAnimationFrame(animate);
  };

  // 使用官方推荐的MapboxOverlay方法集成
  try {
    // 创建overlay
    overlay = new MapboxOverlay({
      interleaved: true,
      layers: [
        new AnimatedArcLayer({
          id: "animated-arcs",
          data: arcData,
          getSourcePosition: d => d.sourcePosition,
          getTargetPosition: d => d.targetPosition,
          getSourceTimestamp: d => d.sourceTimestamp,
          getTargetTimestamp: d => d.targetTimestamp,
          getSourceColor: d => d.color,
          getTargetColor: d => d.color,
          getWidth: 5,
          pickable: false,
          timeRange: [currentTime, currentTime + 0.05],
          parameters: {
            depthTest: false
          }
        })
      ]
    });

    // 添加到地图
    map.addControl(overlay);

    // 启动动画
    animationId = requestAnimationFrame(animate);

    console.log("Deck.gl overlay added successfully");
  } catch (error) {
    console.error("Failed to add deck.gl overlay:", error);
  }

  // 返回清理函数
  return () => {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }

    if (overlay) {
      // 移除overlay
      try {
        if (map.hasControl(overlay)) {
          map.removeControl(overlay);
        } else if (map.getLayer("deck-layer")) {
          map.removeLayer("deck-layer");
          overlay.finalize();
        }
      } catch (error) {
        console.error("Error during cleanup:", error);
      }

      overlay = null;
    }
  };
};

export default addLines;
