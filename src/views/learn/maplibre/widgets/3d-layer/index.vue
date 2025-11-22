<script setup lang="ts">
import maplibregl, { CustomLayerInterface } from "maplibre-gl";
import { gridDataLayer } from "@/views/learn/maplibre/utils/addGridLayer";

// 创建一个自定义样式层来实现WebGL内容 3d
const highlightLayer: CustomLayerInterface = {
  id: "highlight",
  type: "custom",
  shaderMap: new Map(),

  // Helper method for creating a shader based on current map projection - globe will automatically switch to mercator when some condition is fulfilled.
  getShader(gl, shaderDescription) {
    // Pick a shader based on the current projection, defined by `variantName`.
    if (this.shaderMap.has(shaderDescription.variantName)) {
      return this.shaderMap.get(shaderDescription.variantName);
    }

    // 创建顶点着色器的 GLSL 源码
    // Create GLSL source for vertex shader
    //
    // Note that we need to use a complex function to project from the source mercator
    // coordinates to the globe. Internal shaders in MapLibre need to do this too.
    // 注意：我们需要通过一个复杂函数将源墨卡托坐标投影到地球曲面。MapLibre 的内部着色器也需要执行此操作。
    // This is done using the `projectTile` function.
    // 该功能通过 `projectTile` 函数实现。
    //
    // In MapLibre, this function accepts vertex coordinates local to the current tile,
    // in range 0..EXTENT (8192), but for custom layers MapLibre supplies uniforms such that
    // the function accepts mercator coordinates of the whole world in range 0..1.
    // This is controlled by the `u_projection_tile_mercator_coords` uniform.
    // 在 MapLibre 中，该函数接收当前瓦片的局部顶点坐标（范围为 0..EXTENT，即 8192）
    // 但对于自定义图层，MapLibre 会提供相关统一变量（uniforms）使得该函数能够接收全球范围的墨卡托坐标（范围为 0..1）
    // 此行为由 `u_projection_tile_mercator_coords` 统一变量控制。
    //
    // The `projectTile` function can also handle mercator to globe transitions and can
    // handle the mercator projection - different code is supplied based on what projection is used,
    // and for this reason we use different shaders based on what shader projection variant is currently used.
    // See `variantName` usage earlier in this file.
    // `projectTile` 函数还支持墨卡托坐标到地球曲面的过渡效果，并且能够适配墨卡托投影——会根据当前使用的投影类型提供不同的实现代码
    // 因此，我们需要根据当前启用的着色器投影变体（variant）来使用对应的着色器
    // 参见本文档前文对 `variantName` 的使用说明。
    //
    // The code for the projection function and uniforms is also supplied by MapLibre
    // and must be injected into custom layer shaders in order to draw on a globe.
    // We simply use string interpolation for that here.
    // 投影函数的实现代码和相关统一变量（uniforms）也由 MapLibre 提供
    // 为了在地球曲面上正确绘制，必须将这些代码注入到自定义图层的着色器中
    // 本文档中我们通过字符串插值（string interpolation）的方式完成此注入操作
    //
    // See MapLibre source code for more details, especially src/shaders/_projection_globe.vertex.glsl
    const vertexSource = `#version 300 es
            // Inject MapLibre projection code
            // 注入 Maplibre 投影代码
            ${shaderDescription.vertexShaderPrelude}
            ${shaderDescription.define}

            in vec2 a_pos;

            void main() {
                gl_Position = projectTile(a_pos);
            }`;

    // 创建片元着色器的 GLSL 源码
    // create GLSL source for fragment shader
    const fragmentSource = `#version 300 es

            out highp vec4 fragColor;
            void main() {
                fragColor = vec4(1.0, 0.0, 1.0, 0.75);
            }`;

    // 创建顶点着色器
    // create a vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    // 创建片元着色器
    // create a fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    // link the two shaders into a WebGL program
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    this.aPos = gl.getAttribLocation(program, "a_pos");

    this.shaderMap.set(shaderDescription.variantName, program);

    return program;
  },

  // method called when the layer is added to the map
  // Search for StyleImageInterface in https://maplibre.org/maplibre-gl-js/docs/API/
  onAdd(map, gl) {
    // define vertices of the triangle to be rendered in the custom style layer
    const zhengzhou = maplibregl.MercatorCoordinate.fromLngLat({
      lng: 113.68,
      lat: 34.76
    });
    const luoyang = maplibregl.MercatorCoordinate.fromLngLat({
      lng: 112.45,
      lat: 34.62
    });
    const nanyang = maplibregl.MercatorCoordinate.fromLngLat({
      lng: 112.54,
      lat: 33.0
    });

    // create and initialize a WebGLBuffer to store vertex and color data
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        zhengzhou.x,
        zhengzhou.y,
        nanyang.x,
        nanyang.y,
        luoyang.x,
        luoyang.y
      ]),
      gl.STATIC_DRAW
    );

    // MapLibre 地球投影中地平线裁剪机制说明：
    // Explanation of horizon clipping in MapLibre globe projection:
    //
    // When zooming in, the triangle will eventually start doing what at first glance
    // appears to be clipping the underlying map.
    // 当地图放大时，三角形（几何体）最终会出现一种视觉效果仿佛是在裁剪下方的地图图层
    //
    // Instead it is being clipped by the "horizon" plane, which the globe uses to
    // clip any geometry behind horizon (regular face culling isn't enough).
    // The horizon plane is not necessarily aligned with the near/far planes.
    // The clipping is done by assigning a custom value to `gl_Position.z` in the `projectTile`
    // MapLibre uses a constant z value per layer, so `gl_Position.z` can be anything,
    // since it later gets overwritten by `glDepthRange`.
    // 但实际上，这是被「地平线平面」（horizon plane）裁剪的结果
    // 地球投影模式会通过该平面裁剪所有位于地平线后方的几何体（常规的面剔除无法满足需求）
    // 地平线平面不一定与近裁剪面/远裁剪面（near/far planes）对齐
    // 裁剪功能通过在 `projectTile` 函数中为 `gl_Position.z` 分配自定义值实现
    // MapLibre 为每个图层使用固定的 z 值，因此 `gl_Position.z` 可以是任意值
    // 因为它之后会被 `glDepthRange` 覆盖重写。
    //
    // At high zooms, the triangle's three vertices can end up beyond the horizon plane,
    // resulting in the triangle getting clipped.
    // 在高缩放级别下，三角形的三个顶点可能全部位于地平线平面之外
    // 导致整个三角形被裁剪（从而出现上述视觉效果）
    //
    // This can be fixed by subdividing the triangle's geometry.
    // This is in general advisable to do, since without subdivision
    // geometry would not project to a curved shape under globe projection.
    // MapLibre also internally subdivides all geometry when globe projection is used.
    // 该问题可通过对三角形几何体进行「细分」（subdivision）解决。
    // 通常情况下，细分操作是推荐执行的：
    // 因为若不进行细分，几何体在地球投影模式下无法正确投影为曲面形状
    // 当启用地球投影时，MapLibre 内部也会对所有几何体执行细分处理。
  },

  // method fired on each animation frame
  render(gl, args) {
    const program = this.getShader(gl, args.shaderData);
    gl.useProgram(program);
    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_projection_fallback_matrix"),
      false,
      args.defaultProjectionData.fallbackMatrix // convert mat4 from gl-matrix to a plain array
    );
    gl.uniformMatrix4fv(
      gl.getUniformLocation(program, "u_projection_matrix"),
      false,
      args.defaultProjectionData.mainMatrix // convert mat4 from gl-matrix to a plain array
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

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3);
  }
};

