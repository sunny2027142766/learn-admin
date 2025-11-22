<script setup lang="ts">
import { onMounted, ref } from "vue";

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

// 替代 webglUtils.resizeCanvasToDisplaySize 的函数
function resizeCanvasToDisplaySize(canvas) {
  const displayWidth = canvas.clientWidth;
  const displayHeight = canvas.clientHeight;

  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }
}

const canvasRef = ref();

/**
 * 初始化学习，绘制一个三角形
 */
const initGLContext = image => {
  const canvas = canvasRef.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
in vec2 a_position;
in vec2 a_texCoord;

uniform vec2 u_resolution;

out vec2 v_texCoord;

void main() {
  // 将 position 从 像素转换为  0.0 - 1.0
  vec2 zeroToOne = a_position / u_resolution;
  // 转换 从 0->1 到 0->2
  vec2 zeroToTwo = zeroToOne * 2.0;
  // 从 0->2 到 -1 -> 1
  vec2 clipSpace = zeroToTwo - 1.0;

  gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);

  v_texCoord = a_texCoord;
}
`;

  const fragmentShaderSource = `#version 300 es
precision highp float;

uniform sampler2D u_image;

in vec2 v_texCoord;

out vec4 outColor;

void main() {
  vec2 onePixel = vec2(1) / vec2(textureSize(u_image, 0));

  // average the left, middle, and right pixels.
  outColor = (
      texture(u_image, v_texCoord) +
      texture(u_image, v_texCoord + vec2( onePixel.x, 0.0)) +
      texture(u_image, v_texCoord + vec2(-onePixel.x, 0.0))) / 3.0;
  // outColor = texture(u_image, v_texCoord).bgra;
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

  const program = createProgram(gl, vertexShader, fragmentShader);
  if (!program) {
    return;
  }

  const positionAttributeLocation = gl.getAttribLocation(program, "a_position");
  const texCoordAttributeLocation = gl.getAttribLocation(program, "a_texCoord");

  // uniforms
  const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
  const imageLocation = gl.getUniformLocation(program, "u_image");

  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

  // 创建缓冲区
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 设置属性值如何从缓冲区取出数据
  const size = 2; // 2 components per iteration
  const type = gl.FLOAT; // the data is 32bit floats
  const normalize = false; // don't normalize the data
  const stride = 0; // 0 = move forward size * sizeof(type) each iteration to get the next position
  const offset = 0; // start at the beginning of the buffer
  gl.vertexAttribPointer(
    positionAttributeLocation,
    size,
    type,
    normalize,
    stride,
    offset
  );

  const texCoordBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 1.0, 1.0, 0.0, 1.0, 1.0
    ]),
    gl.STATIC_DRAW
  );
  // 启用attribute
  gl.enableVertexAttribArray(texCoordAttributeLocation);
  // 设置属性值如何从缓冲区取出数据
  gl.vertexAttribPointer(texCoordAttributeLocation, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + 0);

  // Bind it to texture unit 0' 2D bind point
  gl.bindTexture(gl.TEXTURE_2D, texture);

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

  // 设置画布大小匹配显示区域的大小
  resizeCanvasToDisplaySize(canvas);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // Clear the canvas
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // 告诉WebGL运行着色器程序
  gl.useProgram(program);
  // 告诉它用那个缓冲区，如何从缓冲区取出数据给到属性
  gl.bindVertexArray(vao);

  gl.uniform2f(resolutionLocation, gl.canvas.width, gl.canvas.height);
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  // 设置一个和图片相同的矩形
  setRectangle(gl, 0, 0, image.width, image.height);

  // 告诉 shader获取图片texture从 0 开始
  gl.uniform1i(imageLocation, 0);

  // 告诉WebGL运行我们的GLSL程序
  const primitiveType = gl.TRIANGLES;
  const dOffset = 0;
  const count = 6; // 绘制3个顶点
  gl.drawArrays(primitiveType, dOffset, count);
};

function setRectangle(gl, x, y, width, height) {
  const x1 = x;
  const x2 = x + width;
  const y1 = y;
  const y2 = y + height;
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([x1, y1, x2, y1, x1, y2, x1, y2, x2, y1, x2, y2]),
    gl.STATIC_DRAW
  );
}

const fetchImageSource = () => {
  const image = new Image();
  image.src = "/static/images/leaves.jpg";
  image.onload = function () {
    initGLContext(image);
  };
};

onMounted(() => {
  fetchImageSource();
});
</script>

<template>
  <div class="grid grid-cols-3 gap-2">
    <canvas
      ref="canvasRef"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
  </div>
</template>

<style scoped lang="scss"></style>
