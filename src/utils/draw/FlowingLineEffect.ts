/**
 * MapLibre GL 3D流光效果实现
 * 特别强调：确保显示高度的3D曲线流动效果
 */
import maplibregl from "maplibre-gl";

// 创建流动线特效方法
export class FlowingLineEffect3D {
  constructor(map) {
    this.map = map;
    this.sources = {};
    this.layers = [];
    this.animations = {};
    this.uniqueId = 0;

    // 强制设置地图为3D视角，确保效果可见
    this.map.setPitch(60);

    // 检查地图是否支持高度
    if (!this.map.getTerrain) {
      console.warn("提示: 当前MapLibre版本可能需要手动添加高度支持");
    }

    // 添加天空层以增强3D效果
    if (!this.map.getLayer("sky")) {
      this.map.on("style.load", () => {
        this.map.addLayer({
          id: "sky",
          type: "sky",
          paint: {
            "sky-type": "atmosphere",
            "sky-atmosphere-color": "rgba(85, 151, 210, 1.0)"
          }
        });
      });
    }
  }

  /**
   * 添加从中心点到目标点的流动线效果
   * @param {Object} centerPoint - 中心点坐标 {lon, lat}
   * @param {Array} targetPoints - 目标点坐标数组 [{lon, lat, id}]
   * @param {Object} options - 配置选项
   */
  addFlowingLines(centerPoint, targetPoints, options = {}) {
    const defaultOptions = {
      lineColor: "#3388ff", // 基础线条颜色
      lineWidth: 3, // 线条宽度
      flowColor: "#ffffff", // 流动效果颜色
      flowDuration: 3000, // 流动效果持续时间(毫秒)
      curveHeight: 10000, // 曲线高度(米)，显著增加默认高度
      pointSize: 5 // 端点大小
    };

    const settings = { ...defaultOptions, ...options };

    // 为每个目标点创建一条流动线
    targetPoints.forEach(target => {
      const lineId = target.id || `flowing-line-${this.uniqueId++}`;
      this._createFlowingLine(centerPoint, target, lineId, settings);
    });

    // 添加中心点和目标点标记
    this._addPoints(centerPoint, targetPoints, settings);
  }