function addCustomLayer() {
  window.maplibre.addLayer(highlightLayer);
}

// 2d模式
const highlightLayer2 = {
  id: "highlight2",
  type: "custom",

  // method called when the layer is added to the map
  // Search for StyleImageInterface in https://maplibre.org/maplibre-gl-js/docs/API/
  onAdd(map, gl) {
    // create GLSL source for vertex shader
    const vertexSource = `#version 300 es

            uniform mat4 u_matrix;
            in vec2 a_pos;
            void main() {
                gl_Position = u_matrix * vec4(a_pos, 0.0, 1.0);
            }`;

    // create GLSL source for fragment shader
    const fragmentSource = `#version 300 es

            out highp vec4 fragColor;
            void main() {
                fragColor = vec4(1.0, 0.0, 0.0, 0.5);
            }`;

    // create a vertex shader
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    // create a fragment shader
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    // link the two shaders into a WebGL program
    this.program = gl.createProgram();
    gl.attachShader(this.program, vertexShader);
    gl.attachShader(this.program, fragmentShader);
    gl.linkProgram(this.program);

    this.aPos = gl.getAttribLocation(this.program, "a_pos");

    // define vertices of the triangle to be rendered in the custom style layer
    const helsinki = maplibregl.MercatorCoordinate.fromLngLat({
      lng: 25.004,
      lat: 60.239
    });
    const berlin = maplibregl.MercatorCoordinate.fromLngLat({
      lng: 13.403,
      lat: 52.562
    });
    const kyiv = maplibregl.MercatorCoordinate.fromLngLat({
      lng: 30.498,
      lat: 50.541
    });

    // create and initialize a WebGLBuffer to store vertex and color data
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        helsinki.x,
        helsinki.y,
        berlin.x,
        berlin.y,
        kyiv.x,
        kyiv.y
      ]),
      gl.STATIC_DRAW
    );
  },

  // method fired on each animation frame
  render(gl, args) {
    gl.useProgram(this.program);
    gl.uniformMatrix4fv(
      gl.getUniformLocation(this.program, "u_matrix"),
      false,
      args.defaultProjectionData.mainMatrix
    );
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3);
  }
};

