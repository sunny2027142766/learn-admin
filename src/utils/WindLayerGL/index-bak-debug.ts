// 风场数据接口定义
import type { CustomLayerInterface } from "maplibre-gl";

export interface WindData {
  width: number;
  height: number;
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
  image: Uint8Array | HTMLImageElement | ImageBitmap;
}

// 风场颜色渐变配置
interface ColorRamp {
  [key: string]: string;
}

// 风场图层选项
interface WindLayerOptions {
  id: string;
  source?: any;
  data?: WindData;
  fadeOpacity?: number;
  speedFactor?: number;
  dropRate?: number;
  dropRateBump?: number;
  colorRamp?: ColorRamp;
  numParticles?: number;
  debug?: boolean;
}

/**
 * 风场图层类 - 用于在MapLibre GL中显示风场动画
 */
class WindLayerGL implements CustomLayerInterface {
  id: string;
  type: string = "custom";
  renderingMode: string = "2d";

  private map: any;
  private gl: WebGLRenderingContext | null = null;
  private windGL: any = null;
  private options: WindLayerOptions;
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;
  private frameRate: number = 30; // 降低帧率以减轻GPU负担
  private isInitialized: boolean = false;
  private debug: boolean = false;

  /**
   * 创建风场图层
   * @param options 图层选项
   */
  constructor(options: WindLayerOptions) {
    this.options = {
      fadeOpacity: 0.996,
      speedFactor: 0.25,
      dropRate: 0.003,
      dropRateBump: 0.01,
      colorRamp: {
        0.0: "#3288bd",
        0.1: "#66c2a5",
        0.2: "#abdda4",
        0.3: "#e6f598",
        0.4: "#fee08b",
        0.5: "#fdae61",
        0.6: "#f46d43",
        1.0: "#d53e4f"
      },
      numParticles: 5000,
      debug: false,
      ...options
    };

    this.id = options.id;
    this.debug = !!options.debug;
  }

  /**
   * MapLibre 添加图层时调用
   * @param map MapLibre GL 地图实例
   * @param gl WebGL上下文
   */
  onAdd(map: any, gl: WebGLRenderingContext): this {
    this.map = map;
    this.gl = gl;

    if (this.debug) {
      console.log("[WindLayerGL] onAdd - Map和GL上下文已初始化");
      console.log("[WindLayerGL] GL版本:", gl.getParameter(gl.VERSION));
      console.log("[WindLayerGL] GL渲染器:", gl.getParameter(gl.RENDERER));
    }

    try {
      // 确保WebGL上下文有效
      if (!gl || gl.isContextLost()) {
        throw new Error("无效的WebGL上下文");
      }

      // 创建WindGL实例
      this.windGL = new (window as any).WindGL(gl);

      if (!this.windGL) {
        throw new Error("WindGL实例创建失败");
      }

      if (this.debug) {
        console.log("[WindLayerGL] WindGL实例创建成功");
      }

      // 设置参数
      this.windGL.numParticles = this.options.numParticles || 5000;
      this.windGL.fadeOpacity = this.options.fadeOpacity || 0.996;
      this.windGL.speedFactor = this.options.speedFactor || 0.25;
      this.windGL.dropRate = this.options.dropRate || 0.003;
      this.windGL.dropRateBump = this.options.dropRateBump || 0.01;

      // 设置颜色渐变
      if (this.options.colorRamp) {
        this.windGL.setColorRamp(this.options.colorRamp);
      }

      // 设置风场数据
      if (this.options.data) {
        this.setData(this.options.data);
      } else {
        if (this.debug) {
          console.warn("[WindLayerGL] 初始化时没有提供风场数据");
        }
      }

      // 处理地图resize事件
      this.map.on("resize", this.resize.bind(this));

      if (this.debug) {
        console.log("[WindLayerGL] 图层初始化完成");
      }
    } catch (error) {
      console.error("[WindLayerGL] 初始化失败:", error);
    }

    return this;
  }

  /**
   * MapLibre 移除图层时调用
   */
  onRemove(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // 移除resize事件监听
    if (this.map) {
      this.map.off("resize", this.resize);
    }

    this.gl = null;
    this.windGL = null;
    this.isInitialized = false;

    if (this.debug) {
      console.log("[WindLayerGL] 图层已移除");
    }
  }

  /**
   * 处理地图大小变化
   */
  resize(): void {
    if (this.windGL) {
      this.windGL.resize();
      if (this.debug) {
        console.log("[WindLayerGL] 已重新调整大小");
      }
    }
  }

  /**
   * 准备风场数据图像
   * @param imageData 图像数据
   * @param width 宽度
   * @param height 高度
   * @returns 准备好的Uint8Array数据
   */
  private prepareWindImage(
    imageData: Uint8Array | HTMLImageElement | ImageBitmap,
    width: number,
    height: number
  ): Uint8Array {
    // 已经是Uint8Array格式
    if (imageData instanceof Uint8Array) {
      if (this.debug) {
        console.log("[WindLayerGL] 使用原始Uint8Array风场数据");
      }
      return imageData;
    }

    if (this.debug) {
      console.log("[WindLayerGL] 转换图像为Uint8Array风场数据");
    }

    // 创建临时canvas
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      throw new Error("无法创建2D上下文来处理风场图像");
    }

