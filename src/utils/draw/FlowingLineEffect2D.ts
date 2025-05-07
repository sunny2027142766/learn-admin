/**
 * MapLibre GL 3D流光效果实现
 * 实现一个中心点到多个数据分发点的3D曲线流动效果
 */

// 创建流动线特效方法
export class FlowingLineEffect {
  constructor(map) {
    this.map = map;
    this.sources = {};
    this.layers = [];
    this.animations = {};
    this.uniqueId = 0;
  }

  /**
   * 添加从中心点到目标点的流动线效果
   * @param {Object} centerPoint - 中心点坐标 {lon, lat}
   * @param {Array} targetPoints - 目标点坐标数组 [{lon, lat, id}]
   * @param {Object} options - 配置选项
   * @param {string} options.lineColor - 线条颜色
   * @param {number} options.lineWidth - 线条宽度
   * @param {string} options.flowColor - 流动效果颜色
   * @param {number} options.flowDuration - 流动效果持续时间(毫秒)
   * @param {number} options.curveHeight - 曲线高度(米)
   */
  addFlowingLines(centerPoint, targetPoints, options = {}) {
    const defaultOptions = {
      lineColor: "#3388ff",
      lineWidth: 3,
      flowColor: "#ffffff",
      flowDuration: 3000,
      curveHeight: 2000
    };

    const settings = { ...defaultOptions, ...options };

    // 为每个目标点创建一条流动线
    targetPoints.forEach(target => {
      const lineId = target.id || `flowing-line-${this.uniqueId++}`;
      this._createFlowingLine(centerPoint, target, lineId, settings);
    });
  }

  /**
   * 创建单条流动线
   * @private
   */
  _createFlowingLine(centerPoint, targetPoint, id, settings) {
    // 1. 生成曲线路径
    const path = this._generateCurvePath(
      [centerPoint.lon, centerPoint.lat],
      [targetPoint.lon, targetPoint.lat],
      settings.curveHeight
    );

    // 2. 创建源数据
    const sourceId = `source-line-${id}`;
    const trailSourceId = `source-trail-${id}`;

    // 添加主线源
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

    // 添加流动线源
    this.map.addSource(trailSourceId, {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: [] // 初始为空
        }
      }
    });

    this.sources[sourceId] = path;
    this.sources[trailSourceId] = path;

    // 3. 添加图层
    // 主线图层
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
        "line-opacity": 0.8
      }
    });

    // 流动效果图层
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
        "line-width": settings.lineWidth + 1,
        "line-opacity": 0.8,
        "line-blur": 3
      }
    });

    this.layers.push(`line-${id}`);
    this.layers.push(`trail-${id}`);

    // 4. 启动动画
    this._startAnimation(id, trailSourceId, path, settings.flowDuration);
  }

  /**
   * 生成曲线路径
   * @private
   */
  _generateCurvePath(start, end, height) {
    const points = 100; // 路径点数量
    const path = [];

    // 计算两点之间的中点
    const mid = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];

    // 获取中间点的高度
    const midHeight = this._getElevation(mid) + height;

    for (let i = 0; i <= points; i++) {
      // 线性插值 t 从 0 到 1
      const t = i / points;

      // 水平位置插值
      const x = start[0] * (1 - t) + end[0] * t;
      const y = start[1] * (1 - t) + end[1] * t;

      // 垂直位置使用二次贝塞尔曲线
      // 这里假设起点和终点在地面上，中间点在最高处
      const h = (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * midHeight + t * t * 0;

      path.push([x, y, h]);
    }

    return path;
  }

  /**
   * 获取位置的地面高度
   * @private
   */
  _getElevation(_position) {
    // 如果地图有地形数据，可以根据实际情况获取高度
    // 这里简化处理，返回0
    return 0;
  }

  /**
   * 启动流动动画
   * @private
   */
  _startAnimation(id, sourceId, path, _duration) {
    const trailLength = 10; // 流动效果的长度(点的数量)
    let progress = 0;

    // 取消可能存在的动画
    if (this.animations[id]) {
      cancelAnimationFrame(this.animations[id]);
    }

    const totalPoints = path.length;

    const animate = () => {
      // 更新进度
      progress = (progress + 1) % (totalPoints + trailLength);

      // 计算当前流动线段
      const trailPoints = [];

      // 从当前位置向前trailLength个点或直到路径末尾
      for (
        let i = Math.max(0, progress - trailLength);
        i < progress && i < totalPoints;
        i++
      ) {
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
