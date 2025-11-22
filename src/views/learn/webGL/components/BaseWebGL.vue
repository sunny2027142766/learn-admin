<script lang="ts" setup>
import { onMounted, ref } from "vue";
import Matrix3 from "@/views/learn/webGL/utils/Matrix3";
import Matrix4 from "@/views/learn/webGL/utils/Matrix4";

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
const initGLContext = () => {
  const canvas = canvasRef.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// an attribute is an input (in) to a vertex shader.
// It will receive data from a buffer
in vec4 a_position;

// all shaders have a main function
void main() {
  // gl_Position is a special constiable a vertex shader
  // is responsible for setting
  gl_Position = a_position;
}
`;

  const fragmentShaderSource = `#version 300 es
// fragment shaders don't have a default precision so we need
// to pick one. highp is a good default. It means "high precision"
precision highp float;

// we need to declare an output for the fragment shader
out vec4 outColor;

void main() {
  // Just set the output to a constant reddish-purple
  outColor = vec4(1, 0, 0.5, 1);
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

  // 创建缓冲区
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 绑定点数据
  const positions = [0, 0, 0, 0.5, 0.7, 0];

  // 数据放到positionBuffer上
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

  // 告诉属性如何从缓冲区取出数据
  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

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

  // 告诉WebGL运行我们的GLSL程序
  const primitiveType = gl.TRIANGLES;
  const dOffset = 0;
  const count = 3; // 绘制3个顶点
  gl.drawArrays(primitiveType, dOffset, count);
};

const canvasRef2 = ref();

/**
 * 通过像素转换为裁剪空间坐标进行绘制一个矩形
 * 了解到转换后如果没有进行反转坐标，则原点位置是在左下角
 */
const initGLContext2 = () => {
  const canvas = canvasRef2.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// an attribute is an input (in) to a vertex shader.
// It will receive data from a buffer
in vec2 a_position;
uniform vec2 u_resolution;

void main() {
  // convert the position from pixels to 0.0 to 1.0
  vec2 zeroToOne = a_position / u_resolution;

  // convert from 0->1 to 0->2
  vec2 zeroToTwo = zeroToOne * 2.0;

  // convert from 0->2 to -1->+1 (clip space)
  vec2 clipSpace = zeroToTwo - 1.0;
  // WebGL把+Y轴当作向上，-Y当作向下
  // 在裁剪空间中，左下角为-1, -1
  // 所以坐标原点在左下角
  // gl_Position = vec4(clipSpace, 0, 1);
  // 进行转换后，坐标原点为左上
  gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
}
`;

  const fragmentShaderSource = `#version 300 es
// fragment shaders don't have a default precision so we need
// to pick one. highp is a good default. It means "high precision"
precision highp float;

// we need to declare an output for the fragment shader
out vec4 outColor;

void main() {
  // Just set the output to a constant reddish-purple
  outColor = vec4(1, 0, 0.5, 1);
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

  const resolutionUniformLocation = gl.getUniformLocation(
    program,
    "u_resolution"
  );

  // 创建缓冲区
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 绑定点数据
  const positions = [10, 20, 80, 20, 10, 30, 10, 30, 80, 20, 80, 30];

  // 数据放到positionBuffer上
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

  // 告诉属性如何从缓冲区取出数据
  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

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

  // Pass in the canvas resolution so we can convert from
  // pixels to clip space in the shader
  gl.uniform2f(resolutionUniformLocation, gl.canvas.width, gl.canvas.height);

  // 告诉WebGL运行我们的GLSL程序
  const primitiveType = gl.TRIANGLES;
  const dOffset = 0;
  const count = 6; // 画两个三角形 绘制6个顶点
  gl.drawArrays(primitiveType, dOffset, count);
};

const canvasRef3 = ref();

/**
 * 对fragmentShader 传递uniform 变量，动态设置颜色
 */
const initGLContext3 = () => {
  const canvas = canvasRef3.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// an attribute is an input (in) to a vertex shader.
// It will receive data from a buffer
in vec2 a_position;
uniform vec2 u_resolution;

void main() {
  // convert the position from pixels to 0.0 to 1.0
  vec2 zeroToOne = a_position / u_resolution;

  // convert from 0->1 to 0->2
  vec2 zeroToTwo = zeroToOne * 2.0;

  // convert from 0->2 to -1->+1 (clip space)
  vec2 clipSpace = zeroToTwo - 1.0;
  // WebGL把+Y轴当作向上，-Y当作向下
  // 在裁剪空间中，左下角为-1, -1
  // 所以坐标原点在左下角
  // gl_Position = vec4(clipSpace, 0, 1);
  // 进行转换后，坐标原点为左上
  gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
}
`;

  const fragmentShaderSource = `#version 300 es
// fragment shaders don't have a default precision so we need
// to pick one. highp is a good default. It means "high precision"
precision highp float;

// 表示颜色的 uniform 输入变量
uniform vec4 u_color;

// we need to declare an output for the fragment shader
out vec4 outColor;

void main() {
  // Just set the output to a constant reddish-purple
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

  const program = createProgram(gl, vertexShader, fragmentShader);
  if (!program) {
    return;
  }

  const positionAttributeLocation = gl.getAttribLocation(program, "a_position");
  const resolutionUniformLocation = gl.getUniformLocation(
    program,
    "u_resolution"
  );
  const colorLocation = gl.getUniformLocation(program, "u_color");

  // 创建缓冲区
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 绑定点数据
  const positions = [10, 20, 80, 20, 10, 30, 10, 30, 80, 20, 80, 30];

  // 数据放到positionBuffer上
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

  // 告诉属性如何从缓冲区取出数据
  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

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

  // Pass in the canvas resolution so we can convert from
  // pixels to clip space in the shader
  gl.uniform2f(resolutionUniformLocation, gl.canvas.width, gl.canvas.height);

  function randomInt(range) {
    return Math.floor(Math.random() * range);
  }

  function setRectangle(gl, x, y, width, heigh) {
    const x1 = x;
    const y1 = y;
    const x2 = x + width;
    const y2 = y + heigh;

    // NOTE: gl.bufferData(gl.ARRAY_BUFFER, ...) will affect
    // whatever buffer is bound to the `ARRAY_BUFFER` bind point
    // but so far we only have one buffer. If we had more than one
    // buffer we'd want to bind that buffer to `ARRAY_BUFFER` first.

    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([x1, y1, x2, y1, x1, y2, x1, y2, x2, y1, x2, y2]),
      gl.STATIC_DRAW
    );
  }

  // 绘制50个正方形
  for (let i = 0; i < 50; i++) {
    setRectangle(
      gl,
      randomInt(300),
      randomInt(300),
      randomInt(300),
      randomInt(300)
    );
    // 设置一个随机的颜色
    gl.uniform4f(colorLocation, Math.random(), Math.random(), Math.random(), 1);

    // 绘制矩形
    const primitiveType = gl.TRIANGLES;
    const dOffset = 0;
    const count = 6;
    gl.drawArrays(primitiveType, dOffset, count);
  }
};

function setGeometry(gl) {
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      // left column
      0, 0, 30, 0, 0, 150, 0, 150, 30, 0, 30, 150,

      // top rung
      30, 0, 100, 0, 30, 30, 30, 30, 100, 0, 100, 30,

      // middle rung
      30, 60, 67, 60, 30, 90, 30, 90, 67, 60, 67, 90
    ]),
    gl.STATIC_DRAW
  );
}

