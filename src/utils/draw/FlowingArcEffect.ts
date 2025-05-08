/**
 * MapLibre GL 强制3D曲线流光效果
 * 使用自定义着色器处理确保3D效果显示
 */
import maplibregl from "maplibre-gl";

export class FlowingArcEffect {
  constructor(map) {
    this.map = map;
    this.customLayers = [];
    this.markers = [];
    this.uniqueId = 0;
    this.initialized = false;

    console.log("FlowingArcEffect 初始化...");

    if (!map || typeof map.addLayer !== "function") {
      console.error("无效的MapLibre GL地图实例");
      return;
    }

    // 确保地图已加载完毕
    if (map.loaded()) {
      this._initialize();
    } else {
      map.on("load", () => this._initialize());
    }
  }

  /**
   * 初始化地图配置
   * @private
   */
  _initialize() {
    // 强制设置3D视角 - 增加俯仰角以更好地看到3D效果
    this.map.setPitch(60);
    this.map.setBearing(-30);

    // 添加导航控件
    if (!this.map.hasControl(new maplibregl.NavigationControl())) {
      this.map.addControl(new maplibregl.NavigationControl());
    }

    this.initialized = true;
    console.log("FlowingArcEffect 初始化完成");
  }

  /**
   * 添加从中心点到多个目标点的流动弧线
   * @param {Object} centerPoint - 中心点 {lon, lat}
   * @param {Array} targetPoints - 目标点数组 [{lon, lat, id}]
   * @param {Object} options - 配置选项
   */
  addFlowingArcs(centerPoint, targetPoints, options = {}) {
    console.log("添加流动弧线...", { centerPoint, targetPoints, options });

    // 确保地图已初始化
    if (!this.initialized) {
      console.warn("地图尚未初始化，等待加载...");
      this.map.once("load", () => {
        this._initialize();
        this.addFlowingArcs(centerPoint, targetPoints, options);
      });
      return;
    }

    // 默认配置
    const defaultOptions = {
      arcHeight: 1.0, // 弧线高度系数 (0.1-2.0)
      lineColor: "#3388ff", // 线条基础颜色
      flowColor: "#ffffff", // 流动效果颜色
      lineWidth: 3.0, // 线条宽度
      flowSpeed: 1.0, // 流动速度 (0.1-3.0)
      opacity: 0.8, // 透明度
      addMarkers: true, // 是否添加点标记
      debug: true // 启用调试
    };

    const settings = { ...defaultOptions, ...options };

    // 调整地图视角以确保3D效果可见
    this._adjustMapView(centerPoint, targetPoints);

    // 为每个目标点创建一条弧线
    targetPoints.forEach((target, index) => {
      const lineId = target.id || `arc-${this.uniqueId++}`;
      this._createArc(centerPoint, target, lineId, settings, index);
    });

    // 添加点标记
    if (settings.addMarkers) {
      this._addMarkers(centerPoint, targetPoints);
    }
  }

  /**
   * 调整地图视角以显示所有点
   * @private
   */
  _adjustMapView(centerPoint, targetPoints) {
    // 计算包含所有点的边界框
    const points = [centerPoint, ...targetPoints];
    const bounds = new maplibregl.LngLatBounds(
      [centerPoint.lon, centerPoint.lat],
      [centerPoint.lon, centerPoint.lat]
    );

    // 扩展边界以包含所有点
    points.forEach(point => {
      bounds.extend([point.lon, point.lat]);
    });

    // 设置地图视角，增加padding以便更好地显示3D效果
    this.map.fitBounds(bounds, {
      padding: 100,
      duration: 1000
    });
  }