function addCustomLayer2() {
  window.maplibre.addLayer(highlightLayer2);
}

const highlightLayer3: CustomLayerInterface = {
  id: "highlight3",
  type: "custom",
  shaderMap: new Map(),

  getShader(gl, shaderDescription) {
    if (this.shaderMap.has(shaderDescription.variantName)) {
      return this.shaderMap.get(shaderDescription.variantName);
    }
    const vertexSource = `#version 300 es
            ${shaderDescription.vertexShaderPrelude}
            ${shaderDescription.define}

            in vec2 a_pos;

            void main() {
                gl_Position = projectTile(a_pos);
            }`;

    const fragmentSource = `#version 300 es

            out highp vec4 fragColor;
            void main() {
                fragColor = vec4(1.0, 0.0, 1.0, 0.75);
            }`;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    this.aPos = gl.getAttribLocation(program, "a_pos");

    this.shaderMap.set(shaderDescription.variantName, program);

    return program;
  },

  onAdd(map, gl) {
    // 定义 5 个城市坐标
    // const cities = [
    //   { lng: 113.68, lat: 34.76 }, // 郑州
    //   { lng: 112.45, lat: 34.62 }, // 洛阳
    //   { lng: 112.54, lat: 33.0 }, // 南阳
    //   { lng: 114.3, lat: 34.8 }, // 开封
    //   { lng: 113.88, lat: 33.75 } // 平顶山
    // ];
    //
    // const coords = cities.map(city =>
    //   maplibregl.MercatorCoordinate.fromLngLat(city)
    // );
    //
    // // 关键：定义多个三角形的顶点
    // // 模式：gl.TRIANGLES - 每3个顶点构成一个独立三角形
    // const vertices = new Float32Array([
    //   // 三角形 1：郑州-南阳-洛阳
    //   coords[0].x,
    //   coords[0].y,
    //   coords[2].x,
    //   coords[2].y,
    //   coords[1].x,
    //   coords[1].y,
    //
    //   coords[0].x,
    //   coords[0].y,
    //   coords[3].x,
    //   coords[3].y,
    //   coords[4].x,
    //   coords[4].y
    // ]);

    // 绘制一个河流状的带状图形（模拟黄河）
    const riverPoints = [
      { lng: 110.0, lat: 35.0 },
      { lng: 111.0, lat: 35.2 },
      { lng: 112.0, lat: 35.1 },
      { lng: 113.0, lat: 34.8 },
      { lng: 114.0, lat: 34.7 }
    ];

    const coords = riverPoints.map(p =>
      maplibregl.MercatorCoordinate.fromLngLat(p)
    );

    // TRIANGLE_STRIP 顶点组织：之字形排列
    // 每增加一个顶点，就与前两个顶点构成新三角形
    //
    // 顶点顺序：
    //   0---2---4---6  (上边)
    //   | \ | \ | \ |
    //   1---3---5---7  (下边)
    //
    // 生成三角形：(0,1,2), (1,2,3), (2,3,4), ...

    const width = 0.01; // 河流宽度（墨卡托坐标）
    const vertices: number[] = [];

    riverPoints.forEach((point, i) => {
      const coord = coords[i];
      // 上边点
      vertices.push(coord.x, coord.y + width);
      // 下边点
      vertices.push(coord.x, coord.y - width);
    });

    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    // gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    console.log("✅ TRIANGLE_STRIP 顶点数:", vertices.length / 2);
    console.log("📐 生成三角形数:", vertices.length / 2 - 2);
  },

  render(gl, args) {
    const program = this.getShader(gl, args.shaderData);
    gl.useProgram(program);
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

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 10);
  }
};