const canvasRef4 = ref();

/**
 * 矩阵变换
 */
const initGLContext4 = () => {
  const canvas = canvasRef4.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// an attribute is an input (in) to a vertex shader.
// It will receive data from a buffer
in vec2 a_position;
uniform vec2 u_resolution;
uniform mat3 u_matrix;

void main() {
  // Multiply the position by the matrix.
  vec2 position = (u_matrix * vec3(a_position, 1)).xy;

  // convert the position from pixels to 0.0 to 1.0
  vec2 zeroToOne = position / u_resolution;

  // convert from 0->1 to 0->2
  vec2 zeroToTwo = zeroToOne * 2.0;

  // convert from 0->2 to -1->+1 (clip space)
  vec2 clipSpace = zeroToTwo - 1.0;
  // 进行转换后，坐标原点为左上
  gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
}
`;

  const fragmentShaderSource = `#version 300 es
// fragment shaders don't have a default precision so we need
// to pick one. highp is a good default. It means "high precision"
precision highp float;

// 表示颜色的 uniform 输入变量
uniform vec4 u_color;

// we need to declare an output for the fragment shader
out vec4 outColor;

void main() {
  // Just set the output to a constant reddish-purple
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

  const program = createProgram(gl, vertexShader, fragmentShader);
  if (!program) {
    return;
  }

  const positionAttributeLocation = gl.getAttribLocation(program, "a_position");
  const resolutionUniformLocation = gl.getUniformLocation(
    program,
    "u_resolution"
  );
  const colorLocation = gl.getUniformLocation(program, "u_color");
  const matrixLocation = gl.getUniformLocation(program, "u_matrix");

  // 创建缓冲区
  const positionBuffer = gl.createBuffer();

  // 告诉属性如何从缓冲区取出数据
  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 绑定点数据 F 的几何体
  setGeometry(gl);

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

  // 设置画布大小匹配显示区域的大小
  resizeCanvasToDisplaySize(canvas);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // Clear the canvas
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // 告诉WebGL运行着色器程序
  gl.useProgram(program);
  // 告诉它用那个缓冲区，如何从缓冲区取出数据给到属性
  gl.bindVertexArray(vao);

  // Pass in the canvas resolution so we can convert from
  // pixels to clip space in the shader
  gl.uniform2f(resolutionUniformLocation, gl.canvas.width, gl.canvas.height);

  const translation = [60, 40];
  const rotationInRadians = (-10 * Math.PI) / 180;
  const scale = [0.85, 0.85];

  // 设置 Matrix
  const translationMatrix = Matrix3.translation(translation[0], translation[1]); // 平移
  const rotationMatrix = Matrix3.rotationZ(rotationInRadians); // 旋转
  const scaleMatrix = Matrix3.scale(scale[0], scale[1]); // 缩放
  // const matrix = new Matrix3().multiply(translationMatrix).multiply(rotationMatrix).multiply(scaleMatrix).elements;
  // 设置矩阵
  // gl.uniformMatrix3fv(matrixLocation, false, matrix);
  // 创建一个单位矩阵
  let matrix = new Matrix3();
  const moveMatrix = Matrix3.translation(-50, -75);
  // 层级运动
  for (let i = 0; i < 5; ++i) {
    matrix = matrix
      .multiply(moveMatrix)
      .multiply(translationMatrix)
      .multiply(rotationMatrix)
      .multiply(scaleMatrix);
    // 设置矩阵
    gl.uniformMatrix3fv(matrixLocation, false, matrix.elements);
    // 设置颜色
    const color = [Math.random(), Math.random(), Math.random(), 1];
    gl.uniform4fv(colorLocation, color);
    // 绘制F
    const primitiveType = gl.TRIANGLES;
    const dOffset = 0;
    const count = 18;
    gl.drawArrays(primitiveType, dOffset, count);
  }
};

const canvasRef5 = ref();

/**
 * 通过矩阵设置初始位置
 */
const initGLContext5 = () => {
  const canvas = canvasRef5.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
in vec2 a_position;
uniform mat3 u_matrix;

void main() {
  gl_Position = vec4((u_matrix * vec3(a_position, 1)).xy, 0, 1);
}
`;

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

  const program = createProgram(gl, vertexShader, fragmentShader);
  if (!program) {
    return;
  }

  const positionAttributeLocation = gl.getAttribLocation(program, "a_position");
  const colorLocation = gl.getUniformLocation(program, "u_color");
  const matrixLocation = gl.getUniformLocation(program, "u_matrix");

  // 创建缓冲区
  const positionBuffer = gl.createBuffer();

  // 告诉属性如何从缓冲区取出数据
  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);

  // 绑定点数据 F 的几何体
  setGeometry(gl);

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

  // 设置画布大小匹配显示区域的大小
  resizeCanvasToDisplaySize(canvas);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // Clear the canvas
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // 告诉WebGL运行着色器程序
  gl.useProgram(program);
  // 告诉它用那个缓冲区，如何从缓冲区取出数据给到属性
  gl.bindVertexArray(vao);

  const translation = [150, 100];
  const rotationInRadians = 0;
  const scale = [0.5, 0.5];

  // 设置颜色
  const color = [Math.random(), Math.random(), Math.random(), 1];
  gl.uniform4fv(colorLocation, color);

  // 设置 Matrix
  // 通过 projection 矩阵进行设置
  const projection = Matrix3.projection(
    gl.canvas.clientWidth,
    gl.canvas.clientHeight
  );
  const translationMatrix = Matrix3.translation(translation[0], translation[1]); // 平移
  const rotationMatrix = Matrix3.rotationZ(rotationInRadians); // 旋转
  const scaleMatrix = Matrix3.scale(scale[0], scale[1]); // 缩放
  const matrix = projection
    .multiply(translationMatrix)
    .multiply(rotationMatrix)
    .multiply(scaleMatrix);
  console.log("matrix ===> zcy", matrix);
  // 设置矩阵
  gl.uniformMatrix3fv(matrixLocation, false, matrix.elements);

  // 绘制F
  const primitiveType = gl.TRIANGLES;
  const dOffset = 0;
  const count = 18;
  gl.drawArrays(primitiveType, dOffset, count);
};

function setGeometry2D(gl) {
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      // 左竖
      0, 0, 0, 30, 0, 0, 0, 150, 0, 0, 150, 0, 30, 0, 0, 30, 150, 0,

      // 上横
      30, 0, 0, 100, 0, 0, 30, 30, 0, 30, 30, 0, 100, 0, 0, 100, 30, 0,

      // 下横
      30, 60, 0, 67, 60, 0, 30, 90, 0, 30, 90, 0, 67, 60, 0, 67, 90, 0
    ]),
    gl.STATIC_DRAW
  );
}

function radToDeg(r) {
  return (r * 180) / Math.PI;
}

function degToRad(d) {
  return (d * Math.PI) / 180;
}

/**
 * 让它变三维需要 16 个矩形。 三个矩形在正面，三个背面，一个左侧，四个右侧，两个上侧，三个底面。
 * 16 个矩形每个有两个三角形，每个三角形有 3 个顶点， 所以一共有 96 个顶点
 * @param gl
 */
function setGeometry3D(gl) {
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      // left column front
      0, 0, 0, 0, 150, 0, 30, 0, 0, 0, 150, 0, 30, 150, 0, 30, 0, 0,

      // top rung front
      30, 0, 0, 30, 30, 0, 100, 0, 0, 30, 30, 0, 100, 30, 0, 100, 0, 0,

      // middle rung front
      30, 60, 0, 30, 90, 0, 67, 60, 0, 30, 90, 0, 67, 90, 0, 67, 60, 0,

      // left column back
      0, 0, 30, 30, 0, 30, 0, 150, 30, 0, 150, 30, 30, 0, 30, 30, 150, 30,

      // top rung back
      30, 0, 30, 100, 0, 30, 30, 30, 30, 30, 30, 30, 100, 0, 30, 100, 30, 30,

      // middle rung back
      30, 60, 30, 67, 60, 30, 30, 90, 30, 30, 90, 30, 67, 60, 30, 67, 90, 30,

      // top
      0, 0, 0, 100, 0, 0, 100, 0, 30, 0, 0, 0, 100, 0, 30, 0, 0, 30,

      // top rung right
      100, 0, 0, 100, 30, 0, 100, 30, 30, 100, 0, 0, 100, 30, 30, 100, 0, 30,

      // under top rung
      30, 30, 0, 30, 30, 30, 100, 30, 30, 30, 30, 0, 100, 30, 30, 100, 30, 0,

      // between top rung and middle
      30, 30, 0, 30, 60, 30, 30, 30, 30, 30, 30, 0, 30, 60, 0, 30, 60, 30,

      // top of middle rung
      30, 60, 0, 67, 60, 30, 30, 60, 30, 30, 60, 0, 67, 60, 0, 67, 60, 30,

      // right of middle rung
      67, 60, 0, 67, 90, 30, 67, 60, 30, 67, 60, 0, 67, 90, 0, 67, 90, 30,

      // bottom of middle rung.
      30, 90, 0, 30, 90, 30, 67, 90, 30, 30, 90, 0, 67, 90, 30, 67, 90, 0,

      // right of bottom
      30, 90, 0, 30, 150, 30, 30, 90, 30, 30, 90, 0, 30, 150, 0, 30, 150, 30,

      // bottom
      0, 150, 0, 0, 150, 30, 30, 150, 30, 0, 150, 0, 30, 150, 30, 30, 150, 0,

      // left side
      0, 0, 0, 0, 0, 30, 0, 150, 30, 0, 0, 0, 0, 150, 30, 0, 150, 0
    ]),
    gl.STATIC_DRAW
  );
}

function setColors(gl) {
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Uint8Array([
      // left column front
      200, 70, 120, 200, 70, 120, 200, 70, 120, 200, 70, 120, 200, 70, 120, 200,
      70, 120,

      // top rung front
      200, 70, 120, 200, 70, 120, 200, 70, 120, 200, 70, 120, 200, 70, 120, 200,
      70, 120,

      // middle rung front
      200, 70, 120, 200, 70, 120, 200, 70, 120, 200, 70, 120, 200, 70, 120, 200,
      70, 120,

      // left column back
      80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70,
      200,

      // top rung back
      80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70,
      200,

      // middle rung back
      80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70, 200, 80, 70,
      200,

      // top
      70, 200, 210, 70, 200, 210, 70, 200, 210, 70, 200, 210, 70, 200, 210, 70,
      200, 210,

      // top rung right
      200, 200, 70, 200, 200, 70, 200, 200, 70, 200, 200, 70, 200, 200, 70, 200,
      200, 70,

      // under top rung
      210, 100, 70, 210, 100, 70, 210, 100, 70, 210, 100, 70, 210, 100, 70, 210,
      100, 70,

      // between top rung and middle
      210, 160, 70, 210, 160, 70, 210, 160, 70, 210, 160, 70, 210, 160, 70, 210,
      160, 70,

      // top of middle rung
      70, 180, 210, 70, 180, 210, 70, 180, 210, 70, 180, 210, 70, 180, 210, 70,
      180, 210,

      // right of middle rung
      100, 70, 210, 100, 70, 210, 100, 70, 210, 100, 70, 210, 100, 70, 210, 100,
      70, 210,

      // bottom of middle rung.
      76, 210, 100, 76, 210, 100, 76, 210, 100, 76, 210, 100, 76, 210, 100, 76,
      210, 100,

      // right of bottom
      140, 210, 80, 140, 210, 80, 140, 210, 80, 140, 210, 80, 140, 210, 80, 140,
      210, 80,

      // bottom
      90, 130, 110, 90, 130, 110, 90, 130, 110, 90, 130, 110, 90, 130, 110, 90,
      130, 110,

      // left side
      160, 160, 220, 160, 160, 220, 160, 160, 220, 160, 160, 220, 160, 160, 220,
      160, 160, 220
    ]),
    gl.STATIC_DRAW
  );
}

const canvasRef6 = ref();

/**
 * 三维空间，每个面设置不同颜色
 * 使用的是正交投影
 */
const initGLContext6 = () => {
  const canvas = canvasRef6.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// 属性是输入(in)顶点着色器的，从缓冲区接收数据
in vec4 a_position;
in vec4 a_color;

// 定义一个用来转换位置的矩阵
uniform mat4 u_matrix;

// 定义一个传递给片段着色器的颜色变量
out vec4 v_color;

void main() {
  // 将位置和矩阵相乘
  gl_Position = u_matrix * a_position;

  // 将颜色传递给片段着色器
  v_color = a_color;
}
`;

  const fragmentShaderSource = `#version 300 es
precision highp float;

// 从顶点着色器传递过来颜色
in vec4 v_color;

out vec4 outColor;

void main() {
  outColor = v_color;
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
  const colorAttributeLocation = gl.getAttribLocation(program, "a_color");

  const matrixLocation = gl.getUniformLocation(program, "u_matrix");

  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);

  // 创建缓冲区 ---------
  const positionBuffer = gl.createBuffer();
  // 告诉属性如何从缓冲区取出数据
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  // 绑定点数据 3D F 的几何体
  setGeometry3D(gl);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

  // 设置属性值如何从缓冲区取出数据
  // 三维需要提供 x, y, z 所以size设置为
  const size = 3; // 每次迭代使用 3 个单位的数据
  const type = gl.FLOAT; // 单位数据类型是32位的浮点型
  const normalize = false; // 不需要归一化数据
  const stride = 0; // 0 = 移动距离 * 单位距离长度sizeof(type)  每次迭代跳多少距离到下一个数据
  const offset = 0; // 从绑定缓冲的起始处开始
  gl.vertexAttribPointer(
    positionAttributeLocation,
    size,
    type,
    normalize,
    stride,
    offset
  );

  // 创建颜色缓冲区 --------
  const colorBuffer = gl.createBuffer();
  // 绑定bufferData到缓冲区
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  setColors(gl);
  // 开启属性
  gl.enableVertexAttribArray(colorAttributeLocation);
  // 告诉颜色属性怎么从 colorBuffer (ARRAY_BUFFER) 中读取颜色值
  const c_size = 3; // 每次迭代使用 3 个单位的数据
  const c_type = gl.UNSIGNED_BYTE; // 单位数据类型是无符号 8 位整数
  const c_normalize = true; // 标准化数据 (从 0-255 转换到 0.0-1.0) 归一化处理
  const c_stride = 0; // 0 = 移动距离 \* 单位距离长度 sizeof(type) 每次迭代跳多少距离到下一个数据
  const c_offset = 0; // // 从绑定缓冲的起始处开始
  gl.vertexAttribPointer(
    colorAttributeLocation,
    c_size,
    c_type,
    c_normalize,
    c_stride,
    c_offset
  );

  //*-------- 清空画布，开始绘制 ----------*

  // 设置画布大小匹配显示区域的大小
  resizeCanvasToDisplaySize(canvas);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // Clear the canvas
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // 告诉 webgl 使用 cull faces 模式
  /**
   * 由于我们没有开启 CULL_FACE， 所以可以同时看到顺时针（正面）和逆时针（反面）三角形。现在开启了，
   * 任何时候正面三角形无论是缩放还是旋转的原因导致翻转了，WebGL 就不会绘制它。
   * 这件事很有用，因为通常情况下你只需要看到你正面对的面。
   */
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);

  // 告诉WebGL运行着色器程序
  gl.useProgram(program);
  // 告诉它用那个缓冲区，如何从缓冲区取出数据给到属性
  gl.bindVertexArray(vao);

  const translation = [45, 150, 0];
  const rotation = [degToRad(220), degToRad(0), degToRad(0)];
  const scale = [1, 1, 1];

  // 设置 Matrix
  // 通过 projection 矩阵进行设置
  const projection = Matrix4.projection(
    gl.canvas.clientWidth,
    gl.canvas.clientHeight,
    400
  );
  console.log("projection ===> zcy", projection);
  const translationMatrix = Matrix4.translation(
    translation[0],
    translation[1],
    translation[2]
  ); // 平移
  const rotationXMatrix = Matrix4.rotationX(rotation[0]); // X轴旋转
  const rotationYMatrix = Matrix4.rotationY(rotation[1]); // Y轴旋转
  const rotationZMatrix = Matrix4.rotationZ(rotation[2]); // Z轴旋转
  const scaleMatrix = Matrix4.scale(scale[0], scale[1], scale[2]); // 缩放
  const matrix = projection
    .multiply(translationMatrix)
    .multiply(rotationXMatrix)
    .multiply(rotationYMatrix)
    .multiply(rotationZMatrix)
    .multiply(scaleMatrix);
  console.log("matrix ===> zcy", matrix);
  // 设置矩阵
  gl.uniformMatrix4fv(matrixLocation, false, matrix.elements);

  // 绘制F
  const primitiveType = gl.TRIANGLES;
  const dOffset = 0;
  const count = 16 * 6; // 共有16个面，一个面两个三角形，共16 * 6 = 96 个顶点
  gl.drawArrays(primitiveType, dOffset, count);
};

const canvasRef7 = ref();

/**
 * 透视投影三维空间
 *
 */
const initGLContext7 = () => {
  const canvas = canvasRef7.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// 属性是输入(in)顶点着色器的，从缓冲区接收数据
in vec4 a_position;
in vec4 a_color;

// 定义一个用来转换位置的矩阵
uniform mat4 u_matrix;
// 定义一个用来设置zFactor的值
uniform float u_fudgeFactor;

// 定义一个传递给片段着色器的颜色变量
out vec4 v_color;

void main() {
    // 将位置和矩阵相乘
  vec4 position = u_matrix * a_position;

  // 调整除数
  float zToDivideBy = 1.0 + position.z * u_fudgeFactor;

  // x 和 y 除以调整后的除数
  // gl_Position = vec4(position.xy / zToDivideBy, position.zw);
  gl_Position = u_matrix * a_position;
  // 将颜色传递给片段着色器
  v_color = a_color;
}
`;

  const fragmentShaderSource = `#version 300 es
precision highp float;

// 从顶点着色器传递过来颜色
in vec4 v_color;

out vec4 outColor;

void main() {
  outColor = v_color;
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
  const colorAttributeLocation = gl.getAttribLocation(program, "a_color");

  const matrixLocation = gl.getUniformLocation(program, "u_matrix");
  const fudgeLocation = gl.getUniformLocation(program, "u_fudgeFactor");

  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);

  // 创建缓冲区 ---------
  const positionBuffer = gl.createBuffer();
  // 告诉属性如何从缓冲区取出数据
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  // 绑定点数据 3D F 的几何体
  setGeometry3D(gl);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

  // 设置属性值如何从缓冲区取出数据
  // 三维需要提供 x, y, z 所以size设置为
  const size = 3; // 每次迭代使用 3 个单位的数据
  const type = gl.FLOAT; // 单位数据类型是32位的浮点型
  const normalize = false; // 不需要归一化数据
  const stride = 0; // 0 = 移动距离 * 单位距离长度sizeof(type)  每次迭代跳多少距离到下一个数据
  const offset = 0; // 从绑定缓冲的起始处开始
  gl.vertexAttribPointer(
    positionAttributeLocation,
    size,
    type,
    normalize,
    stride,
    offset
  );

  // 创建颜色缓冲区 --------
  const colorBuffer = gl.createBuffer();
  // 绑定bufferData到缓冲区
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  setColors(gl);
  // 开启属性
  gl.enableVertexAttribArray(colorAttributeLocation);
  // 告诉颜色属性怎么从 colorBuffer (ARRAY_BUFFER) 中读取颜色值
  const c_size = 3; // 每次迭代使用 3 个单位的数据
  const c_type = gl.UNSIGNED_BYTE; // 单位数据类型是无符号 8 位整数
  const c_normalize = true; // 标准化数据 (从 0-255 转换到 0.0-1.0) 归一化处理
  const c_stride = 0; // 0 = 移动距离 \* 单位距离长度 sizeof(type) 每次迭代跳多少距离到下一个数据
  const c_offset = 0; // // 从绑定缓冲的起始处开始
  gl.vertexAttribPointer(
    colorAttributeLocation,
    c_size,
    c_type,
    c_normalize,
    c_stride,
    c_offset
  );

  //*-------- 清空画布，开始绘制 ----------*

  // 设置画布大小匹配显示区域的大小
  resizeCanvasToDisplaySize(canvas);
  gl.viewport(0, 0, canvas.width, canvas.height);

  // Clear the canvas
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // 告诉 webgl 使用 cull faces 模式
  /**
   * 由于我们没有开启 CULL_FACE， 所以可以同时看到顺时针（正面）和逆时针（反面）三角形。现在开启了，
   * 任何时候正面三角形无论是缩放还是旋转的原因导致翻转了，WebGL 就不会绘制它。
   * 这件事很有用，因为通常情况下你只需要看到你正面对的面。
   */
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);

  // 告诉WebGL运行着色器程序
  gl.useProgram(program);
  // 告诉它用那个缓冲区，如何从缓冲区取出数据给到属性
  gl.bindVertexArray(vao);

  const translation = [-150, 0, -360];
  const rotation = [degToRad(190), degToRad(40), degToRad(30)];
  const scale = [1, 1, 1];
  const fudgeFactor = 1;
  const fieldOfViewRadians = degToRad(60);

  const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
  const zNear = 1;
  const zFar = 2000;

  // 设置 Matrix
  // 通过矩阵形式，可以简化shader中的坐标转换的写法
  const zFactorMatrix = Matrix4.makeZToWMatrix(fudgeFactor);
  const perspectiveMatrix = Matrix4.perspective(
    fieldOfViewRadians,
    aspect,
    zNear,
    zFar
  );

  const projection = Matrix4.projection(
    gl.canvas.clientWidth,
    gl.canvas.clientHeight,
    400
  );
  console.log("projection ===> zcy", projection);
  const translationMatrix = Matrix4.translation(
    translation[0],
    translation[1],
    translation[2]
  ); // 平移
  const rotationXMatrix = Matrix4.rotationX(rotation[0]); // X轴旋转
  const rotationYMatrix = Matrix4.rotationY(rotation[1]); // Y轴旋转
  const rotationZMatrix = Matrix4.rotationZ(rotation[2]); // Z轴旋转
  const scaleMatrix = Matrix4.scale(scale[0], scale[1], scale[2]); // 缩放
  const matrix = perspectiveMatrix
    // .multiply(projection)
    .multiply(translationMatrix)
    .multiply(rotationXMatrix)
    .multiply(rotationYMatrix)
    .multiply(rotationZMatrix)
    .multiply(scaleMatrix);
  console.log("matrix ===> zcy", matrix);
  // 设置矩阵
  gl.uniformMatrix4fv(matrixLocation, false, matrix.elements);
  // 设置 fudgeFactor
  gl.uniform1f(fudgeLocation, fudgeFactor);

  // 绘制F
  const primitiveType = gl.TRIANGLES;
  const dOffset = 0;
  const count = 16 * 6; // 共有16个面，一个面两个三角形，共16 * 6 = 96 个顶点
  gl.drawArrays(primitiveType, dOffset, count);
};

const canvasRef8 = ref();

const initGLContext8 = () => {
  const canvas = canvasRef8.value;
  const gl = canvas.getContext("webgl2");
  if (!gl) {
    console.log("不支持webgl2");
    return;
  }

  const vertexShaderSource = `#version 300 es
// 属性是输入(in)顶点着色器的，从缓冲区接收数据
in vec4 a_position;
in vec4 a_color;

// 定义一个用来转换位置的矩阵
uniform mat4 u_matrix;
// 定义一个用来设置zFactor的值
uniform float u_fudgeFactor;

// 定义一个传递给片段着色器的颜色变量
out vec4 v_color;

void main() {
    // 将位置和矩阵相乘
  vec4 position = u_matrix * a_position;

  // 调整除数
  float zToDivideBy = 1.0 + position.z * u_fudgeFactor;

  // x 和 y 除以调整后的除数
  // gl_Position = vec4(position.xy / zToDivideBy, position.zw);
  gl_Position = u_matrix * a_position;
  // 将颜色传递给片段着色器
  v_color = a_color;
}
`;

  const fragmentShaderSource = `#version 300 es
precision highp float;

// 从顶点着色器传递过来颜色
in vec4 v_color;

out vec4 outColor;

void main() {
  outColor = v_color;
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
  const colorAttributeLocation = gl.getAttribLocation(program, "a_color");

  const matrixLocation = gl.getUniformLocation(program, "u_matrix");
  const fudgeLocation = gl.getUniformLocation(program, "u_fudgeFactor");

  // 创建属性状态集合： 顶点数组对象VAO(Vertex Array Object)
  const vao = gl.createVertexArray();
  // 为了使所有属性的设置能够应用到WebGL 属性状态集，我们需要绑定这个顶点数组到WebGL
  gl.bindVertexArray(vao);

  // 创建缓冲区 ---------
  const positionBuffer = gl.createBuffer();
  // 告诉属性如何从缓冲区取出数据
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  // 绑定点数据 3D F 的几何体
  setGeometry3D(gl);
  // 启用属性（如果没有启用属性，这个值将会使一个常量）
  gl.enableVertexAttribArray(positionAttributeLocation);

  // 设置属性值如何从缓冲区取出数据
  // 三维需要提供 x, y, z 所以size设置为
  const size = 3; // 每次迭代使用 3 个单位的数据
  const type = gl.FLOAT; // 单位数据类型是32位的浮点型
  const normalize = false; // 不需要归一化数据
  const stride = 0; // 0 = 移动距离 * 单位距离长度sizeof(type)  每次迭代跳多少距离到下一个数据
  const offset = 0; // 从绑定缓冲的起始处开始
  gl.vertexAttribPointer(
    positionAttributeLocation,
    size,
    type,
    normalize,
    stride,
    offset
  );

  // 创建颜色缓冲区 --------
  const colorBuffer = gl.createBuffer();
  // 绑定bufferData到缓冲区
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  setColors(gl);
  // 开启属性
  gl.enableVertexAttribArray(colorAttributeLocation);
  // 告诉颜色属性怎么从 colorBuffer (ARRAY_BUFFER) 中读取颜色值
  const c_size = 3; // 每次迭代使用 3 个单位的数据
  const c_type = gl.UNSIGNED_BYTE; // 单位数据类型是无符号 8 位整数
  const c_normalize = true; // 标准化数据 (从 0-255 转换到 0.0-1.0) 归一化处理
  const c_stride = 0; // 0 = 移动距离 \* 单位距离长度 sizeof(type) 每次迭代跳多少距离到下一个数据
  const c_offset = 0; // // 从绑定缓冲的起始处开始
  gl.vertexAttribPointer(
    colorAttributeLocation,
    c_size,
    c_type,
    c_normalize,
    c_stride,
    c_offset
  );

  //*-------- 清空画布，开始绘制 ----------*

  const translation = [0, 0, -360];
  const rotation = [degToRad(190), degToRad(40), degToRad(320)];
  const scale = [1, 1, 1];
  const fudgeFactor = 1;
  const fieldOfViewRadians = degToRad(60);
  const rotationSpeed = 1.2;

  // drawScene();
  requestAnimationFrame(drawScene);

  let then = 0;

  function drawScene(now) {
    console.log("[zcy:] ===> now ", now);
    now *= 0.001;
    const deltaTime = now - then;
    then = now;

    // 设置画布大小匹配显示区域的大小
    resizeCanvasToDisplaySize(canvas);
    // rotation[1] += rotationSpeed / 60.0; // 这里假定为 60 帧
    rotation[1] += rotationSpeed * deltaTime;

    gl.viewport(0, 0, canvas.width, canvas.height);

    // Clear the canvas
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // 告诉 webgl 使用 cull faces 模式
    /**
     * 由于我们没有开启 CULL_FACE， 所以可以同时看到顺时针（正面）和逆时针（反面）三角形。现在开启了，
     * 任何时候正面三角形无论是缩放还是旋转的原因导致翻转了，WebGL 就不会绘制它。
     * 这件事很有用，因为通常情况下你只需要看到你正面对的面。
     */
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);

    // 告诉WebGL运行着色器程序
    gl.useProgram(program);
    // 告诉它用那个缓冲区，如何从缓冲区取出数据给到属性
    gl.bindVertexArray(vao);

    const aspect = gl.canvas.clientWidth / gl.canvas.clientHeight;
    const zNear = 1;
    const zFar = 2000;

    // 设置 Matrix
    // 通过矩阵形式，可以简化shader中的坐标转换的写法
    const zFactorMatrix = Matrix4.makeZToWMatrix(fudgeFactor);
    const perspectiveMatrix = Matrix4.perspective(
      fieldOfViewRadians,
      aspect,
      zNear,
      zFar
    );

    const projection = Matrix4.projection(
      gl.canvas.clientWidth,
      gl.canvas.clientHeight,
      400
    );
    console.log("projection ===> zcy", projection);
    const translationMatrix = Matrix4.translation(
      translation[0],
      translation[1],
      translation[2]
    ); // 平移
    const rotationXMatrix = Matrix4.rotationX(rotation[0]); // X轴旋转
    const rotationYMatrix = Matrix4.rotationY(rotation[1]); // Y轴旋转
    const rotationZMatrix = Matrix4.rotationZ(rotation[2]); // Z轴旋转
    const scaleMatrix = Matrix4.scale(scale[0], scale[1], scale[2]); // 缩放
    const matrix = perspectiveMatrix
      // .multiply(projection)
      .multiply(translationMatrix)
      .multiply(rotationXMatrix)
      .multiply(rotationYMatrix)
      .multiply(rotationZMatrix)
      .multiply(scaleMatrix);
    console.log("matrix ===> zcy", matrix);
    // 设置矩阵
    gl.uniformMatrix4fv(matrixLocation, false, matrix.elements);
    // 设置 fudgeFactor
    gl.uniform1f(fudgeLocation, fudgeFactor);
    // 绘制F
    const primitiveType = gl.TRIANGLES;
    const dOffset = 0;
    const count = 16 * 6; // 共有16个面，一个面两个三角形，共16 * 6 = 96 个顶点
    gl.drawArrays(primitiveType, dOffset, count);
    requestAnimationFrame(drawScene);
  }
};
onMounted(() => {
  initGLContext();
  initGLContext2();
  initGLContext3();
  initGLContext4();
  initGLContext5();
  initGLContext6();
  initGLContext7();
  initGLContext8();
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
    <canvas
      ref="canvasRef2"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
    <canvas
      ref="canvasRef3"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
    <canvas
      ref="canvasRef4"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
    <canvas
      ref="canvasRef5"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
    <canvas
      ref="canvasRef6"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
    <canvas
      ref="canvasRef7"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
    <canvas
      ref="canvasRef8"
      :width="400"
      :height="300"
      style="border: 1px solid #ccc"
    />
  </div>
</template>
