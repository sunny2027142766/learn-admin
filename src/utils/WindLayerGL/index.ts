import type { CustomLayerInterface, Map } from "maplibre-gl";
import {
  createProgram,
  createTexture,
  bindTexture,
  createBuffer,
  bindAttribute,
  bindFramebuffer,
  getColorRamp,
  defaultRampColors
} from "./util"; //  WebGL 工具函数

import drawVert from "./shaders/draw.vert.glsl";
import drawFrag from "./shaders/draw.frag.glsl";
import quadVert from "./shaders/quad.vert.glsl";
import screenFrag from "./shaders/screen.frag.glsl";
import updateFrag from "./shaders/update.frag.glsl";

export interface WindData {
  image: HTMLImageElement;
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  width: number;
  height: number;
}

export class WindLayerGL implements CustomLayerInterface {
  private id = "wind-layer";
  private type: "custom" = "custom";
  private renderingMode: "2d" = "2d";

  private map!: Map;
  private gl!: WebGLRenderingContext;
  private windData!: WindData;

  private framebuffer!: WebGLFramebuffer;
  private backgroundTexture!: WebGLTexture;
  private screenTexture!: WebGLTexture;

  private particleIndexBuffer!: WebGLBuffer;
  private particleStateTexture0!: WebGLTexture;
  private particleStateTexture1!: WebGLTexture;
  private particleRes!: number;
  private numParticles = 65536;

  private drawProgram: any;
  private updateProgram: any;
  private screenProgram: any;
  private quadBuffer!: WebGLBuffer;
  private colorRampTexture!: WebGLTexture;

  private fadeOpacity = 0.996;
  private speedFactor = 0.25;
  private dropRate = 0.003;
  private dropRateBump = 0.01;

  constructor(private windOptions: { windData: WindData }) {
    this.windData = windOptions.windData;
  }

  onAdd(map: Map, gl: WebGLRenderingContext): void {
    this.map = map;
    this.gl = gl;
    this.framebuffer = gl.createFramebuffer()!;

    // 初始化资源
    this.initPrograms();
    this.initBuffers();
    this.initParticles();
    this.resize();
  }

  private initPrograms() {
    const gl = this.gl;

    // 替换为你的 Shader 源代码
    this.drawProgram = createProgram(gl, drawVert, drawFrag);
    this.updateProgram = createProgram(gl, quadVert, updateFrag);
    this.screenProgram = createProgram(gl, quadVert, screenFrag);

    this.quadBuffer = createBuffer(
      gl,
      new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1])
    );

    this.colorRampTexture = createTexture(
      gl,
      gl.LINEAR,
      getColorRamp(defaultRampColors),
      16,
      16
    );
  }

  private initBuffers() {
    const gl = this.gl;
    const indices = new Float32Array(this.numParticles);
    for (let i = 0; i < this.numParticles; i++) indices[i] = i;
    this.particleIndexBuffer = createBuffer(gl, indices);
  }

  private initParticles() {
    const gl = this.gl;

    this.particleRes = Math.ceil(Math.sqrt(this.numParticles));
    this.numParticles = this.particleRes * this.particleRes;

    const particleState = new Uint8Array(this.numParticles * 4);
    for (let i = 0; i < particleState.length; i++) {
      particleState[i] = Math.floor(Math.random() * 256);
    }

    this.particleStateTexture0 = createTexture(
      gl,
      gl.NEAREST,
      particleState,
      this.particleRes,
      this.particleRes
    );
    this.particleStateTexture1 = createTexture(
      gl,
      gl.NEAREST,
      particleState,
      this.particleRes,
      this.particleRes
    );
  }

  private resize() {
    const gl = this.gl;
    const w = gl.canvas.width;
    const h = gl.canvas.height;
    const empty = new Uint8Array(w * h * 4);
    this.backgroundTexture = createTexture(gl, gl.NEAREST, empty, w, h);
    this.screenTexture = createTexture(gl, gl.NEAREST, empty, w, h);
  }

  render(): void {
    const gl = this.gl;

    if (!this.windData || !this.windData.image.complete) return;

    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);

    bindTexture(gl, this.windTexture, 0);
    bindTexture(gl, this.particleStateTexture0, 1);

    this.drawScreen();
    this.updateParticles();
  }

  private get windTexture(): WebGLTexture {
    return createTexture(this.gl, this.gl.LINEAR, this.windData.image);
  }

  private drawScreen() {
    const gl = this.gl;

    bindFramebuffer(gl, this.framebuffer, this.screenTexture);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

    this.drawTexture(this.backgroundTexture, this.fadeOpacity);
    this.drawParticles();

    bindFramebuffer(gl, null);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.drawTexture(this.screenTexture, 1.0);
    gl.disable(gl.BLEND);

    [this.backgroundTexture, this.screenTexture] = [
      this.screenTexture,
      this.backgroundTexture
    ];
  }

  private drawTexture(texture: WebGLTexture, opacity: number) {
    const gl = this.gl;
    const program = this.screenProgram;
    gl.useProgram(program.program);
    bindAttribute(gl, this.quadBuffer, program.a_pos, 2);
    bindTexture(gl, texture, 2);
    gl.uniform1i(program.u_screen, 2);
    gl.uniform1f(program.u_opacity, opacity);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  private drawParticles() {
    const gl = this.gl;
    const program = this.drawProgram;
    gl.useProgram(program.program);
    bindAttribute(gl, this.particleIndexBuffer, program.a_index, 1);
    bindTexture(gl, this.colorRampTexture, 2);

    gl.uniform1i(program.u_wind, 0);
    gl.uniform1i(program.u_particles, 1);
    gl.uniform1i(program.u_color_ramp, 2);
    gl.uniform1f(program.u_particles_res, this.particleRes);
    gl.uniform2f(program.u_wind_min, this.windData.uMin, this.windData.vMin);
    gl.uniform2f(program.u_wind_max, this.windData.uMax, this.windData.vMax);

    gl.drawArrays(gl.POINTS, 0, this.numParticles);
  }

  private updateParticles() {
    const gl = this.gl;
    bindFramebuffer(gl, this.framebuffer, this.particleStateTexture1);
    gl.viewport(0, 0, this.particleRes, this.particleRes);

    const program = this.updateProgram;
    gl.useProgram(program.program);

    bindAttribute(gl, this.quadBuffer, program.a_pos, 2);

    gl.uniform1i(program.u_wind, 0);
    gl.uniform1i(program.u_particles, 1);

    gl.uniform1f(program.u_rand_seed, Math.random());
    gl.uniform2f(program.u_wind_res, this.windData.width, this.windData.height);
    gl.uniform2f(program.u_wind_min, this.windData.uMin, this.windData.vMin);
    gl.uniform2f(program.u_wind_max, this.windData.uMax, this.windData.vMax);
    gl.uniform1f(program.u_speed_factor, this.speedFactor);
    gl.uniform1f(program.u_drop_rate, this.dropRate);
    gl.uniform1f(program.u_drop_rate_bump, this.dropRateBump);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    [this.particleStateTexture0, this.particleStateTexture1] = [
      this.particleStateTexture1,
      this.particleStateTexture0
    ];
  }
}