function addCustomLayer3() {
  window.maplibre.addLayer(highlightLayer3);
}

const highlightLayer4: CustomLayerInterface = {
  id: "highlight4",
  type: "custom",
  shaderMap: new Map(),
  vertexBuffer: null as WebGLBuffer | null,
  indexBuffer: null as WebGLBuffer | null,
  indexCount: 0,

  getShader(gl, shaderDescription) {
    if (this.shaderMap.has(shaderDescription.variantName)) {
      return this.shaderMap.get(shaderDescription.variantName);
    }
    const vertexSource = `#version 300 es
            ${shaderDescription.vertexShaderPrelude}
            ${shaderDescription.define}

            in vec2 a_pos;

            void main() {
                gl_Position = projectTile(a_pos);
            }`;

    const fragmentSource = `#version 300 es

            out highp vec4 fragColor;
            void main() {
                fragColor = vec4(0.9, 0.6, 0.2, 0.6);
            }`;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    this.aPos = gl.getAttribLocation(program, "a_pos");

    this.shaderMap.set(shaderDescription.variantName, program);

    return program;
  },

  onAdd(map, gl) {
    // 创建一个 3x3 的网格（9个顶点，8个三角形）
    //
    // 网格布局：
    //   0---1---2
    //   |   |   |
    //   3---4---5
    //   |   |   |
    //   6---7---8
    //
    // 优势：顶点只存储一次，通过索引复用

    const gridSize = 3;
    const startLng = 112.0;
    const startLat = 34.0;
    const step = 0.5; // 网格间距

    const vertices = [];
    const indices = [];

    // 生成顶点
    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const coord = maplibregl.MercatorCoordinate.fromLngLat({
          lng: startLng + col * step,
          lat: startLat + row * step
        });
        vertices.push(coord.x, coord.y);
      }
    }

    // 生成索引（构建三角形）
    // 每个格子由2个三角形组成
    for (let row = 0; row < gridSize - 1; row++) {
      for (let col = 0; col < gridSize - 1; col++) {
        const topLeft = row * gridSize + col;
        const topRight = topLeft + 1;
        const bottomLeft = topLeft + gridSize;
        const bottomRight = bottomLeft + 1;

        // 第一个三角形（左上）
        indices.push(topLeft, bottomLeft, topRight);
        // 第二个三角形（右下）
        indices.push(bottomLeft, topRight, bottomRight);
      }
    }

    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(indices),
      gl.STATIC_DRAW
    );
    this.indexCount = indices.length;
    console.log("✅ 顶点数:", vertices.length / 2);
    console.log("📐 索引数:", indices.length);
    console.log("🔺 三角形数:", indices.length / 3);
    console.log(
      "💾 节省内存:",
      `${((1 - vertices.length / 2 / ((indices.length * 2) / 3)) * 100).toFixed(1)}%`
    );
  },

  render(gl, args) {
    const program = this.getShader(gl, args.shaderData);
    gl.useProgram(program);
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

    // 绑定顶点缓冲区
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    // 绑定索引缓冲区
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 关键：使用 drawElements 而不是 drawArrays
    // 参数：(模式, 索引数量, 索引类型, 偏移量)
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
  }
};

function addCustomLayer4() {
  window.maplibre.addLayer(highlightLayer4);
}