  /**
   * 创建单条3D弧线
   * @private
   */
  _createArc(centerPoint, targetPoint, id, settings, index) {
    console.log(`创建弧线 ${id}...`);

    // 获取点坐标
    const start = [centerPoint.lon, centerPoint.lat];
    const end = [targetPoint.lon, targetPoint.lat];

    const mercStart = maplibregl.MercatorCoordinate.fromLngLat({
      lon: start[0],
      lat: start[1]
    });
    const mercEnd = maplibregl.MercatorCoordinate.fromLngLat({
      lon: end[0],
      lat: end[1]
    });

    console.log(
      `坐标参数: mercStart=${mercStart.x},${mercStart.y}, mercEnd=${mercEnd.x},${mercEnd.y}`
    );

    // 计算弧线参数
    const distance = this._calculateDistance(start, end);
    const arcHeight = settings.arcHeight * distance * 1.0; // 增加高度因子
    const speedFactor = settings.flowSpeed * (0.8 + (index % 3) * 0.1);

    console.log(
      `弧线参数: 距离=${distance}, 高度=${arcHeight}, 速度=${speedFactor}`
    );

    // 使用自定义图层创建3D弧线
    const customLayer = {
      id: `arc-layer-${id}`,
      type: "custom",
      renderingMode: "3d",

      // 初始化图层
      onAdd: (map, gl) => {
        console.log(`初始化图层 ${id}...`);

        // 创建着色器程序
        const vertexSource = `#version 300 es
                  in vec3 aPos;
                  in float aProgress;
                  uniform mat4 u_matrix;
                  uniform float u_time;
                  uniform float u_height_factor;
                  uniform float u_speed;

                  out float v_progress;
                  out float v_animate;

                  void main() {
                    // 获取起点和终点的坐标（来自着色器代码常量）
                    vec2 startPos = vec2(${mercStart.x}, ${mercStart.y});
                    vec2 endPos = vec2(${mercEnd.x}, ${mercEnd.y});

                    // 线性插值获取当前点的位置
                    float t = aPos.z;
                    vec2 currentPos = mix(startPos, endPos, t);

                    // 计算高度 - 使用正弦函数获得弧形
                    float height = sin(3.14159 * t) * u_height_factor;

                    // 创建最终3D位置
                    vec4 pos = vec4(currentPos.x, currentPos.y, height, 1.0);

                    // 投影到屏幕
                    gl_Position = u_matrix * pos;

                    // 传递动画参数到片段着色器
                    v_animate = fract(aProgress + u_time * u_speed);
                    v_progress = aProgress;

                    // 设置点大小
                    gl_PointSize = ${settings.lineWidth * 1.5};
                  }
                `;

        const fragmentSource = `#version 300 es
                  precision mediump float;

                  in float v_progress;
                  in float v_animate;

                  uniform vec4 u_color;
                  uniform vec4 u_flow_color;
                  uniform float u_opacity;

                  out vec4 out_color;

                  void main() {
                    // 基础线条颜色
                    vec4 color = u_color;

                    // 流动效果宽度
                    float flowWidth = 0.15;

                    // 计算当前点与流动效果的距离
                    float dist = min(
                      abs(v_progress - v_animate),
                      abs(v_progress - v_animate + 1.0)
                    );

                    // 如果在流动效果范围内，使用流动颜色
                    if (dist < flowWidth) {
                      // 创建渐变效果
                      float gradientFactor = 1.0 - dist / flowWidth;
                      color = mix(u_color, u_flow_color, gradientFactor);

                      // 增强亮度
                      color.rgb *= 1.5;
                    }

                    // 应用透明度
                    color.a *= u_opacity;

                    // gl_FragColor = color;
                    out_color = vec4(0.0, 1.0, 0.0, 1.0);
                  }
                `;

        // 创建着色器程序
        const program = gl.createProgram();

        // 编译顶点着色器
        const vertexShader = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vertexShader, vertexSource);
        gl.compileShader(vertexShader);

        // 检查顶点着色器编译状态
        if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
          console.error(
            "顶点着色器编译错误:",
            gl.getShaderInfoLog(vertexShader)
          );
          return;
        }

        gl.attachShader(program, vertexShader);

        // 编译片段着色器
        const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fragmentShader, fragmentSource);
        gl.compileShader(fragmentShader);

