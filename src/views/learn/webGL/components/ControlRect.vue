<script lang="ts" setup>
import { onMounted, ref, watch, reactive } from "vue";

const canvasRef = ref();
let gl = null;
let program = null;
let vao = null;
let positionBuffer = null;
let positionAttributeLocation = null;

// 控制参数
const controls = reactive({
  // 三角形顶点坐标
  vertex1: { x: 0, y: 0 },
  vertex2: { x: 0, y: 0.5 },
  vertex3: { x: 0.7, y: 0 },
  // 颜色控制
  color: { r: 1, g: 0, b: 0.5, a: 1 },
  // 背景色
  bgColor: { r: 0, g: 0, b: 0, a: 0 },
  // 变换控制
  scale: 1,
  rotation: 0,
  translation: { x: 0, y: 0 }
});

function createShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  const success = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
  if (success) {
    return shader;
  } else {
    console.log("createShader failed:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
}

function createProgram(gl, vertexShader, fragmentShader) {
  const program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  const success = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (success) {
    return program;
  } else {
    console.log("createProgram failed:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
}

function resizeCanvasToDisplaySize(canvas) {
  const displayWidth = canvas.clientWidth;
  const displayHeight = canvas.clientHeight;

  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }
}

// 渲染函数
function render() {
  if (!gl || !program) return;

  const canvas = canvasRef.value;
  resizeCanvasToDisplaySize(canvas);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // 清除画布
  gl.clearColor(
    controls.bgColor.r,
    controls.bgColor.g,
    controls.bgColor.b,
    controls.bgColor.a
  );
  gl.clear(gl.COLOR_BUFFER_BIT);

  // 更新顶点数据
  const positions = [
    controls.vertex1.x,
    controls.vertex1.y,
    controls.vertex2.x,
    controls.vertex2.y,
    controls.vertex3.x,
    controls.vertex3.y
  ];

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

  // 使用程序
  gl.useProgram(program);

  // 设置uniform变量
  const colorLocation = gl.getUniformLocation(program, "u_color");
  const scaleLocation = gl.getUniformLocation(program, "u_scale");
  const rotationLocation = gl.getUniformLocation(program, "u_rotation");
  const translationLocation = gl.getUniformLocation(program, "u_translation");

  gl.uniform4f(
    colorLocation,
    controls.color.r,
    controls.color.g,
    controls.color.b,
    controls.color.a
  );
  gl.uniform1f(scaleLocation, controls.scale);
  gl.uniform1f(rotationLocation, (controls.rotation * Math.PI) / 180); // 转换为弧度
  gl.uniform2f(
    translationLocation,
    controls.translation.x,
    controls.translation.y
  );

  // 绑定VAO并绘制
  gl.bindVertexArray(vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const initGLContext = () => {
  const canvas = canvasRef.value;
  gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  // 更新的顶点着色器，支持变换
  const vertexShaderSource = `#version 300 es
in vec4 a_position;

uniform float u_scale;
uniform float u_rotation;
uniform vec2 u_translation;

void main() {
  // 应用缩放
  vec2 scaledPosition = a_position.xy * u_scale;

  // 应用旋转
  float cosR = cos(u_rotation);
  float sinR = sin(u_rotation);
  vec2 rotatedPosition = vec2(
    scaledPosition.x * cosR - scaledPosition.y * sinR,
    scaledPosition.x * sinR + scaledPosition.y * cosR
  );

  // 应用平移
  vec2 finalPosition = rotatedPosition + u_translation;

  gl_Position = vec4(finalPosition, 0.0, 1.0);
}
`;

  // 更新的片段着色器，支持动态颜色
  const fragmentShaderSource = `#version 300 es
precision highp float;

uniform vec4 u_color;
out vec4 outColor;

void main() {
  outColor = u_color;
}
`;

  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  const fragmentShader = createShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShaderSource
  );

  if (!vertexShader || !fragmentShader) {
    return;
  }

  program = createProgram(gl, vertexShader, fragmentShader);
  if (!program) {
    return;
  }

  positionAttributeLocation = gl.getAttribLocation(program, "a_position");

  // 创建缓冲区
  positionBuffer = gl.createBuffer();

  // 创建VAO
  vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(positionAttributeLocation);

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.vertexAttribPointer(positionAttributeLocation, 2, gl.FLOAT, false, 0, 0);

  // 初始渲染
  render();
};

// 监听控制参数变化
watch(controls, render, { deep: true });

// 重置函数
const resetControls = () => {
  Object.assign(controls, {
    vertex1: { x: 0, y: 0 },
    vertex2: { x: 0, y: 0.5 },
    vertex3: { x: 0.7, y: 0 },
    color: { r: 1, g: 0, b: 0.5, a: 1 },
    bgColor: { r: 0, g: 0, b: 0, a: 0 },
    scale: 1,
    rotation: 0,
    translation: { x: 0, y: 0 }
  });
};

onMounted(() => {
  initGLContext();
});
</script>

<template>
  <div style="display: flex; gap: 20px; padding: 20px">
    <!-- WebGL Canvas -->
    <div>
      <canvas
        ref="canvasRef"
        :width="500"
        :height="400"
        style="background: white; border: 2px solid #ccc"
      />
    </div>

    <!-- 控制面板 -->
    <div
      style="
        min-width: 300px;
        padding: 20px;
        background: #f5f5f5;
        border-radius: 8px;
      "
    >
      <h3 style="margin-top: 0">WebGL 控制器</h3>

      <!-- 顶点控制 -->
      <div style="margin-bottom: 20px">
        <h4>三角形顶点</h4>
        <div style="margin-bottom: 10px">
          <label>顶点1: </label>
          <input
            v-model.number="controls.vertex1.x"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 80px"
          />
          <span>X: {{ controls.vertex1.x.toFixed(2) }}</span>
          <input
            v-model.number="controls.vertex1.y"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 80px"
          />
          <span>Y: {{ controls.vertex1.y.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>顶点2: </label>
          <input
            v-model.number="controls.vertex2.x"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 80px"
          />
          <span>X: {{ controls.vertex2.x.toFixed(2) }}</span>
          <input
            v-model.number="controls.vertex2.y"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 80px"
          />
          <span>Y: {{ controls.vertex2.y.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>顶点3: </label>
          <input
            v-model.number="controls.vertex3.x"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 80px"
          />
          <span>X: {{ controls.vertex3.x.toFixed(2) }}</span>
          <input
            v-model.number="controls.vertex3.y"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 80px"
          />
          <span>Y: {{ controls.vertex3.y.toFixed(2) }}</span>
        </div>
      </div>

      <!-- 变换控制 -->
      <div style="margin-bottom: 20px">
        <h4>变换</h4>
        <div style="margin-bottom: 10px">
          <label>缩放: </label>
          <input
            v-model.number="controls.scale"
            type="range"
            min="0.1"
            max="3"
            step="0.1"
            style="width: 150px"
          />
          <span>{{ controls.scale.toFixed(1) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>旋转: </label>
          <input
            v-model.number="controls.rotation"
            type="range"
            min="0"
            max="360"
            step="5"
            style="width: 150px"
          />
          <span>{{ controls.rotation }}°</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>平移X: </label>
          <input
            v-model.number="controls.translation.x"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.translation.x.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>平移Y: </label>
          <input
            v-model.number="controls.translation.y"
            type="range"
            min="-1"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.translation.y.toFixed(2) }}</span>
        </div>
      </div>

      <!-- 颜色控制 -->
      <div style="margin-bottom: 20px">
        <h4>三角形颜色</h4>
        <div style="margin-bottom: 10px">
          <label>红色: </label>
          <input
            v-model.number="controls.color.r"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.color.r.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>绿色: </label>
          <input
            v-model.number="controls.color.g"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.color.g.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>蓝色: </label>
          <input
            v-model.number="controls.color.b"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.color.b.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>透明度: </label>
          <input
            v-model.number="controls.color.a"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.color.a.toFixed(2) }}</span>
        </div>
      </div>

      <!-- 背景色控制 -->
      <div style="margin-bottom: 20px">
        <h4>背景颜色</h4>
        <div style="margin-bottom: 10px">
          <label>红色: </label>
          <input
            v-model.number="controls.bgColor.r"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.bgColor.r.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>绿色: </label>
          <input
            v-model.number="controls.bgColor.g"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.bgColor.g.toFixed(2) }}</span>
        </div>
        <div style="margin-bottom: 10px">
          <label>蓝色: </label>
          <input
            v-model.number="controls.bgColor.b"
            type="range"
            min="0"
            max="1"
            step="0.05"
            style="width: 150px"
          />
          <span>{{ controls.bgColor.b.toFixed(2) }}</span>
        </div>
      </div>

      <!-- 重置按钮 -->
      <button
        style="
          padding: 10px 20px;
          color: white;
          cursor: pointer;
          background: #007bff;
          border: none;
          border-radius: 4px;
        "
        @click="resetControls"
      >
        重置所有参数
      </button>
    </div>
  </div>
</template>

<style scoped>
input[type="range"] {
  margin: 0 10px;
}

label {
  display: inline-block;
  width: 60px;
  font-size: 14px;
}

span {
  display: inline-block;
  width: 50px;
  font-size: 12px;
  color: #666;
}

h4 {
  padding-bottom: 5px;
  margin: 10px 0 5px;
  color: #333;
  border-bottom: 1px solid #ddd;
}
</style>