    // 绘制图像到canvas
    if (
      imageData instanceof HTMLImageElement ||
      imageData instanceof ImageBitmap
    ) {
      ctx.drawImage(imageData, 0, 0);
    } else {
      throw new Error("无效的图像数据类型");
    }

    // 获取像素数据
    return new Uint8Array(ctx.getImageData(0, 0, width, height).data);
  }

  /**
   * 设置风场数据
   * @param data 风场数据
   */
  setData(data: WindData): void {
    if (!this.windGL) {
      if (this.debug) {
        console.warn("[WindLayerGL] 尝试设置数据，但WindGL实例不存在");
      }
      return;
    }

    try {
      if (this.debug) {
        console.log("[WindLayerGL] 设置风场数据:", {
          width: data.width,
          height: data.height,
          uRange: [data.uMin, data.uMax],
          vRange: [data.vMin, data.vMax]
        });
      }

      // 准备图像数据
      const preparedData = {
        ...data,
        image: this.prepareWindImage(data.image, data.width, data.height)
      };

      // 设置风场数据
      this.windGL.setWind(preparedData);
      this.isInitialized = true;

      if (this.debug) {
        console.log("[WindLayerGL] 风场数据设置成功");
      }
    } catch (error) {
      console.error("[WindLayerGL] 设置风场数据失败:", error);
    }
  }

  /**
   * 设置颜色渐变
   * @param colorRamp 颜色渐变配置
   */
  setColorRamp(colorRamp: ColorRamp): void {
    if (this.windGL) {
      try {
        this.windGL.setColorRamp(colorRamp);
        if (this.debug) {
          console.log("[WindLayerGL] 颜色渐变已更新");
        }
      } catch (error) {
        console.error("[WindLayerGL] 设置颜色渐变失败:", error);
      }
    }
  }

  /**
   * 设置粒子数量
   * @param numParticles 粒子数量
   */
  setParticleCount(numParticles: number): void {
    if (this.windGL) {
      try {
        this.windGL.numParticles = numParticles;
        if (this.debug) {
          console.log("[WindLayerGL] 粒子数量已设置为:", numParticles);
        }
      } catch (error) {
        console.error("[WindLayerGL] 设置粒子数量失败:", error);
      }
    }
  }

  /**
   * 设置风场参数
   * @param options 风场参数
   */
  setOptions(options: Partial<WindLayerOptions>): void {
    if (!this.windGL) return;

    try {
      this.options = { ...this.options, ...options };

      if (options.fadeOpacity !== undefined) {
        this.windGL.fadeOpacity = options.fadeOpacity;
      }

      if (options.speedFactor !== undefined) {
        this.windGL.speedFactor = options.speedFactor;
      }

      if (options.dropRate !== undefined) {
        this.windGL.dropRate = options.dropRate;
      }

      if (options.dropRateBump !== undefined) {
        this.windGL.dropRateBump = options.dropRateBump;
      }

      if (options.colorRamp) {
        this.windGL.setColorRamp(options.colorRamp);
      }

      if (options.numParticles !== undefined) {
        this.windGL.numParticles = options.numParticles;
      }

      if (options.data) {
        this.setData(options.data);
      }

      if (options.debug !== undefined) {
        this.debug = options.debug;
      }

      if (this.debug) {
        console.log("[WindLayerGL] 参数已更新:", options);
      }
    } catch (error) {
      console.error("[WindLayerGL] 设置参数失败:", error);
    }
  }

  /**
   * MapLibre 渲染循环中调用
   * @param gl WebGL上下文
   */
  render(gl: WebGLRenderingContext): void {
    if (!this.isInitialized || !this.windGL) {
      return;
    }

    try {
      const now = performance.now();
      const frameInterval = 1000 / this.frameRate;

      // 控制帧率
      if (now - this.lastFrameTime >= frameInterval) {
        // 保存当前视口
        const currentViewport = gl.getParameter(gl.VIEWPORT);

        // 绘制风场
        this.windGL.draw();

        // 恢复视口
        gl.viewport(
          currentViewport[0],
          currentViewport[1],
          currentViewport[2],
          currentViewport[3]
        );

        this.lastFrameTime = now;
      }

      // 请求下一帧
      this.animationFrameId = requestAnimationFrame(() => {
        if (this.map) {
          this.map.triggerRepaint();
        }
      });
    } catch (error) {
      console.error("[WindLayerGL] 渲染失败:", error);
      // 出错时停止渲染循环，避免持续错误
      this.stop();
    }
  }

  /**
   * 启动动画
   */
  start(): void {
    if (!this.animationFrameId && this.map) {
      if (this.debug) {
        console.log("[WindLayerGL] 动画开始");
      }
      this.map.triggerRepaint();
    }
  }

  /**
   * 停止动画
   */
  stop(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
      if (this.debug) {
        console.log("[WindLayerGL] 动画已停止");
      }
    }
  }

  /**
   * 设置动画帧率
   * @param fps 每秒帧数
   */
  setFrameRate(fps: number): void {
    this.frameRate = Math.max(1, Math.min(60, fps));
    if (this.debug) {
      console.log("[WindLayerGL] 帧率已设置为:", this.frameRate);
    }
  }
}

export default WindLayerGL;