        // 检查片段着色器编译状态
        if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
          console.error(
            "片段着色器编译错误:",
            gl.getShaderInfoLog(fragmentShader)
          );
          return;
        }

        gl.attachShader(program, fragmentShader);

        // 链接程序
        gl.linkProgram(program);

        // 检查是否成功
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          console.error("着色器程序创建失败:", gl.getProgramInfoLog(program));
          return;
        }

        console.log(`着色器程序创建成功 ${id}`);

        const testPoints = new Float32Array([
          0,
          0,
          0,
          0 // 你地图中心附近的坐标投影结果
        ]);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, testPoints, gl.STATIC_DRAW);

        // 创建缓冲区
        this.buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);

        // 生成弧线点
        const arcPoints = this._generateArcPoints(start, end);
        console.log(`arcPoints:`, arcPoints);
        // gl.bufferData(
        //     gl.ARRAY_BUFFER,
        //     new Float32Array(arcPoints),
        //     gl.STATIC_DRAW
        // );

        // 记录属性和创建时间
        this.startTime = performance.now();
        this.numPoints = arcPoints.length / 4; // 每个点4个属性值

        console.log(`弧线点数量: ${this.numPoints}`);
        this.program = program;
      },

      // 渲染图层
      render: (gl, matrix) => {
        // console.log("this 是什么:", this);
        // console.log("program 是:", this.program);
        // console.log("matrix 是:", matrix);
        if (!this.program) {
          console.warn(`图层 ${id} 的着色器程序未初始化`);
          return;
        }

        gl.useProgram(this.program);

        // 设置属性
        const aPos = gl.getAttribLocation(this.program, "aPos");
        const aProgress = gl.getAttribLocation(this.program, "aProgress");

        // 绑定缓冲区和设置顶点属性
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 16, 0); // 16 = 4 float * 4 bytes

        gl.enableVertexAttribArray(aProgress);
        gl.vertexAttribPointer(aProgress, 1, gl.FLOAT, false, 16, 12); // 偏移12字节

        // 设置着色器统一变量
        const uMatrix = gl.getUniformLocation(this.program, "u_matrix");
        const uTime = gl.getUniformLocation(this.program, "u_time");
        const uHeightFactor = gl.getUniformLocation(
          this.program,
          "u_height_factor"
        );
        const uSpeed = gl.getUniformLocation(this.program, "u_speed");
        const uColor = gl.getUniformLocation(this.program, "u_color");
        const uFlowColor = gl.getUniformLocation(this.program, "u_flow_color");
        const uOpacity = gl.getUniformLocation(this.program, "u_opacity");

        // 设置矩阵 - 修复：使用完整矩阵而不是投影矩阵
        gl.uniformMatrix4fv(uMatrix, false, matrix.projectionMatrix);

        // 计算动画时间
        const elapsedSeconds = (performance.now() - this.startTime) / 1000.0;
        gl.uniform1f(uTime, elapsedSeconds % 3.0); // 使用较长的循环时间
        // console.log('elapsedSeconds', elapsedSeconds);

        // 设置弧线高度因子
        gl.uniform1f(uHeightFactor, arcHeight);

        // 设置流动速度
        gl.uniform1f(uSpeed, speedFactor);

        // 设置线条颜色
        const baseColor = this._hexToRgb(settings.lineColor);
        gl.uniform4f(
          uColor,
          baseColor.r / 255.0,
          baseColor.g / 255.0,
          baseColor.b / 255.0,
          1.0
        );

        // 设置流动效果颜色
        const flowColorRgb = this._hexToRgb(settings.flowColor);
        gl.uniform4f(
          uFlowColor,
          flowColorRgb.r / 255.0,
          flowColorRgb.g / 255.0,
          flowColorRgb.b / 255.0,
          1.0
        );

        // 设置透明度
        gl.uniform1f(uOpacity, settings.opacity);

        // 启用混合和深度测试
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);

        // 设置线宽 (注意WebGL的线宽限制)
        gl.lineWidth(Math.min(10, settings.lineWidth));

        // 绘制线条 - 使用LINE_STRIP代替POINTS来绘制连续线条
        gl.drawArrays(gl.POINTS, 0, this.numPoints);

        // gl.drawArrays(gl.POINTS, 0, 1);

        // 重绘以持续动画
        this.map.triggerRepaint();
      },

      // 移除图层时清理资源
      onRemove: (map, gl) => {
        if (this.buffer) {
          gl.deleteBuffer(this.buffer);
          this.buffer = null;
        }

        if (this.program) {
          gl.deleteProgram(this.program);
          this.program = null;
        }
      }
    };

    // 添加图层到地图
    this.map.addLayer(customLayer);
    this.customLayers.push(customLayer.id);
    console.log(`图层 ${id} 已添加到地图`);
  }

  /**
   * 生成弧线上的点坐标
   * @private
   */
  _generateArcPoints(startLngLat, endLngLat) {
    // 增加点的数量以获得更平滑的曲线
    const numPoints = 150;
    const points = [];

    for (let i = 0; i <= numPoints; i++) {
      const progress = i / numPoints;

      // 线性插值经纬度
      const lon = startLngLat[0] + (endLngLat[0] - startLngLat[0]) * progress;
      const lat = startLngLat[1] + (endLngLat[1] - startLngLat[1]) * progress;

      // 转换为墨卡托坐标
      const merc = maplibregl.MercatorCoordinate.fromLngLat({ lon, lat });

      points.push(
        merc.x, // x (墨卡托经度)
        merc.y, // y (墨卡托纬度)
        progress, // z (用于插值计算)
        progress // 进度值 (用于动画)
      );
    }

    return points;
  }

  /**
   * 计算两点之间的距离（单位：米）
   * @private
   */
  _calculateDistance(point1, point2) {
    const toRad = degree => (degree * Math.PI) / 180;

    const lat1 = point1[1];
    const lon1 = point1[0];
    const lat2 = point2[1];
    const lon2 = point2[0];

    const R = 6371000; // 地球半径（单位：米）
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * 将十六进制颜色转换为RGB对象
   * @private
   */
  _hexToRgb(hex) {
    // 确保移除#前缀
    hex = hex.replace("#", "");

    // 处理简写形式 (#RGB)
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }

    // 确保是有效的十六进制颜色
    if (hex.length !== 6) {
      console.warn(`无效的十六进制颜色: ${hex}`);
      return { r: 255, g: 255, b: 255 };
    }

    // 解析RGB值
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    return { r, g, b };
  }

  /**
   * 添加标记点
   * @private
   */
  _addMarkers(centerPoint, targetPoints) {
    console.log("添加标记点...");

    // 创建中心点元素
    const centerEl = document.createElement("div");
    centerEl.className = "center-point";
    centerEl.style.width = "12px";
    centerEl.style.height = "12px";
    centerEl.style.borderRadius = "50%";
    centerEl.style.backgroundColor = "#ff3366";
    centerEl.style.border = "3px solid white";
    centerEl.style.boxShadow = "0 0 5px rgba(0,0,0,0.5)";

    // 添加脉冲动画效果
    centerEl.style.animation = "pulse 2s infinite";

    // 添加中心点标记
    const centerMarker = new maplibregl.Marker({ element: centerEl })
      .setLngLat([centerPoint.lon, centerPoint.lat])
      .addTo(this.map);

    this.markers.push(centerMarker);

    // 添加目标点标记
    targetPoints.forEach(point => {
      const targetEl = document.createElement("div");
      targetEl.className = "target-point";
      targetEl.style.width = "10px";
      targetEl.style.height = "10px";
      targetEl.style.borderRadius = "50%";
      targetEl.style.backgroundColor = "#3388ff";
      targetEl.style.border = "2px solid white";
      targetEl.style.boxShadow = "0 0 4px rgba(0,0,0,0.5)";

      const marker = new maplibregl.Marker({ element: targetEl })
        .setLngLat([point.lon, point.lat])
        .addTo(this.map);

      this.markers.push(marker);
    });

    console.log(`添加了 ${this.markers.length} 个标记点`);

    // 创建并添加脉冲动画样式
    this._addPulseAnimationStyle();
  }

  /**
   * 添加脉冲动画样式
   * @private
   */
  _addPulseAnimationStyle() {
    // 检查是否已存在样式
    if (document.getElementById("pulse-animation-style")) {
      return;
    }

    // 创建样式元素
    const style = document.createElement("style");
    style.id = "pulse-animation-style";
    style.textContent = `
      @keyframes pulse {
        0% {
          box-shadow: 0 0 0 0 rgba(255, 51, 102, 0.7);
        }
        70% {
          box-shadow: 0 0 0 10px rgba(255, 51, 102, 0);
        }
        100% {
          box-shadow: 0 0 0 0 rgba(255, 51, 102, 0);
        }
      }
    `;

    // 添加到文档
    document.head.appendChild(style);
  }

  /**
   * 移除所有弧线和标记
   */
  removeAll() {
    console.log("移除所有图层和标记...");

    // 移除所有自定义图层
    this.customLayers.forEach(layerId => {
      if (this.map.getLayer(layerId)) {
        this.map.removeLayer(layerId);
      }
    });

    // 移除所有标记
    this.markers.forEach(marker => {
      marker.remove();
    });

    // 清空缓存
    this.customLayers = [];
    this.markers = [];

    console.log("所有图层和标记已移除");
  }
}