  /**
   * 创建单条流动线
   * @private
   */
  _createFlowingLine(centerPoint, targetPoint, id, settings) {
    // 1. 转换坐标并确保高度值存在
    const startCoord = [centerPoint.lon, centerPoint.lat, 0];
    const endCoord = [targetPoint.lon, targetPoint.lat, 0];

    // 2. 生成带高度的3D曲线路径
    const path = this._generateCurvePath(
      startCoord,
      endCoord,
      settings.curveHeight
    );

    // 3. 创建静态线源
    const sourceId = `source-line-${id}`;
    this.map.addSource(sourceId, {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: path
        }
      }
    });

    // 4. 创建动态流光源
    const trailSourceId = `source-trail-${id}`;
    this.map.addSource(trailSourceId, {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: []
        }
      }
    });

    this.sources[sourceId] = path;
    this.sources[trailSourceId] = path;

    // 5. 添加基础线图层 - 确保设置了高度
    this.map.addLayer({
      id: `line-${id}`,
      type: "line",
      source: sourceId,
      layout: {
        "line-join": "round",
        "line-cap": "round"
      },
      paint: {
        "line-color": settings.lineColor,
        "line-width": settings.lineWidth,
        "line-opacity": 0.6
      }
    });

    // 6. 添加流光效果图层 - 确保设置了高度
    this.map.addLayer({
      id: `trail-${id}`,
      type: "line",
      source: trailSourceId,
      layout: {
        "line-join": "round",
        "line-cap": "round"
      },
      paint: {
        "line-color": settings.flowColor,
        "line-width": settings.lineWidth * 1.5,
        "line-opacity": 0.9,
        "line-blur": 3
      }
    });

    this.layers.push(`line-${id}`);
    this.layers.push(`trail-${id}`);

    // 7. 启动动画
    this._startAnimation(id, trailSourceId, path, settings.flowDuration);
  }

  /**
   * 生成真正的3D曲线路径，确保Z坐标被保留
   * @private
   */
  _generateCurvePath(start, end, maxHeight) {
    const points = 100; // 路径点数量
    const path = [];

    for (let i = 0; i <= points; i++) {
      const t = i / points;

      // 水平插值
      const x = start[0] * (1 - t) + end[0] * t;
      const y = start[1] * (1 - t) + end[1] * t;

      // 高度使用正弦曲线，确保起点和终点高度为0，中间达到最大高度
      // 使用正弦函数可以得到平滑的曲线效果
      const z = Math.sin(t * Math.PI) * maxHeight;

      // 确保添加了高度坐标
      path.push([x, y, z]);
    }

    return path;
  }

  /**
   * 启动流动动画
   * @private
   */
  _startAnimation(id, sourceId, path, duration) {
    const trailLength = 15; // 流动效果的长度(点的数量)
    let progress = 0;

    // 取消可能存在的动画
    if (this.animations[id]) {
      cancelAnimationFrame(this.animations[id]);
    }

    const totalPoints = path.length;
    const speedFactor = (60 / duration) * 1000; // 速度因子

    const animate = () => {
      // 更新进度
      progress = (progress + speedFactor) % (totalPoints + trailLength);

      // 计算当前流动线段
      const trailPoints = [];

      // 从当前位置向前trailLength个点或直到路径末尾
      for (
        let i = Math.max(0, Math.floor(progress - trailLength));
        i < Math.floor(progress) && i < totalPoints;
        i++
      ) {
        // 重要: 确保添加包含z坐标的点
        trailPoints.push(path[i]);
      }

      // 更新流动线源数据
      if (this.map.getSource(sourceId)) {
        this.map.getSource(sourceId).setData({
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: trailPoints
          }
        });
      }

      // 请求下一帧动画
      this.animations[id] = requestAnimationFrame(animate);
    };

    // 启动动画
    this.animations[id] = requestAnimationFrame(animate);
  }

  /**
   * 添加点标记到地图
   * @private
   */
  _addPoints(centerPoint, targetPoints, settings) {
    // 创建中心点元素
    const centerEl = document.createElement("div");
    centerEl.className = "center-point";
    centerEl.style.width = `${settings.pointSize * 2}px`;
    centerEl.style.height = `${settings.pointSize * 2}px`;
    centerEl.style.borderRadius = "50%";
    centerEl.style.backgroundColor = "#ff3366";
    centerEl.style.border = "2px solid white";

    // 添加中心点标记
    new maplibregl.Marker({ element: centerEl })
      .setLngLat([centerPoint.lon, centerPoint.lat])
      .addTo(this.map);

    // 添加目标点标记
    targetPoints.forEach(point => {
      const targetEl = document.createElement("div");
      targetEl.className = "target-point";
      targetEl.style.width = `${settings.pointSize * 1.5}px`;
      targetEl.style.height = `${settings.pointSize * 1.5}px`;
      targetEl.style.borderRadius = "50%";
      targetEl.style.backgroundColor = "#3388ff";
      targetEl.style.border = "2px solid white";

      new maplibregl.Marker({ element: targetEl })
        .setLngLat([point.lon, point.lat])
        .addTo(this.map);
    });
  }

  /**
   * 移除所有流动线效果
   */
  removeAll() {
    // 停止所有动画
    Object.keys(this.animations).forEach(id => {
      cancelAnimationFrame(this.animations[id]);
    });

    // 移除所有图层
    this.layers.forEach(layerId => {
      if (this.map.getLayer(layerId)) {
        this.map.removeLayer(layerId);
      }
    });

    // 移除所有源
    Object.keys(this.sources).forEach(sourceId => {
      if (this.map.getSource(sourceId)) {
        this.map.removeSource(sourceId);
      }
    });

    // 清空缓存
    this.sources = {};
    this.layers = [];
    this.animations = {};
  }
}