const highlightLayer5: CustomLayerInterface = {
  id: "highlight5",
  type: "custom",
  shaderMap: new Map(),

  getShader(gl, shaderDescription) {
    if (this.shaderMap.has(shaderDescription.variantName)) {
      return this.shaderMap.get(shaderDescription.variantName);
    }
    const vertexSource = `#version 300 es
            ${shaderDescription.vertexShaderPrelude}
            ${shaderDescription.define}

            in vec2 a_pos;

            void main() {
                gl_Position = projectTile(a_pos);
            }`;

    const fragmentSource = `#version 300 es

            out highp vec4 fragColor;
            void main() {
                fragColor = vec4(1.0, 0.0, 1.0, 0.75);
            }`;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    this.aPos = gl.getAttribLocation(program, "a_pos");

    this.shaderMap.set(shaderDescription.variantName, program);

    return program;
  },

  onAdd(map, gl) {
    // 中心点
    const center = {
      lng: 113.68,
      lat: 34.76
    };
    const r = 100 * 1000;

    const vertices = [];

    const centerMercator = maplibregl.MercatorCoordinate.fromLngLat(center);
    const metersPerUnit = centerMercator.meterInMercatorCoordinateUnits();
    const radius = r * metersPerUnit;

    console.log("1米 = ", metersPerUnit, "墨卡托单位");
    console.log("1公里 = ", radius, "墨卡托单位");

    vertices.push(centerMercator.x, centerMercator.y);
    const step = (2 * Math.PI) / 5;
    // 计算 5个 外顶点
    for (let i = 0; i < 5; i++) {
      const theta = -Math.PI / 2 + i * step;
      const x = centerMercator.x + radius * Math.cos(theta);
      const y = centerMercator.y + radius * Math.sin(theta);
      vertices.push(x, y);
    }

    // 添加第一个在最后
    const firstX = centerMercator.x + radius * Math.cos(-Math.PI / 2);
    const firstY = centerMercator.y + radius * Math.sin(-Math.PI / 2);

    vertices.push(firstX, firstY);

    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  },

  render(gl, args) {
    const program = this.getShader(gl, args.shaderData);
    gl.useProgram(program);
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

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_FAN, 0, 7);
  }
};

function addCustomLayer5() {
  window.maplibre.addLayer(highlightLayer5);
}

/**
 * 五角星需要 内外两圈顶点
 * 可以通过两种方式实现
 * 1. TRIANGLE_FAN
 * 2. TRIANGLES 通过顶点索引
 * 3. LINE_LOOP 只绘制外轮廓
 */
