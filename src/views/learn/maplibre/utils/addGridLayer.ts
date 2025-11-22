import maplibregl, { type CustomLayerInterface } from "maplibre-gl";

interface GridData {
  width: number;
  height: number;
  values: Float32Array;
  minValue: number;
  maxValue: number;
  bounds: {
    west: number;
    south: number;
    east: number;
    north: number;
  };
}

export const gridDataLayer: CustomLayerInterface = {
  id: "grid-data",
  type: "custom",
  renderingMode: "3d",
  shaderMap: new Map(),

  // 属性
  gridData: null as GridData | null,
  dataTexture: null as WebGLTexture | null,
  colorRampTexture: null as WebGLTexture | null,
  vertexBuffer: null as WebGLBuffer | null,
  indexBuffer: null as WebGLBuffer | null,
  indexCount: 0,
  aPos: 0,
  aTexCoord: 0,
  map: null as any,

  getShader(gl, shaderDescription) {
    if (this.shaderMap.has(shaderDescription.variantName)) {
      return this.shaderMap.get(shaderDescription.variantName);
    }

    const vertexSource = `#version 300 es
      ${shaderDescription.vertexShaderPrelude}
      ${shaderDescription.define}

      in vec2 a_pos;
      in vec2 a_texCoord;

      out vec2 v_texCoord;

      void main() {
          v_texCoord = a_texCoord;
          gl_Position = projectTile(a_pos);
      }`;

    const fragmentSource = `#version 300 es
      precision highp float;

      in vec2 v_texCoord;
      out vec4 fragColor;

      uniform sampler2D u_dataTexture;
      uniform sampler2D u_colorRampTexture;
      uniform float u_opacity;
      uniform float u_zoom;
      uniform float u_minZoom;
      uniform float u_maxZoom;

      void main() {
          // Zoom 控制（带渐变）
          float fadeRange = 1.0;
          float fadeInFactor = smoothstep(u_minZoom - fadeRange, u_minZoom, u_zoom);
          float fadeOutFactor = 1.0 - smoothstep(u_maxZoom, u_maxZoom + fadeRange, u_zoom);
          float fadeFactor = fadeInFactor * fadeOutFactor;

          if (fadeFactor < 0.01) discard;

          // 采样数据
          float dataValue = texture(u_dataTexture, v_texCoord).r;

          // 过滤无效值
          // if (dataValue < 0.001) discard;

          // 映射到色带
          vec4 color = texture(u_colorRampTexture, vec2(dataValue, 0.5));

          fragColor = vec4(color.rgb, u_opacity * fadeFactor);
          // fragColor = vec4(dataValue, dataValue, dataValue, 1.0); // 验证 data的值
          // fragColor = texture(u_colorRampTexture, vec2(dataValue, 0.5));
          // float alpha = fadeFactor;
          // fragColor = vec4(alpha, alpha, alpha, 1.0);
      }`;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
      console.error("Vertex Shader:", gl.getShaderInfoLog(vertexShader));
    }

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
      console.error("Fragment Shader:", gl.getShaderInfoLog(fragmentShader));
    }

    const program = gl.createProgram()!;
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program:", gl.getProgramInfoLog(program));
    }

    this.aPos = gl.getAttribLocation(program, "a_pos");
    this.aTexCoord = gl.getAttribLocation(program, "a_texCoord");

    this.shaderMap.set(shaderDescription.variantName, program);
    return program;
  },

  onAdd(map, gl) {
    this.map = map;

    // 模拟数据（实际使用时替换为真实数据）
    this.gridData = this.generateMockData();

    // 创建数据纹理
    this.createDataTexture(gl);

    // 创建色带纹理
    this.createColorRamp(gl);

    // 创建网格
    this.createMesh(gl);

    console.log("✅ 格点图层初始化完成");
  },

  render(gl, args) {
    const program = this.getShader(gl, args.shaderData);
    gl.useProgram(program);

    // 投影矩阵
    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_projection_fallback_matrix"),
      false,
      args.defaultProjectionData.fallbackMatrix
    );
    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_projection_matrix"),
      false,
      args.defaultProjectionData.mainMatrix
    );
    gl.uniform4f(
      gl.getUniformLocation(program, "u_projection_tile_mercator_coords"),
      ...args.defaultProjectionData.tileMercatorCoords
    );
    gl.uniform4f(
      gl.getUniformLocation(program, "u_projection_clipping_plane"),
      ...args.defaultProjectionData.clippingPlane
    );
    gl.uniform1f(
      gl.getUniformLocation(program, "u_projection_transition"),
      args.defaultProjectionData.projectionTransition
    );

    // 🔧 绑定数据纹理（纹理单元0）
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.dataTexture);
    gl.uniform1i(gl.getUniformLocation(program, "u_dataTexture"), 0);

    // 🔧 绑定色带纹理（纹理单元1）
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.colorRampTexture);
    gl.uniform1i(gl.getUniformLocation(program, "u_colorRampTexture"), 1);

    // 🔧 传递 zoom 参数
    const zoom = this.map.getZoom();
    gl.uniform1f(gl.getUniformLocation(program, "u_zoom"), zoom);
    gl.uniform1f(gl.getUniformLocation(program, "u_minZoom"), 5.0); // 最小显示级别
    gl.uniform1f(gl.getUniformLocation(program, "u_maxZoom"), 12.0); // 最大显示级别

    // 🔧 透明度
    gl.uniform1f(gl.getUniformLocation(program, "u_opacity"), 0.7);

    // 绑定顶点缓冲区
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);

    // 设置位置属性
    const stride = 4 * Float32Array.BYTES_PER_ELEMENT; // 4个float
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(
      this.aPos,
      2, // 2个分量（x, y）
      gl.FLOAT,
      false,
      stride,
      0 // 偏移量0
    );

    // 设置纹理坐标属性
    gl.enableVertexAttribArray(this.aTexCoord);
    gl.vertexAttribPointer(
      this.aTexCoord,
      2, // 2个分量（u, v）
      gl.FLOAT,
      false,
      stride,
      2 * Float32Array.BYTES_PER_ELEMENT // 偏移2个float
    );

    // 绑定索引
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

    // 启用混合
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 绘制
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);

    this.map.triggerRepaint();
  },

  // 生成模拟数据
  generateMockData(): GridData {
    const width = 300;
    const height = 300;
    const values = new Float32Array(width * height);

    // 生成模拟温度场
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const nx = x / width;
        const ny = y / height;

        // 简单的正弦波模式
        const value = Math.sin(nx * Math.PI * 4) * Math.cos(ny * Math.PI * 4);
        values[y * width + x] = (value + 1) * 20; // 0-40范围
      }
    }

    return {
      width,
      height,
      values,
      minValue: 0,
      maxValue: 40,
      bounds: {
        west: 110,
        south: 30,
        east: 120,
        north: 40
      }
    };
  },

  createDataTexture(gl) {
    const data = this.gridData!;

    this.dataTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.dataTexture);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    // 归一化
    const normalized = new Float32Array(data.values.length);
    const range = data.maxValue - data.minValue;
    for (let i = 0; i < data.values.length; i++) {
      normalized[i] = (data.values[i] - data.minValue) / range;
    }

    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R32F,
      data.width,
      data.height,
      0,
      gl.RED,
      gl.FLOAT,
      normalized
    );

    console.log("✅ 数据纹理:", data.width, "x", data.height);
  },

  createColorRamp(gl) {
    // 🎨 定义颜色映射（温度色带示例）
    const colorStops = [
      { value: 0.0, color: [0, 0, 255] }, // 蓝色（冷）
      { value: 0.25, color: [0, 255, 255] }, // 青色
      { value: 0.5, color: [0, 255, 0] }, // 绿色
      { value: 0.75, color: [255, 255, 0] }, // 黄色
      { value: 1.0, color: [255, 0, 0] } // 红色（热）
    ];

    // 生成256色的色带
    const rampSize = 256;
    const rampData = new Uint8Array(rampSize * 4); // RGBA

    for (let i = 0; i < rampSize; i++) {
      const t = i / (rampSize - 1);

      // 找到当前值所在的区间
      let color = [0, 0, 0, 255];
      for (let j = 0; j < colorStops.length - 1; j++) {
        const stop1 = colorStops[j];
        const stop2 = colorStops[j + 1];

        if (t >= stop1.value && t <= stop2.value) {
          // 线性插值
          const localT = (t - stop1.value) / (stop2.value - stop1.value);
          color[0] =
            stop1.color[0] + (stop2.color[0] - stop1.color[0]) * localT;
          color[1] =
            stop1.color[1] + (stop2.color[1] - stop1.color[1]) * localT;
          color[2] =
            stop1.color[2] + (stop2.color[2] - stop1.color[2]) * localT;
          break;
        }
      }

      rampData[i * 4 + 0] = color[0];
      rampData[i * 4 + 1] = color[1];
      rampData[i * 4 + 2] = color[2];
      rampData[i * 4 + 3] = 255;
    }

    // 创建色带纹理
    this.colorRampTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.colorRampTexture);

    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      rampSize,
      1, // 1像素高度
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      rampData
    );

    console.log("✅ 色带纹理创建完成");
  },

  createMesh(gl) {
    const bounds = this.gridData.bounds;

    // 转换为墨卡托坐标
    const nw = maplibregl.MercatorCoordinate.fromLngLat({
      lng: bounds.west,
      lat: bounds.north
    });
    const ne = maplibregl.MercatorCoordinate.fromLngLat({
      lng: bounds.east,
      lat: bounds.north
    });
    const sw = maplibregl.MercatorCoordinate.fromLngLat({
      lng: bounds.west,
      lat: bounds.south
    });
    const se = maplibregl.MercatorCoordinate.fromLngLat({
      lng: bounds.east,
      lat: bounds.south
    });

    // 顶点数据：位置 + 纹理坐标
    // 格式：[x, y, u, v] × 4个顶点
    const vertices = new Float32Array([
      // 位置(墨卡托)      纹理坐标
      sw.x,
      sw.y,
      0.0,
      0.0, // 左下
      se.x,
      se.y,
      1.0,
      0.0, // 右下
      nw.x,
      nw.y,
      0.0,
      1.0, // 左上
      ne.x,
      ne.y,
      1.0,
      1.0 // 右上
    ]);

    // 索引（两个三角形）
    const indices = new Uint16Array([
      0,
      1,
      2, // 第一个三角形
      1,
      3,
      2 // 第二个三角形
    ]);

    // 创建顶点缓冲区
    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    // 创建索引缓冲区
    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    this.indexCount = indices.length;

    console.log("✅ 网格创建完成:", vertices.length / 4, "个顶点");
  }
};
