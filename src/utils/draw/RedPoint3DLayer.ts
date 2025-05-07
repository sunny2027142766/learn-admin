import type { Map } from "maplibre-gl";
import * as maplibregl from "maplibre-gl";

export class RedPoint3DLayer {
  private id = "red-point-3d-layer";
  private type: "custom" = "custom";
  private renderingMode: "3d" = "3d";

  private program!: WebGLProgram;
  private buffer!: WebGLBuffer;
  private map: Map;

  constructor(map: Map) {
    this.map = map;
  }

  onAdd(map: Map, gl: WebGLRenderingContext) {
    const vertexShaderSrc = `
      precision highp float;
      uniform mat4 u_matrix;
      attribute vec3 a_pos;

      void main() {
        gl_Position = u_matrix * vec4(a_pos, 1.0);
        gl_PointSize = 20.0;
      }
    `;

    const fragmentShaderSrc = `
      precision highp float;
      void main() {
        gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); // 红色
      }
    `;

    const compileShader = (type: number, source: string): WebGLShader => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Shader compile failed:", gl.getShaderInfoLog(shader));
      }
      return shader;
    };

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertexShaderSrc);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentShaderSrc);

    this.program = gl.createProgram()!;
    gl.attachShader(this.program, vertexShader);
    gl.attachShader(this.program, fragmentShader);
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      console.error("Program link failed:", gl.getProgramInfoLog(this.program));
    }

    // 经纬度 -> Mercator 坐标
    const mercator = maplibregl.MercatorCoordinate.fromLngLat(
      { lng: 113.625368, lat: 34.746599 },
      0 // 海拔为 0 米（你也可以填 100 看出高度效果）
    );

    const vertexData = new Float32Array([mercator.x, mercator.y, mercator.z]);

    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);
  }

  render(gl: WebGLRenderingContext, matrix) {
    gl.useProgram(this.program);

    const a_pos = gl.getAttribLocation(this.program, "a_pos");
    gl.enableVertexAttribArray(a_pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.vertexAttribPointer(a_pos, 3, gl.FLOAT, false, 0, 0);

    const u_matrix = gl.getUniformLocation(this.program, "u_matrix");
    gl.uniformMatrix4fv(u_matrix, false, matrix);

    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.drawArrays(gl.POINTS, 0, 1);
  }

  onRemove(map: Map, gl: WebGLRenderingContext) {
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
  }
}