const highlightLayer6: CustomLayerInterface = {
  id: "highlight6",
  type: "custom",
  shaderMap: new Map(),

  getShader(gl, shaderDescription) {
    this.shaderMap.clear(); // 调试时取消注释
    if (this.shaderMap.has(shaderDescription.variantName)) {
      return this.shaderMap.get(shaderDescription.variantName);
    }
    const vertexSource = `#version 300 es
            ${shaderDescription.vertexShaderPrelude}
            ${shaderDescription.define}

            in vec2 a_pos;

            uniform float u_time;
            uniform float u_amplitude; // 振幅
            uniform float u_pitch;  // 🆕 地图倾斜角度

            void main() {
                // vec2 pos = a_pos;
                // // 计算偏移（墨卡托单位）
                // float offset = sin(u_time) * u_amplitude;
                // pos.y += offset;
                //
                // gl_Position = projectTile(pos);

                vec4 position = projectTile(a_pos);

                // 计算高度
                float height = sin(u_time) * u_amplitude;

                // 🆕 考虑地图倾斜（pitch）时的透视
                // pitch = 0：俯视（垂直向上）
                // pitch > 0：斜视（有透视效果）
                float pitchFactor = cos(u_pitch);

                position.y -= height * position.w * pitchFactor;

                // 🆕 添加 Z 轴深度（可选，增强 3D 感）
                position.z += height * position.w * sin(u_pitch) * 0.5;

                gl_Position = position;
            }`;

    const fragmentSource = `#version 300 es
            precision highp float;
            out highp vec4 fragColor;

            uniform float u_time;

            void main() {
                // fragColor = vec4(1.0, 0.0, 1.0, 0.75);
                // 🔧 颜色随时间闪烁
                float brightness = (sin(u_time) + 1.0) * 0.5;  // 0到1之间
                fragColor = vec4(brightness, brightness, 0.0, 1.0);  // 黄色闪烁
            }`;

    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexSource);
    gl.compileShader(vertexShader);

    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentSource);
    gl.compileShader(fragmentShader);

    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    this.aPos = gl.getAttribLocation(program, "a_pos");

    this.shaderMap.set(shaderDescription.variantName, program);

    return program;
  },

  onAdd(map, gl) {
    this.map = map;
    // 中心点
    const center = {
      lng: 113.68,
      lat: 34.76
    };
    const r = 100 * 1000;

    const vertices = [];

    const centerMercator = maplibregl.MercatorCoordinate.fromLngLat(center);
    // vertices.push(centerMercator.x, centerMercator.y);

    // 计算半径
    const metersPerUnit = centerMercator.meterInMercatorCoordinateUnits();
    const radius = r * metersPerUnit;
    // 内半径 黄金比例 内半径 / 外半径 ≈ 0.328
    const innerRadius = radius * 0.328;

    const step = (2 * Math.PI) / 5;
    // 交错生成外顶点和内顶点
    // 计算 5个 外顶点
    for (let i = 0; i < 5; i++) {
      const theta = -Math.PI / 2 + i * step;
      const beta = -Math.PI / 2 + step / 2 + i * step;

      const x = centerMercator.x + radius * Math.cos(theta);
      const y = centerMercator.y + radius * Math.sin(theta);
      const x_i = centerMercator.x + innerRadius * Math.cos(beta);
      const y_i = centerMercator.y + innerRadius * Math.sin(beta);
      vertices.push(x, y);
      vertices.push(x_i, y_i);
    }

    // 顶点索引示意：
    // 0: 中心
    // 1: 外0, 2: 内0
    // 3: 外1, 4: 内1
    // 5: 外2, 6: 内2
    // 7: 外3, 8: 内3
    // 9: 外4, 10: 内4

    // 添加第一个在最后
    const firstX = centerMercator.x + radius * Math.cos(-Math.PI / 2);
    const firstY = centerMercator.y + radius * Math.sin(-Math.PI / 2);

    vertices.push(firstX, firstY);

    // 创建顶点索引
    const indices = [];
    for (let i = 0; i < 5; i++) {
      const outerIndex = 1 + i * 2; // 外顶点 1，3，5，7
      const innerIndex = 2 + i * 2; // 内顶点 2,4,6,8,10
      const nextOuterIndex = 1 + ((i + 1) % 5) * 2; // i === 4 时候，nextOuterIndex 为 1

      // 三角形 1
      indices.push(0, outerIndex, innerIndex);
      indices.push(0, innerIndex, nextOuterIndex);
    }

    this.indexCount = indices.length;

    // 🆕 记录开始时间
    this.startTime = Date.now();

    // 🆕 动画参数
    this.amplitude = 0.01; // 振幅
    this.speed = 2.0; // 速度（频率）

    // 创建顶点缓冲区
    this.vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);

    // 创建索引缓冲区
    this.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(indices),
      gl.STATIC_DRAW
    );
  },

  render(gl, args) {
    const program = this.getShader(gl, args.shaderData);
    gl.useProgram(program);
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

    // 🆕 计算当前时间（秒）
    const currentTime = (Date.now() - this.startTime) / 1000;
    // 传递 uniform
    const timeLocation = gl.getUniformLocation(program, "u_time");
    gl.uniform1f(timeLocation, currentTime * this.speed);
    // 传递 振幅
    const amplitudeLocation = gl.getUniformLocation(program, "u_amplitude");
    gl.uniform1f(amplitudeLocation, this.amplitude);

    // 🆕 传递地图倾斜角度
    const pitch = (this.map.getPitch() * Math.PI) / 180; // 转弧度
    gl.uniform1f(gl.getUniformLocation(program, "u_pitch"), pitch);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.enableVertexAttribArray(this.aPos);
    gl.vertexAttribPointer(this.aPos, 2, gl.FLOAT, false, 0, 0);
    // 绑定索引
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // gl.drawArrays(gl.TRIANGLE_FAN, 0, 12);
    gl.drawArrays(gl.LINE_LOOP, 0, 10);
    // 通过 索引绘制
    // gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);

    this.map.triggerRepaint();
  }
};

function addCustomLayer6() {
  window.maplibre.addLayer(highlightLayer6);
}

function addGridLayer() {
  window.maplibre.addLayer(gridDataLayer);
}
</script>

<template>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer"
  >
    三角形Globe
  </el-button>

  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer2"
  >
    三角形2d
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer3"
  >
    多个三角形
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer4"
  >
    网格
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer5"
  >
    正五边形
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer6"
  >
    五角星
  </el-button>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addGridLayer"
  >
    格点值
  </el-button>
</template>

<style scoped lang="scss"></style>
