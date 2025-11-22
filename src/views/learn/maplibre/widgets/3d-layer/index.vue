<script setup lang="ts">
import maplibregl, { CustomLayerInterface } from "maplibre-gl";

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
</script>

<template>
  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer"
  >
    三角形layer
  </el-button>

  <el-button
    class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
    @click="addCustomLayer2"
  >
    三角形layer2
  </el-button>
</template>

<style scoped lang="scss"></style>
